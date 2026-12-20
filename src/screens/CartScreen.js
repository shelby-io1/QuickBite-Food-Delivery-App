import React, { useState } from 'react';
import { FlatList, Image, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/menu';
import CustomButton from '../components/CustomButton';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const CartScreen = ({ navigation }) => {
  const { items, setQuantity, setSpecialInstructions, orderOptions, ready } = useCart();
  const [showConfirm, setShowConfirm] = useState(false);
  const subtotal = items.reduce((sum, item) => sum + item.unitPriceMinor * item.quantity, 0);
  const fulfillment = orderOptions.fulfillmentType === 'pickup' ? 'pick-up' : 'delivery';
  const confirmDetails = () => {
    const missingDeliveryAddress = orderOptions.fulfillmentType !== 'pickup' && !orderOptions.addressId;
    const missingPickupAddress = orderOptions.fulfillmentType === 'pickup' && !orderOptions.pickupAddress?.trim();
    if (missingDeliveryAddress || missingPickupAddress) {
      navigation.getParent()?.getParent()?.navigate('OrderSetup');
      return;
    }
    setShowConfirm(true);
  };
  const renderItem = ({ item }) => <View style={styles.card}>
    {item.image ? <Image source={{ uri: item.image }} style={styles.image} /> : <View style={styles.imageFallback}><Ionicons name="restaurant" size={28} color={colors.primary} /></View>}
    <View style={styles.info}>
      <Text style={styles.name}>{item.name}</Text><Text style={styles.price}>{formatPrice(item.unitPriceMinor)} each</Text>
      <View style={styles.controls}>
        <TouchableOpacity onPress={() => setQuantity(item.mealId, item.quantity - 1)} accessibilityLabel={`Remove one ${item.name}`}><Ionicons name="remove-circle-outline" size={25} color={colors.primary} /></TouchableOpacity>
        <Text style={styles.quantity}>{item.quantity}</Text>
        <TouchableOpacity onPress={() => item.quantity < 20 && setQuantity(item.mealId, item.quantity + 1)} accessibilityLabel={`Add one ${item.name}`}><Ionicons name="add-circle-outline" size={25} color={colors.primary} /></TouchableOpacity>
        <Text style={styles.lineTotal}>{formatPrice(item.unitPriceMinor * item.quantity)}</Text>
        <TouchableOpacity onPress={() => setQuantity(item.mealId, 0)} accessibilityLabel={`Remove ${item.name}`}><Ionicons name="trash-outline" size={19} color={colors.danger} /></TouchableOpacity>
      </View>
      <Text style={styles.instructionLabel}>Special instructions</Text>
      <TextInput style={styles.instructions} value={item.specialInstructions || ''} onChangeText={(value) => setSpecialInstructions(item.mealId, value)} placeholder="Add a note for this item" placeholderTextColor={colors.textLight} maxLength={240} multiline />
    </View>
  </View>;

  return <View style={styles.container}>
    <CustomHeader title="Your Cart" icon="cart" />
    {!ready ? <Text style={styles.note}>Loading cart…</Text> : items.length === 0 ? <View style={styles.empty}>
      <Ionicons name="cart-outline" size={62} color={colors.border} /><Text style={styles.emptyTitle}>Your cart is empty</Text><Text style={styles.note}>Add an available meal from Food in Attock.</Text>
    </View> : <>
      <FlatList data={items} renderItem={renderItem} keyExtractor={(item) => item.mealId} contentContainerStyle={styles.list} ListHeaderComponent={<TouchableOpacity style={styles.orderCard} onPress={() => navigation.getParent()?.getParent()?.navigate('OrderSetup')}>
        <Ionicons name={fulfillment === 'delivery' ? 'bicycle-outline' : 'bag-handle-outline'} size={21} color={colors.primary} />
        <View style={styles.info}><Text style={styles.orderTitle}>{fulfillment === 'delivery' ? 'Delivery' : 'Pick-up'} · {orderOptions.requestedTime || 'Choose a time'}</Text><Text style={styles.orderDetail}>{fulfillment === 'delivery' ? 'Address: ' + (orderOptions.addressId ? 'Saved Attock address' : 'Choose an address') : orderOptions.pickupAddress || 'Add restaurant or hotel address'}</Text></View>
        <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
      </TouchableOpacity>} />
      <View style={styles.summary}>
        <Text style={styles.note}>Menu subtotal</Text><Text style={styles.subtotal}>{formatPrice(subtotal)}</Text>
        <Text style={styles.disclaimer}>Delivery charges and final totals are confirmed by the restaurant. This preview does not charge a payment.</Text>
        <CustomButton title="Confirm payment and address" onPress={confirmDetails} />
      </View>
    </>}
    <Modal transparent animationType="fade" visible={showConfirm} onRequestClose={() => setShowConfirm(false)}>
      <View style={styles.modalShade}><View style={styles.modalCard}>
        <Ionicons name={fulfillment === 'delivery' ? 'bicycle' : 'bag-handle'} size={34} color={colors.primary} />
        <Text style={styles.modalTitle}>{fulfillment === 'delivery' ? 'This is a delivery order' : 'This is a pick-up order'}</Text>
        <Text style={styles.modalCopy}>{fulfillment === 'delivery' ? 'The restaurant will prepare your order and deliver it to the Attock address you selected. Delivery time and charges may be confirmed by the restaurant.' : `You will collect this order from the restaurant or hotel at: ${orderOptions.pickupAddress || 'the pickup address you entered'}. Please arrive at the selected pick-up time.`}</Text>
        <CustomButton title="Continue" onPress={() => { setShowConfirm(false); navigation.getParent()?.getParent()?.navigate('Checkout'); }} />
        <TouchableOpacity style={styles.cancelButton} onPress={() => setShowConfirm(false)}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
      </View></View>
    </Modal>
  </View>;
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 40 }, list: { paddingBottom: 12 },
  orderCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 13, padding: 14, marginTop: 10 }, orderTitle: { color: colors.text, fontWeight: '800' }, orderDetail: { color: colors.textLight, fontSize: 12, marginTop: 4 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 12, marginTop: 12, flexDirection: 'row', alignItems: 'flex-start' }, image: { width: 68, height: 68, borderRadius: 10, marginRight: 10 }, imageFallback: { width: 68, height: 68, borderRadius: 10, marginRight: 10, backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 }, name: { color: colors.text, fontWeight: '700', fontSize: 14 }, price: { color: colors.textLight, marginTop: 3, fontSize: 12 }, controls: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }, quantity: { color: colors.text, fontWeight: '700' }, lineTotal: { color: colors.primary, fontWeight: '700', marginLeft: 'auto', fontSize: 12 }, instructionLabel: { color: colors.text, fontSize: 12, fontWeight: '700', marginTop: 9 }, instructions: { minHeight: 38, maxHeight: 72, color: colors.text, backgroundColor: colors.inputBg, borderRadius: 8, padding: 8, marginTop: 5, textAlignVertical: 'top', fontSize: 12 },
  summary: { backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 12 }, note: { color: colors.textLight, fontSize: 13, textAlign: 'center', marginTop: 6 }, subtotal: { color: colors.primary, fontWeight: '800', fontSize: 22, textAlign: 'right', marginVertical: 7 }, disclaimer: { color: colors.textLight, fontSize: 11, marginBottom: 12, lineHeight: 16 }, empty: { flex: 1, alignItems: 'center', justifyContent: 'center' }, emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 12 },
  modalShade: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 22 }, modalCard: { backgroundColor: colors.card, borderRadius: 18, padding: 22, alignItems: 'center' }, modalTitle: { color: colors.text, fontSize: 19, fontWeight: '800', textAlign: 'center', marginTop: 10 }, modalCopy: { color: colors.textLight, textAlign: 'center', lineHeight: 21, marginVertical: 14 }, cancelButton: { marginTop: 15, padding: 10 }, cancelText: { color: colors.textLight, fontWeight: '700' },
});

export default CartScreen;
