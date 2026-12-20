import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getCurrentUser, requireSupabase } from '../services/supabase';
import CustomHeader from '../components/CustomHeader';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

const blank = { label: 'Home', recipient_name: '', phone: '', line1: '', line2: '', city: 'Attock', postal_code: '' };

export default function AddressesScreen({ navigation, route }) {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const selecting = Boolean(route.params?.select);

  const load = useCallback(async () => {
    try {
      const user = await getCurrentUser();
      if (!user) return;
      const client = requireSupabase();
      const { data, error } = await client.from('addresses').select('*').eq('user_id', user.uid).order('created_at', { ascending: false });
      if (error) throw error;
      setAddresses(data || []);
    } catch (error) { setMessage(error.message || 'Could not load addresses.'); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value]));
    if (!values.recipient_name || !values.phone || !values.line1 || !values.city) { setMessage('Name, phone, street address, and city are required.'); return; }
    setLoading(true); setMessage('');
    try {
      const user = await getCurrentUser();
      if (!user) throw new Error('Please sign in before saving an address.');
      const client = requireSupabase();
      const { error } = await client.from('addresses').insert({ ...values, user_id: user.uid });
      if (error) throw error;
      setForm(blank);
      await load();
    } catch (error) { setMessage(error.message || 'Could not save address.'); }
    finally { setLoading(false); }
  };

  const remove = async (id) => {
    setMessage('');
    try {
      const user = await getCurrentUser();
      if (!user) throw new Error('Please sign in before removing an address.');
      const client = requireSupabase();
      const { error } = await client.from('addresses').delete().eq('id', id).eq('user_id', user.uid);
      if (error) throw error;
      await load();
    } catch (error) { setMessage(error.message || 'Could not remove address.'); }
  };

  const choose = (address) => navigation.navigate(route.params?.returnTo || 'Checkout', { selectedAddress: address });
  const field = (key, placeholder, keyboardType = 'default') => <TextInput style={styles.input} value={form[key]} onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))} placeholder={placeholder} placeholderTextColor={colors.textLight} keyboardType={keyboardType} />;

  return <View style={styles.container}>
    <CustomHeader title="Delivery Addresses" icon="location" />
    {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
    <FlatList data={addresses} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.note}>No saved addresses yet.</Text>} renderItem={({ item }) => <View style={styles.card}>
      <TouchableOpacity style={styles.addressInfo} onPress={() => selecting && choose(item)}>
        <Text style={styles.addressTitle}>{item.label || 'Address'} · {item.recipient_name}</Text>
        <Text style={styles.addressText}>{item.line1}{item.line2 ? `, ${item.line2}` : ''}, {item.city}{item.postal_code ? ` ${item.postal_code}` : ''}</Text>
        <Text style={styles.addressText}>{item.phone}</Text>
      </TouchableOpacity>
      {selecting ? <TouchableOpacity onPress={() => choose(item)}><Text style={styles.select}>Use</Text></TouchableOpacity> : null}
      <TouchableOpacity onPress={() => remove(item.id)} accessibilityLabel="Delete address"><Ionicons name="trash-outline" size={20} color={colors.danger} /></TouchableOpacity>
    </View>} ListFooterComponent={<View style={styles.formCard}><Text style={styles.formTitle}>Add an address</Text>{field('label', 'Label (Home, Work)')}{field('recipient_name', 'Recipient name')}{field('phone', 'Phone number', 'phone-pad')}{field('line1', 'Street address')}{field('line2', 'Apartment, suite (optional)')}{field('city', 'City')}{field('postal_code', 'Postal code (optional)', 'numeric')}<CustomButton title="Save Address" onPress={save} loading={loading} /></View>} />
  </View>;
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 40 }, list: { paddingBottom: 30 }, card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: 14, borderRadius: 12, marginTop: 12, gap: 12 }, addressInfo: { flex: 1 }, addressTitle: { color: colors.text, fontWeight: '700' }, addressText: { color: colors.textLight, fontSize: 13, marginTop: 4 }, select: { color: colors.primary, fontWeight: '700' }, formCard: { backgroundColor: colors.card, padding: 16, borderRadius: 14, marginTop: 20 }, formTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginBottom: 8 }, input: { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, marginTop: 10 }, note: { color: colors.textLight, textAlign: 'center', padding: 20 }, error: { color: colors.danger, fontSize: 13, marginTop: 10 } });
