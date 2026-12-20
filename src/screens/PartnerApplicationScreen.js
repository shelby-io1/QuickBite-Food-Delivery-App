import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getCurrentUser, requireSupabase } from '../services/supabase';
import { useRoles } from '../context/RoleContext';
import CustomButton from '../components/CustomButton';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const blank = { restaurantName: '', cuisine: '', phone: '', address: '', description: '' };

export default function PartnerApplicationScreen({ navigation }) {
  const { setPartnerStatus, setActiveMode } = useRoles();
  const [form, setForm] = useState(blank);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    const load = async () => {
      setMessage('');
      const user = await getCurrentUser();
      if (!user) return;
      try {
        const { data, error } = await requireSupabase().from('partner_applications').select('*').eq('owner_id', user.uid).maybeSingle();
        if (error) throw error;
        if (active && data) {
          setStatus(data.status || 'pending');
          setForm({ restaurantName: data.restaurant_name || '', cuisine: data.cuisine || '', phone: data.phone || '', address: data.address || '', description: data.description || '' });
        }
      } catch (error) { if (active) setMessage(error.message || 'Could not load your application.'); }
    };
    load();
    return () => { active = false; };
  }, []));

  const update = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async () => {
    const user = await getCurrentUser();
    if (!user) { setMessage('Sign in before submitting a partner application.'); return; }
    const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    if (!values.restaurantName || !values.cuisine || !values.phone || !values.address) { setMessage('Restaurant name, cuisine, phone, and address are required.'); return; }
    setLoading(true); setMessage('');
    try {
      const { error } = await requireSupabase().from('partner_applications').upsert({
        restaurant_name: values.restaurantName, cuisine: values.cuisine, phone: values.phone, address: values.address,
        description: values.description, owner_id: user.uid, owner_name: user.displayName || '', owner_email: user.email || '', status: 'pending', updated_at: new Date().toISOString(),
      }, { onConflict: 'owner_id' });
      if (error) throw error;
      setStatus('pending');
      setPartnerStatus?.('pending');
      setActiveMode?.('partner');
      setMessage('Application submitted. QuickBite will review your restaurant details.');
      requestAnimationFrame(() => navigation.getParent()?.navigate('Partner'));
    } catch (error) { setMessage(error.message || 'Could not submit your application.'); }
    finally { setLoading(false); }
  };

  const fields = [
    ['restaurantName', 'Restaurant name', 'e.g. Attock Grill'],
    ['cuisine', 'Cuisine', 'e.g. Pakistani, BBQ'],
    ['phone', 'Contact phone', 'Restaurant phone number'],
    ['address', 'Restaurant address', 'Street and area in Attock'],
    ['description', 'About the restaurant', 'Tell customers what you serve', true],
  ];
  return <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <CustomHeader title="Become a partner" icon="storefront-outline" />
    {status ? <View style={styles.statusCard}><Text style={styles.statusTitle}>Application {status}</Text><Text style={styles.statusCopy}>{status === 'approved' ? 'Your restaurant is approved. Partner tools are available in the Partner section.' : status === 'rejected' ? 'Please contact QuickBite support if you want to submit updated details.' : 'Your details are with the QuickBite team for review.'}</Text></View> : <Text style={styles.intro}>Tell us about your restaurant. Approved partners can publish a menu and manage customer orders.</Text>}
    {!status ? <View style={styles.card}>{fields.map(([key, label, placeholder, multiline]) => <View key={key} style={styles.field}><Text style={styles.label}>{label}</Text><TextInput style={[styles.input, multiline && styles.multiline]} value={form[key]} onChangeText={update(key)} placeholder={placeholder} placeholderTextColor={colors.textLight} multiline={Boolean(multiline)} /></View>)}<CustomButton title="Submit for review" onPress={submit} loading={loading} /></View> : null}
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
  </ScrollView>;
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40, paddingBottom: 30 }, intro: { color: colors.textLight, lineHeight: 21, marginVertical: 15 }, card: { backgroundColor: colors.card, padding: 16, borderRadius: 15, marginTop: 16 }, field: { marginBottom: 13 }, label: { color: colors.text, fontWeight: '700', marginBottom: 6 }, input: { minHeight: 46, backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: colors.text }, multiline: { minHeight: 90, textAlignVertical: 'top' }, statusCard: { backgroundColor: colors.card, borderRadius: 14, padding: 17, marginTop: 17 }, statusTitle: { color: colors.primary, fontSize: 18, fontWeight: '800', textTransform: 'capitalize' }, statusCopy: { color: colors.textLight, lineHeight: 20, marginTop: 7 }, message: { color: colors.primary, lineHeight: 19, marginTop: 13 } });
