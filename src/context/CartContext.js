import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';

const CartContext = createContext(null);
const cartKey = (uid) => `@quickbite_cart_${uid}`;

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [orderOptions, setOrderOptionsState] = useState({ fulfillmentType: 'delivery', requestedTime: '', addressId: '', pickupAddress: '' });
  const [loadedUid, setLoadedUid] = useState(null);
  const [uid, setUid] = useState(null);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setUid(data.session?.user?.id || null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUid(session?.user?.id || null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    setItems([]);
    setLoadedUid(null);
    if (!uid) return () => { active = false; };
    AsyncStorage.getItem(cartKey(uid))
      .then((raw) => {
        if (!active) return;
        const stored = raw ? JSON.parse(raw) : [];
        const storedItems = Array.isArray(stored) ? stored : stored?.items;
        const safeItems = Array.isArray(storedItems) ? storedItems.flatMap((item) => {
          const product = item?.partnerId && item?.menuItemId && typeof item?.name === 'string' && Number.isInteger(item?.unitPriceMinor)
            ? { mealId: String(item.mealId), partnerId: String(item.partnerId), menuItemId: String(item.menuItemId), name: item.name, image: item.image || null, restaurantName: item.restaurantName || '', restaurantAddress: item.restaurantAddress || '', unitPriceMinor: item.unitPriceMinor, currency: item.currency || 'PKR' }
            : null;
          return product && Number.isInteger(item?.quantity) && item.quantity > 0 && item.quantity <= 20
            ? [{ ...product, quantity: item.quantity, specialInstructions: typeof item.specialInstructions === 'string' ? item.specialInstructions.slice(0, 240) : '' }]
            : [];
        }) : [];
        setItems(safeItems);
        setOrderOptionsState({ fulfillmentType: 'delivery', requestedTime: '', addressId: '', pickupAddress: '', ...(stored && !Array.isArray(stored) ? stored.orderOptions : {}) });
        setLoadedUid(uid);
      })
      .catch(() => {
        if (active) setLoadedUid(uid);
      });
    return () => { active = false; };
  }, [uid]);

  const persist = useCallback(async (next, nextOptions = orderOptions) => {
    if (!uid) throw new Error('Sign in to save your cart.');
    await AsyncStorage.setItem(cartKey(uid), JSON.stringify({ items: next, orderOptions: nextOptions }));
    setItems(next);
    setOrderOptionsState(nextOptions);
  }, [uid, orderOptions]);

  const addItem = useCallback(async (meal, specialInstructions = '') => {
    if (loadedUid !== uid) throw new Error('Your cart is still loading. Please try again.');
    const product = meal?.partnerId && meal?.menuItemId ? {
      mealId: String(meal.mealId || `partner_${meal.partnerId}_${meal.menuItemId}`),
      partnerId: String(meal.partnerId),
      menuItemId: String(meal.menuItemId),
      name: meal.name,
      restaurantName: meal.restaurantName || '',
      restaurantAddress: meal.restaurantAddress || '',
      image: meal.image || null,
      unitPriceMinor: meal.unitPriceMinor,
      currency: meal.currency || 'PKR',
    } : null;
    if (!product) throw new Error('This meal is not available to order yet.');
    if (items.length && items.some((entry) => (entry.partnerId || '') !== (product.partnerId || ''))) {
      throw new Error('Please order from one restaurant at a time. Clear your cart before ordering from another restaurant.');
    }
    const existing = items.find((entry) => entry.mealId === product.mealId);
    if (existing?.quantity >= 20) throw new Error('The maximum quantity for an item is 20.');
    if (!existing && items.reduce((total, entry) => total + entry.quantity, 0) >= 20) {
      throw new Error('An order can contain at most 20 items.');
    }
    const note = specialInstructions.trim().slice(0, 240);
    const next = existing
      ? items.map((entry) => entry.mealId === product.mealId ? { ...entry, quantity: entry.quantity + 1, specialInstructions: note || entry.specialInstructions || '' } : entry)
      : [...items, { ...product, quantity: 1, specialInstructions: specialInstructions.trim().slice(0, 240) }];
    await persist(next);
  }, [items, loadedUid, uid, persist]);

  const setQuantity = useCallback(async (mealId, quantity) => {
    const next = quantity <= 0
      ? items.filter((item) => item.mealId !== String(mealId))
      : items.map((item) => item.mealId === String(mealId) ? { ...item, quantity: Math.min(20, quantity) } : item);
    await persist(next);
  }, [items, persist]);

  const clear = useCallback(() => persist([]), [persist]);
  const setSpecialInstructions = useCallback(async (mealId, value) => {
    const next = items.map((item) => item.mealId === String(mealId) ? { ...item, specialInstructions: value.slice(0, 240) } : item);
    await persist(next);
  }, [items, persist]);
  const setOrderOptions = useCallback((patch) => {
    const next = { ...orderOptions, ...patch };
    return persist(items, next);
  }, [items, orderOptions, persist]);
  const value = useMemo(() => ({
    items: loadedUid === uid ? items : [],
    addItem,
    setQuantity,
    setSpecialInstructions,
    orderOptions,
    setOrderOptions,
    clear,
    ready: loadedUid === uid,
  }), [items, loadedUid, uid, addItem, setQuantity, setSpecialInstructions, orderOptions, setOrderOptions, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside CartProvider');
  return value;
};
