import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCurrentUser, requireSupabase } from '../services/supabase';
import { useCart } from '../context/CartContext';
import CustomButton from '../components/CustomButton';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const times = ['ASAP (30–45 min)', 'In about 1 hour', 'Today, 6:00 PM', 'Today, 7:00 PM'];

export default function OrderSetupScreen({ navigation, route }) {
  const { orderOptions, setOrderOptions, items } = useCart();
  const [addresses, setAddresses] = useState([]);
  const [pickupAddress, setPickupAddress] = useState(orderOptions.pickupAddress || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const fulfillmentType = orderOptions.fulfillmentType || 'delivery';
  const restaurant = items[0];
  const restaurantAddress = restaurant?.restaurantAddress || '';
  const pickupFrom = restaurantAddress || orderOptions.pickupAddress || '';
  const selectedAddress = addresses.find((address) => address.id === (route.params?.selectedAddress?.id || orderOptions.addressId));

  const loadAddresses = useCallback(async () => {
    const user = await getCurrentUser();
    if (!user) return;
    try {
      const { data, error } = await requireSupabase().from('addresses').select('*').eq('user_id', user.uid).order('created_at', { ascending: false });
      if (error) throw error;
      const loaded = data || [];
      setAddresses(loaded);
      if (route.params?.selectedAddress) await setOrderOptions({ addressId: route.params.selectedAddress.id });
      else if (!orderOptions.addressId && loaded.length) await setOrderOptions({ addressId: loaded[0].id });
    } catch (error) { setMessage(error.message || 'Addresses are unavailable right now.'); }
  }, [orderOptions.addressId, route.params?.selectedAddress, setOrderOptions]);

  useEffect(() => { loadAddresses(); }, [loadAddresses]);

  const review = async () => {
    if (fulfillmentType === 'delivery' && !orderOptions.addressId) {
      if (!addresses.length) navigation.navigate('Addresses', { select: true, returnTo: 'OrderSetup' });
      else setMessage('Choose a delivery address to continue.');
      return;
    }
    if (fulfillmentType === 'pickup' && !pickupAddress.trim()) {
      setMessage('Enter the restaurant or hotel pickup address to continue.');
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      await setOrderOptions({ requestedTime: orderOptions.requestedTime || times[0], pickupAddress: pickupAddress.trim() });
      navigation.navigate('Checkout');
    } catch (error) { setMessage(error.message || 'Could not save order options. Please try again.'); }
    finally { setSaving(false); }
  };

  return <View style={styles.container}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <CustomHeader title="Delivery or pickup" icon="navigate" />
      <Text style={styles.subtitle}>Choose how you want to get your order in Attock.</Text>
      <View style={styles.segment}>
      {['delivery', 'pickup'].map((type) => <TouchableOpacity key={type} style={[styles.segmentOption, fulfillmentType === type && styles.selectedSegment]} onPress={() => { if (type === 'pickup' && pickupFrom) setPickupAddress(pickupFrom); setOrderOptions({ fulfillmentType: type, ...(type === 'pickup' && pickupFrom ? { pickupAddress: pickupFrom } : {}) }); }}>
          <Ionicons name={type === 'delivery' ? 'bicycle-outline' : 'bag-handle-outline'} size={20} color={fulfillmentType === type ? colors.background : colors.textLight} />
          <Text style={[styles.segmentText, fulfillmentType === type && styles.selectedText]}>{type === 'delivery' ? 'Delivery' : 'Pick-up'}</Text>
        </TouchableOpacity>)}
      </View>

      <Text style={styles.heading}>{fulfillmentType === 'delivery' ? 'Delivery time' : 'Pick-up time'}</Text>
      {times.map((time) => <TouchableOpacity key={time} style={styles.option} onPress={() => setOrderOptions({ requestedTime: time })}>
        <Ionicons name={(orderOptions.requestedTime || times[0]) === time ? 'radio-button-on' : 'radio-button-off'} size={21} color={colors.primary} />
        <Text style={styles.optionText}>{time}</Text>
      </TouchableOpacity>)}

      {fulfillmentType === 'delivery' ? <>
        <Text style={styles.heading}>Deliver to</Text>
        {addresses.length ? addresses.map((address) => <TouchableOpacity key={address.id} style={[styles.address, orderOptions.addressId === address.id && styles.addressSelected]} onPress={() => setOrderOptions({ addressId: address.id })}>
          <Ionicons name={orderOptions.addressId === address.id ? 'radio-button-on' : 'radio-button-off'} size={21} color={colors.primary} />
          <View style={styles.addressCopy}><Text style={styles.addressTitle}>{address.label || 'Saved address'} · {address.city}</Text><Text style={styles.addressText}>{address.line1}{address.line2 ? `, ${address.line2}` : ''}</Text></View>
        </TouchableOpacity>) : <Text style={styles.note}>No saved Attock address yet.</Text>}
        <TouchableOpacity style={styles.addAddress} onPress={() => navigation.navigate('Addresses', { select: true, returnTo: 'OrderSetup' })}><Ionicons name="add-circle-outline" size={20} color={colors.primary} /><Text style={styles.addAddressText}>Add a delivery address</Text></TouchableOpacity>
      </> : <View style={styles.pickupCard}>
        <Ionicons name="location-outline" size={22} color={colors.primary} />
        <View style={styles.addressCopy}><Text style={styles.addressTitle}>Pick-up from {restaurant?.restaurantName || 'restaurant'}</Text><TextInput style={styles.pickupInput} value={pickupAddress || pickupFrom} onChangeText={setPickupAddress} placeholder="Restaurant collection address" placeholderTextColor={colors.textLight} /></View>
      </View>}
      {message ? <Text accessibilityRole="alert" style={styles.errorMessage}>{message}</Text> : null}
    </ScrollView>
    <View style={styles.footer}><CustomButton title="Review your order" onPress={review} loading={saving} /></View>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40, paddingBottom: 20 }, subtitle: { color: colors.textLight, marginTop: 2, marginBottom: 18 },
  segment: { flexDirection: 'row', backgroundColor: colors.card, padding: 5, borderRadius: 14 }, segmentOption: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: 10 }, selectedSegment: { backgroundColor: colors.primary }, segmentText: { color: colors.textLight, fontWeight: '700' }, selectedText: { color: colors.background },
  heading: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 22, marginBottom: 8 }, option: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }, optionText: { color: colors.text },
  address: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, marginTop: 8 }, addressSelected: { borderColor: colors.primary }, addressCopy: { flex: 1 }, addressTitle: { color: colors.text, fontWeight: '700' }, addressText: { color: colors.textLight, fontSize: 12, marginTop: 4 }, note: { color: colors.textLight, marginTop: 6 }, addAddress: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }, addAddressText: { color: colors.primary, fontWeight: '700' },
  pickupCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, backgroundColor: colors.card, marginTop: 12 }, pickupInput: { color: colors.text, paddingVertical: 7 }, errorMessage: { color: colors.danger, fontSize: 13, marginTop: 14, lineHeight: 18 }, footer: { padding: 16, paddingBottom: 24, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border },
});
