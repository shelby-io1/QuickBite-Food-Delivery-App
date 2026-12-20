import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { httpsCallable } from 'firebase/functions';
import { Ionicons } from '@expo/vector-icons';
import { functions } from '../services/firebase';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/menu';
import CustomButton from '../components/CustomButton';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

export default function PaymentMethodsScreen({ navigation }) {
  const { items, orderOptions, clear } = useCart();
  const pickup = orderOptions.fulfillmentType === 'pickup';
  const [selected, setSelected] = useState(pickup ? 'pay_at_pickup' : 'cash_on_delivery');
  const [submitting, setSubmitting] = useState(false);
  const subtotal = items.reduce((sum, item) => sum + item.unitPriceMinor * item.quantity, 0);
  const methods = [
    { id: 'card', label: 'Credit card', icon: 'card-outline', available: false },
    { id: 'easypaisa', label: 'Easypaisa', icon: 'phone-portrait-outline', available: false },
    { id: 'bank_transfer', label: 'Bank transfer', icon: 'business-outline', available: false },
    ...(pickup ? [{ id: 'pay_at_pickup', label: 'Pay when picking up', icon: 'bag-handle-outline', available: true }] : [{ id: 'cash_on_delivery', label: 'Pay on delivery', icon: 'cash-outline', available: true }]),
  ];
  const selectedMethod = methods.find((method) => method.id === selected);

  const placeOrder = async () => {
    if (!items.length) { Alert.alert('Cart is empty', 'Add a meal before confirming your order.'); return; }
    if (!selectedMethod?.available) return;
    if (!functions) { Alert.alert('Checkout unavailable', 'The Firebase order service is not configured.'); return; }
    setSubmitting(true);
    try {
      const createOrder = httpsCallable(functions, 'createOrder');
      const payload = {
        fulfillmentType: pickup ? 'pickup' : 'delivery',
        requestedTime: orderOptions.requestedTime || 'ASAP (30–45 min)',
        paymentMethod: selected,
        items: items.map(({ mealId, quantity, specialInstructions }) => ({ mealId, quantity, specialInstructions: specialInstructions || '' })),
      };
      if (pickup) payload.pickupAddress = orderOptions.pickupAddress;
      else payload.addressId = orderOptions.addressId;
      const result = await createOrder(payload);
      await clear();
      Alert.alert('Order placed', `Order total: ${formatPrice(result.data.totalMinor, result.data.currency)}. ${pickup ? 'Pay when you collect it.' : 'Pay when it is delivered.'}`);
      navigation.navigate('MainTabs', { screen: 'Account', params: { screen: 'Orders' } });
    } catch (error) { Alert.alert('Could not place order', error.message || 'Please try again.'); }
    finally { setSubmitting(false); }
  };

  return <View style={styles.container}>
    <ScrollView contentContainerStyle={styles.content}>
      <CustomHeader title="Payment method" icon="card-outline" />
      <Text style={styles.subtitle}>{pickup ? 'Choose how you will pay when you collect your order.' : 'Choose how you will pay when your order arrives.'}</Text>
      {methods.map((method) => <TouchableOpacity key={method.id} style={[styles.method, selected === method.id && styles.methodSelected, !method.available && styles.unavailable]} onPress={() => setSelected(method.id)}>
        <Ionicons name={method.icon} size={23} color={colors.primary} />
        <View style={styles.methodCopy}><Text style={styles.methodTitle}>{method.label}</Text>{!method.available ? <Text style={styles.note}>Payment provider not connected yet</Text> : null}</View>
        <Ionicons name={selected === method.id ? 'radio-button-on' : 'radio-button-off'} size={21} color={colors.primary} />
      </TouchableOpacity>)}
      {selectedMethod && !selectedMethod.available ? <View style={styles.notice}><Ionicons name="information-circle-outline" size={19} color={colors.primary} /><Text style={styles.note}>Online payments will be enabled after a secure card and wallet provider is connected. Choose the cash option for this preview.</Text></View> : null}
      <View style={styles.totalCard}><Text style={styles.totalLabel}>Estimated menu total</Text><Text style={styles.total}>{formatPrice(subtotal)}</Text><Text style={styles.note}>The restaurant confirms the final total.</Text></View>
    </ScrollView>
    <View style={styles.footer}><CustomButton title={submitting ? 'Placing order…' : pickup ? 'Confirm pick-up order' : 'Confirm pay-on-delivery order'} onPress={placeOrder} disabled={!selectedMethod?.available || submitting || !items.length} loading={submitting} /></View>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40, paddingBottom: 20 }, subtitle: { color: colors.textLight, marginBottom: 18 },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, marginBottom: 10, backgroundColor: colors.card, borderRadius: 13, borderWidth: 1, borderColor: colors.border }, methodSelected: { borderColor: colors.primary }, unavailable: { opacity: 0.8 }, methodCopy: { flex: 1 }, methodTitle: { color: colors.text, fontWeight: '700' }, note: { color: colors.textLight, fontSize: 12, lineHeight: 17, marginTop: 4 },
  notice: { flexDirection: 'row', gap: 9, padding: 13, borderRadius: 12, backgroundColor: colors.card, marginTop: 4 }, totalCard: { backgroundColor: colors.card, padding: 16, borderRadius: 14, marginTop: 18 }, totalLabel: { color: colors.textLight }, total: { color: colors.primary, fontWeight: '900', fontSize: 24, marginTop: 5 }, footer: { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderTopColor: colors.border },
});
