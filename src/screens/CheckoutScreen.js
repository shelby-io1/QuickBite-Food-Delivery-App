import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCurrentUser, requireSupabase } from '../services/supabase';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/menu';
import CustomButton from '../components/CustomButton';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

export default function CheckoutScreen({ navigation }) {
  const { items, orderOptions } = useCart();
  const [addresses, setAddresses] = useState([]);
  const subtotal = items.reduce((sum, item) => sum + item.unitPriceMinor * item.quantity, 0);
  const pickup = orderOptions.fulfillmentType === 'pickup';
  const address = addresses.find((entry) => entry.id === orderOptions.addressId);
  useEffect(() => {
    let active = true;
    (async () => {
      const user = await getCurrentUser();
      if (!user) return;
      const { data, error } = await requireSupabase().from('addresses').select('*').eq('user_id', user.uid);
      if (!error && active) setAddresses(data || []);
    })();
    return () => { active = false; };
  }, []);

  return <View style={styles.container}>
    <ScrollView contentContainerStyle={styles.content}>
      <CustomHeader title="Review checkout" icon="receipt-outline" />
      <Text style={styles.subtitle}>Check your order details before choosing how to pay.</Text>
      <View style={styles.card}>
        <Text style={styles.heading}>{pickup ? 'Pick-up from' : 'Delivery address'}</Text>
        <Text style={styles.body}>{pickup ? orderOptions.pickupAddress || 'Pickup address not entered' : address ? `${address.label || 'Address'} · ${address.line1}${address.line2 ? `, ${address.line2}` : ''}, ${address.city}` : 'No saved Attock address selected'}</Text>
        <TouchableOpacity style={styles.edit} onPress={() => navigation.navigate('OrderSetup')}><Text style={styles.editText}>{pickup ? 'Edit pick-up options' : 'Edit delivery address'}</Text></TouchableOpacity>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>{pickup ? 'Pick-up options' : 'Delivery options'}</Text>
        <View style={styles.row}><Ionicons name={pickup ? 'bag-handle-outline' : 'time-outline'} color={colors.primary} size={19} /><Text style={styles.body}>{pickup ? 'Pick-up time' : 'Delivery time'}: {orderOptions.requestedTime || 'ASAP (30–45 min)'}</Text></View>
        <Text style={styles.small}>{pickup ? 'Please confirm collection arrangements with the restaurant.' : 'Delivery availability and charges may be confirmed by the restaurant.'}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Payment method</Text><Text style={styles.body}>Choose a payment method on the next screen.</Text>
        <View style={styles.row}><Ionicons name="lock-closed-outline" color={colors.textLight} size={17} /><Text style={styles.small}>No payment is taken until a connected payment service is selected.</Text></View>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Order summary</Text>
        {items.map((item) => <View key={item.mealId} style={styles.itemRow}><Text style={styles.itemName}>{item.quantity} × {item.name}{item.specialInstructions ? '\nNote: ' + item.specialInstructions : ''}</Text><Text style={styles.body}>{formatPrice(item.unitPriceMinor * item.quantity)}</Text></View>)}
        <View style={styles.divider} /><View style={styles.itemRow}><Text style={styles.body}>Menu subtotal</Text><Text style={styles.total}>{formatPrice(subtotal)}</Text></View>
        <Text style={styles.small}>Final bill, including any delivery charge, is confirmed by the restaurant.</Text>
      </View>
    </ScrollView>
    <View style={styles.footer}><CustomButton title="Select payment method" onPress={() => navigation.navigate('PaymentMethods')} disabled={!items.length} /></View>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40, paddingBottom: 20 }, subtitle: { color: colors.textLight, marginBottom: 16 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 15, marginBottom: 12 }, heading: { color: colors.text, fontWeight: '800', fontSize: 16, marginBottom: 9 }, body: { color: colors.text, lineHeight: 20, flex: 1 }, small: { color: colors.textLight, fontSize: 12, lineHeight: 17, marginTop: 8 }, row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }, edit: { alignSelf: 'flex-start', marginTop: 10 }, editText: { color: colors.primary, fontWeight: '700' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingVertical: 7 }, itemName: { color: colors.textLight, flex: 1, lineHeight: 18 }, divider: { height: 1, backgroundColor: colors.border, marginVertical: 7 }, total: { color: colors.primary, fontWeight: '800' }, footer: { padding: 16, paddingBottom: 24, borderTopWidth: 1, borderTopColor: colors.border },
});
