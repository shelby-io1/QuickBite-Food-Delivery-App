import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { collection, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Ionicons } from '@expo/vector-icons';
import { auth, db, functions } from '../services/firebase';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/menu';
import CustomButton from '../components/CustomButton';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const CheckoutScreen = ({ navigation, route }) => {
  const { items, clear } = useCart();
  const [addresses, setAddresses] = useState([]);
  const [selected, setSelected] = useState(route.params?.selectedAddress || null);
  const [submitting, setSubmitting] = useState(false);
  const subtotal = items.reduce((sum, item) => sum + item.unitPriceMinor * item.quantity, 0);

  useEffect(() => {
    let active = true;
    if (!db || !auth?.currentUser) return undefined;
    getDocs(collection(db, 'users', auth.currentUser.uid, 'addresses'))
      .then((snapshot) => { if (active) setAddresses(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }))); })
      .catch((error) => Alert.alert('Could not load addresses', error.message));
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (route.params?.selectedAddress) setSelected(route.params.selectedAddress);
  }, [route.params?.selectedAddress]);

  const submit = async () => {
    if (!items.length) { Alert.alert('Cart is empty', 'Add an item before checkout.'); return; }
    if (!selected) { Alert.alert('Choose an address', 'Select or add a delivery address.'); return; }
    setSubmitting(true);
    try {
      const createOrder = httpsCallable(functions, 'createOrder');
      const result = await createOrder({ addressId: selected.id, items: items.map(({ mealId, quantity }) => ({ mealId, quantity })) });
      await clear();
      Alert.alert('Order placed', `Order total: ${formatPrice(result.data.totalMinor, result.data.currency)}`);
      navigation.navigate('MainTabs', { screen: 'Orders' });
    } catch (error) {
      Alert.alert('Checkout failed', error.message || 'Could not place your order.');
    } finally { setSubmitting(false); }
  };

  return (
    <View style={styles.container}>
      <CustomHeader title="Checkout" icon="card" />
      <Text style={styles.heading}>Delivery address</Text>
      {addresses.length === 0 ? <Text style={styles.note}>Add a delivery address to continue.</Text> : addresses.map((address) => (
        <TouchableOpacity key={address.id} style={[styles.address, selected?.id === address.id && styles.selected]} onPress={() => setSelected(address)}>
          <Ionicons name={selected?.id === address.id ? 'radio-button-on' : 'radio-button-off'} size={20} color={colors.primary} />
          <View style={styles.addressCopy}><Text style={styles.addressName}>{address.label} · {address.recipientName}</Text><Text style={styles.note}>{address.line1}, {address.city} · {address.phone}</Text></View>
        </TouchableOpacity>
      ))}
      <TouchableOpacity style={styles.manage} onPress={() => navigation.navigate('Addresses', { select: true })}><Ionicons name="add-circle-outline" size={20} color={colors.primary} /><Text style={styles.manageText}>{addresses.length ? 'Add or choose another address' : 'Add delivery address'}</Text></TouchableOpacity>
      <View style={styles.summary}><Text style={styles.heading}>Order summary</Text><Text style={styles.summaryLine}>{items.reduce((sum, item) => sum + item.quantity, 0)} items</Text><Text style={styles.total}>Menu subtotal: {formatPrice(subtotal)}</Text><Text style={styles.note}>Prices and total are checked by the server. Delivery fees are not configured in this demo.</Text></View>
      <CustomButton title="Place Order" onPress={submit} loading={submitting} disabled={submitting || !items.length} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 40, backgroundColor: colors.background },
  heading: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  address: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, marginTop: 10 },
  selected: { borderColor: colors.primary }, addressCopy: { marginLeft: 10, flex: 1 }, addressName: { color: colors.text, fontWeight: '700' }, note: { color: colors.textLight, fontSize: 12, marginTop: 4 },
  manage: { flexDirection: 'row', alignItems: 'center', marginTop: 14 }, manageText: { color: colors.primary, marginLeft: 8, fontWeight: '700' },
  summary: { backgroundColor: colors.card, padding: 16, borderRadius: 12, marginTop: 24, marginBottom: 18 }, summaryLine: { color: colors.textLight }, total: { color: colors.primary, fontWeight: '800', fontSize: 17, marginTop: 10 },
});

export default CheckoutScreen;
