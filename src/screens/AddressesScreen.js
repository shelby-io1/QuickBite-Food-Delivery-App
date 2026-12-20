import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../services/firebase';
import CustomHeader from '../components/CustomHeader';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';
import { useFocusEffect } from '@react-navigation/native';

const blank = { label: 'Home', recipientName: '', phone: '', line1: '', line2: '', city: 'Attock', postalCode: '' };

const AddressesScreen = ({ navigation, route }) => {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(false);
  const selecting = Boolean(route.params?.select);

  const load = useCallback(async () => {
    if (!db || !auth?.currentUser) return;
    const snapshot = await getDocs(collection(db, 'users', auth.currentUser.uid, 'addresses'));
    setAddresses(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() })));
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    if (!values.recipientName || !values.phone || !values.line1 || !values.city) {
      Alert.alert('Missing details', 'Name, phone, street address, and city are required.');
      return;
    }
    setLoading(true);
    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'addresses'), { ...values, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      setForm(blank);
      await load();
    } catch (error) { Alert.alert('Could not save address', error.message); }
    finally { setLoading(false); }
  };

  const remove = (addressId) => Alert.alert('Remove address?', 'This saved address will be deleted.', [
    { text: 'Keep', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: async () => {
      try { await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'addresses', addressId)); await load(); }
      catch (error) { Alert.alert('Could not remove address', error.message); }
    } },
  ]);

  const choose = (address) => navigation.navigate(route.params?.returnTo || 'Checkout', { selectedAddress: address });
  const field = (key, placeholder, keyboardType = 'default') => (
    <TextInput style={styles.input} value={form[key]} onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))} placeholder={placeholder} placeholderTextColor={colors.textLight} keyboardType={keyboardType} />
  );

  return (
    <View style={styles.container}>
      <CustomHeader title="Delivery Addresses" icon="location" />
      <FlatList data={addresses} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.note}>No saved addresses yet.</Text>} renderItem={({ item }) => (
        <View style={styles.card}>
          <TouchableOpacity style={styles.addressInfo} onPress={() => selecting && choose(item)}>
            <Text style={styles.addressTitle}>{item.label || 'Address'} · {item.recipientName}</Text>
            <Text style={styles.addressText}>{item.line1}{item.line2 ? `, ${item.line2}` : ''}, {item.city}{item.postalCode ? ` ${item.postalCode}` : ''}</Text>
            <Text style={styles.addressText}>{item.phone}</Text>
          </TouchableOpacity>
          {selecting ? <TouchableOpacity onPress={() => choose(item)}><Text style={styles.select}>Use</Text></TouchableOpacity> : null}
          <TouchableOpacity onPress={() => remove(item.id)} accessibilityLabel="Delete address"><Ionicons name="trash-outline" size={20} color={colors.danger} /></TouchableOpacity>
        </View>
      )} ListFooterComponent={
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Add an address</Text>
          {field('label', 'Label (Home, Work)')}{field('recipientName', 'Recipient name')}{field('phone', 'Phone number', 'phone-pad')}{field('line1', 'Street address')}{field('line2', 'Apartment, suite (optional)')}{field('city', 'City')}{field('postalCode', 'Postal code (optional)', 'numeric')}
          <CustomButton title="Save Address" onPress={save} loading={loading} />
        </View>
      } />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 40 }, list: { paddingBottom: 30 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: 14, borderRadius: 12, marginTop: 12, gap: 12 },
  addressInfo: { flex: 1 }, addressTitle: { color: colors.text, fontWeight: '700' }, addressText: { color: colors.textLight, fontSize: 13, marginTop: 4 }, select: { color: colors.primary, fontWeight: '700' },
  formCard: { backgroundColor: colors.card, padding: 16, borderRadius: 14, marginTop: 20 }, formTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginBottom: 8 },
  input: { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, marginTop: 10 }, note: { color: colors.textLight, textAlign: 'center', padding: 20 },
});

export default AddressesScreen;
