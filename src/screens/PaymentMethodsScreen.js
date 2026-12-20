import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { requireSupabase } from '../services/supabase';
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
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const subtotal = items.reduce((sum, item) => sum + item.unitPriceMinor * item.quantity, 0);
  const methods = [
    { id: 'card', label: 'Credit card', icon: 'card-outline', available: false },
    { id: 'easypaisa', label: 'Easypaisa', icon: 'phone-portrait-outline', available: false },
    { id: 'bank_transfer', label: 'Bank transfer', icon: 'business-outline', available: false },
    ...(pickup ? [{ id: 'pay_at_pickup', label: 'Pay when picking up', icon: 'bag-handle-outline', available: true }] : [{ id: 'cash_on_delivery', label: 'Pay on delivery', icon: 'cash-outline', available: true }]),
  ];
  const selectedMethod = methods.find((method) => method.id === selected);

  const placeOrder = async () => {
    if (!items.length) { setErrorMessage('Your cart is empty. Add a meal before confirming your order.'); return; }
    if (!selectedMethod?.available) return;
    const restaurantId = items[0]?.partnerId;
    if (!restaurantId || items.some((item) => item.partnerId !== restaurantId || !item.menuItemId)) {
      setErrorMessage('Choose food from an approved partner restaurant before placing an order.');
      return;
    }
    setErrorMessage('');
    setSubmitting(true);
    try {
      const { data, error } = await requireSupabase().rpc('create_order', {
        p_restaurant_id: restaurantId,
        p_fulfillment_type: pickup ? 'pickup' : 'delivery',
        p_requested_time: orderOptions.requestedTime || 'ASAP (30–45 min)',
        p_payment_method: selected,
        p_address_id: pickup ? null : orderOptions.addressId,
        p_pickup_address: pickup ? orderOptions.pickupAddress : '',
        p_items: items.map(({ menuItemId, quantity, specialInstructions }) => ({ menu_item_id: menuItemId, quantity, special_instructions: specialInstructions || '' })),
      });
      if (error) throw error;
      try { await clear(); } catch (clearError) { setErrorMessage('Your order was placed, but the cart could not be cleared.'); }
      setOrderSuccess({ orderId: data.order_id, total: formatPrice(data.total_minor, data.currency), pickup });
    } catch (error) { setErrorMessage(error.message || 'Could not place your order. Please try again.'); }
    finally { setSubmitting(false); }
  };

  const viewOrders = () => {
    setOrderSuccess(null);
    navigation.getParent()?.getParent()?.navigate('MainTabs', { screen: 'Account', params: { screen: 'Orders' } });
  };
  const continueBrowsing = () => {
    setOrderSuccess(null);
    navigation.getParent()?.navigate('Food');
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
      {errorMessage ? <Text accessibilityRole="alert" style={styles.error}>{errorMessage}</Text> : null}
    </ScrollView>
    <View style={styles.footer}><CustomButton title={submitting ? 'Placing order…' : pickup ? 'Confirm pick-up order' : 'Confirm pay-on-delivery order'} onPress={placeOrder} disabled={!selectedMethod?.available || submitting || !items.length} loading={submitting} /></View>
    <Modal visible={Boolean(orderSuccess)} transparent animationType="fade" onRequestClose={() => setOrderSuccess(null)}>
      <View style={styles.modalShade}><View style={styles.successCard}>
        <View style={styles.successIcon}><Ionicons name="checkmark" size={34} color={colors.background} /></View>
        <Text style={styles.successTitle}>Order confirmed!</Text>
        <Text style={styles.successCopy}>Your order has been placed successfully.</Text>
        {orderSuccess?.orderId ? <Text style={styles.orderId}>Order #{orderSuccess.orderId.slice(0, 8).toUpperCase()}</Text> : null}
        <Text style={styles.successTotal}>Total: {orderSuccess?.total}</Text>
        <Text style={styles.successNote}>{orderSuccess?.pickup ? 'Pay when you collect your order.' : 'Pay when your order is delivered.'}</Text>
        <CustomButton title="View my orders" onPress={viewOrders} style={styles.modalAction} />
        <TouchableOpacity onPress={continueBrowsing} style={styles.continueButton}><Text style={styles.continueText}>Continue browsing</Text></TouchableOpacity>
      </View></View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40, paddingBottom: 20 }, subtitle: { color: colors.textLight, marginBottom: 18 },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, marginBottom: 10, backgroundColor: colors.card, borderRadius: 13, borderWidth: 1, borderColor: colors.border }, methodSelected: { borderColor: colors.primary }, unavailable: { opacity: 0.8 }, methodCopy: { flex: 1 }, methodTitle: { color: colors.text, fontWeight: '700' }, note: { color: colors.textLight, fontSize: 12, lineHeight: 17, marginTop: 4 },
  notice: { flexDirection: 'row', gap: 9, padding: 13, borderRadius: 12, backgroundColor: colors.card, marginTop: 4 }, totalCard: { backgroundColor: colors.card, padding: 16, borderRadius: 14, marginTop: 18 }, totalLabel: { color: colors.textLight }, total: { color: colors.primary, fontWeight: '900', fontSize: 24, marginTop: 5 }, footer: { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderTopColor: colors.border },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18, marginTop: 12 }, modalShade: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(0,0,0,0.75)' }, successCard: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 20, padding: 24 }, successIcon: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.success }, successTitle: { color: colors.text, fontSize: 24, fontWeight: '900', marginTop: 15 }, successCopy: { color: colors.textLight, textAlign: 'center', marginTop: 7 }, orderId: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 14 }, successTotal: { color: colors.primary, fontSize: 22, fontWeight: '900', marginTop: 9 }, successNote: { color: colors.textLight, textAlign: 'center', fontSize: 13, marginTop: 5 }, modalAction: { width: '100%', marginTop: 20 }, continueButton: { padding: 13, marginTop: 5 }, continueText: { color: colors.textLight, fontWeight: '700' },
});
