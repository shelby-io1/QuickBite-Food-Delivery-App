const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();
const db = getFirestore();

// Demo catalog: prices are authoritative on the server. Replace these records
// with the partner restaurant's approved menu before accepting real payments.
const CATALOG = Object.freeze({
  '52772': {
    name: 'Teriyaki Chicken Casserole',
    image: 'https://www.themealdb.com/images/media/meals/wvpsxx1468256321.jpg',
    unitPriceMinor: 185000,
    currency: 'PKR',
  },
  '52795': {
    name: 'Chicken Handi',
    image: 'https://www.themealdb.com/images/media/meals/wyxwsp1486979827.jpg',
    unitPriceMinor: 145000,
    currency: 'PKR',
  },
  '53358': {
    name: 'Chicken Mandi',
    image: '',
    unitPriceMinor: 165000,
    currency: 'PKR',
  },
});

exports.createOrder = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to place an order.');

  const { items } = request.data || {};
  const fulfillmentType = request.data?.fulfillmentType || 'delivery';
  const paymentMethod = request.data?.paymentMethod || (fulfillmentType === 'pickup' ? 'pay_at_pickup' : 'cash_on_delivery');
  const requestedTime = typeof request.data?.requestedTime === 'string' ? request.data.requestedTime.trim().slice(0, 60) : 'ASAP';
  const addressId = request.data?.addressId;
  const pickupAddress = typeof request.data?.pickupAddress === 'string' ? request.data.pickupAddress.trim().slice(0, 300) : '';
  if (!['delivery', 'pickup'].includes(fulfillmentType)) {
    throw new HttpsError('invalid-argument', 'Choose delivery or pickup.');
  }
  if (fulfillmentType === 'delivery' && paymentMethod !== 'cash_on_delivery') {
    throw new HttpsError('failed-precondition', 'Only pay on delivery is available right now.');
  }
  if (fulfillmentType === 'pickup' && paymentMethod !== 'pay_at_pickup') {
    throw new HttpsError('failed-precondition', 'Only pay at pickup is available right now.');
  }
  if (fulfillmentType === 'pickup' && !pickupAddress) {
    throw new HttpsError('invalid-argument', 'Enter the pickup restaurant or hotel address.');
  }
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) {
    throw new HttpsError('invalid-argument', 'Choose between 1 and 20 items.');
  }
  if (fulfillmentType === 'delivery' && (typeof addressId !== 'string' || !addressId.trim())) {
    throw new HttpsError('invalid-argument', 'Choose a delivery address.');
  }

  const normalized = [];
  const quantities = new Map();
  const instructionsByMealId = new Map();
  for (const item of items) {
    const mealId = String(item?.mealId || '');
    const quantity = item?.quantity;
    if (!CATALOG[mealId]) throw new HttpsError('failed-precondition', `Item ${mealId} is not in the order catalog.`);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new HttpsError('invalid-argument', 'Each quantity must be a whole number from 1 to 20.');
    }
    quantities.set(mealId, (quantities.get(mealId) || 0) + quantity);
    const note = typeof item?.specialInstructions === 'string' ? item.specialInstructions.trim().slice(0, 240) : '';
    if (note) instructionsByMealId.set(mealId, note);
  }
  const totalQuantity = [...quantities.values()].reduce((total, quantity) => total + quantity, 0);
  if (totalQuantity > 20) throw new HttpsError('invalid-argument', 'An order can contain at most 20 items.');

  let subtotalMinor = 0;
  for (const [mealId, quantity] of quantities.entries()) {
    const product = CATALOG[mealId];
    subtotalMinor += product.unitPriceMinor * quantity;
    normalized.push({
      mealId,
      name: product.name,
      image: product.image,
      quantity,
      unitPriceMinor: product.unitPriceMinor,
      lineTotalMinor: product.unitPriceMinor * quantity,
      specialInstructions: instructionsByMealId.get(mealId) || '',
    });
  }

  let address = null;
  if (fulfillmentType === 'delivery') {
    const addressRef = db.doc(`users/${request.auth.uid}/addresses/${addressId}`);
    const addressSnapshot = await addressRef.get();
    if (!addressSnapshot.exists) throw new HttpsError('not-found', 'Delivery address was not found.');
    address = addressSnapshot.data();
    for (const field of ['recipientName', 'phone', 'line1', 'city']) {
      if (typeof address[field] !== 'string' || !address[field].trim()) {
        throw new HttpsError('failed-precondition', 'The selected address is incomplete.');
      }
    }
  }
  const orderRef = db.collection('orders').doc();
  await orderRef.create({
    userId: request.auth.uid,
    items: normalized,
    fulfillmentType,
    requestedTime,
    paymentMethod,
    ...(fulfillmentType === 'pickup' ? { pickupAddress } : { address: {
      recipientName: address.recipientName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2 || '',
      city: address.city,
      postalCode: address.postalCode || '',
    } }),
    subtotalMinor,
    deliveryFeeMinor: 0,
    totalMinor: subtotalMinor,
    currency: 'PKR',
    status: 'placed',
    statusHistory: [{ status: 'placed', at: new Date() }],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { orderId: orderRef.id, totalMinor: subtotalMinor, currency: 'PKR' };
});

const NEXT_STATUS = Object.freeze({
  placed: ['accepted', 'cancelled'],
  accepted: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'picked_up'],
  out_for_delivery: ['delivered'],
  picked_up: [],
});

exports.updateOrderStatus = onCall(async (request) => {
  if (!request.auth || request.auth.token?.admin !== true) {
    throw new HttpsError('permission-denied', 'Admin access is required.');
  }
  const { orderId, status } = request.data || {};
  if (typeof orderId !== 'string' || typeof status !== 'string') {
    throw new HttpsError('invalid-argument', 'Order ID and status are required.');
  }

  const orderRef = db.collection('orders').doc(orderId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(orderRef);
    if (!snapshot.exists) throw new HttpsError('not-found', 'Order was not found.');
    const current = snapshot.data().status;
    if (!NEXT_STATUS[current]?.includes(status)) {
      throw new HttpsError('failed-precondition', `Cannot move an order from ${current} to ${status}.`);
    }
    transaction.update(orderRef, {
      status,
      statusHistory: FieldValue.arrayUnion({ status, at: new Date() }),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  return { orderId, status };
});

exports.cancelOrder = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in to cancel an order.');
  const { orderId } = request.data || {};
  if (typeof orderId !== 'string' || !orderId.trim()) {
    throw new HttpsError('invalid-argument', 'Order ID is required.');
  }
  const orderRef = db.collection('orders').doc(orderId);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(orderRef);
    if (!snapshot.exists || snapshot.data().userId !== request.auth.uid) {
      throw new HttpsError('not-found', 'Order was not found.');
    }
    const current = snapshot.data().status;
    if (!NEXT_STATUS[current]?.includes('cancelled')) {
      throw new HttpsError('failed-precondition', 'This order can no longer be cancelled.');
    }
    transaction.update(orderRef, {
      status: 'cancelled',
      statusHistory: FieldValue.arrayUnion({ status: 'cancelled', at: new Date() }),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return { orderId, status: 'cancelled' };
});
