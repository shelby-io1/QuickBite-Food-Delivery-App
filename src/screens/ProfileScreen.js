import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { useFocusEffect } from '@react-navigation/native';
import { auth, db } from '../services/firebase';
import CustomHeader from '../components/CustomHeader';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

export default function ProfileScreen() {
  const [form, setForm] = useState({ name: '', email: '', mobile: '', address: '' });
  const [saving, setSaving] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    const load = async () => {
      const user = auth?.currentUser;
      if (!user) return;
      let saved = {};
      if (db) {
        try { const snapshot = await getDoc(doc(db, 'users', user.uid, 'profile', 'details')); if (snapshot.exists()) saved = snapshot.data(); }
        catch (error) { Alert.alert('Could not load profile', error.message); }
      }
      if (active) setForm({ name: saved.name || user.displayName || '', email: user.email || '', mobile: saved.mobile || user.phoneNumber || '', address: saved.address || '' });
    };
    load();
    return () => { active = false; };
  }, []));
  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));
  const save = async () => {
    const user = auth?.currentUser;
    if (!user) return;
    if (!form.name.trim()) { Alert.alert('Name required', 'Enter your name to save your profile.'); return; }
    setSaving(true);
    try {
      await updateProfile(user, { displayName: form.name.trim() });
      if (db) await setDoc(doc(db, 'users', user.uid, 'profile', 'details'), { name: form.name.trim(), email: user.email || '', mobile: form.mobile.trim(), address: form.address.trim(), updatedAt: serverTimestamp() }, { merge: true });
      Alert.alert('Profile saved', 'Your profile details have been updated.');
    } catch (error) { Alert.alert('Could not save profile', error.message); }
    finally { setSaving(false); }
  };
  const field = (label, key, placeholder, options = {}) => <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput style={styles.input} value={form[key]} onChangeText={set(key)} placeholder={placeholder} placeholderTextColor={colors.textLight} editable={options.editable !== false} keyboardType={options.keyboardType || 'default'} multiline={options.multiline} /></View>;
  return <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <CustomHeader title="Profile" icon="person" />
    <Text style={styles.subtitle}>Your personal details</Text>
    <View style={styles.card}>{field('Name', 'name', 'Your name')}{field('Email', 'email', 'Email address', { editable: false, keyboardType: 'email-address' })}{field('Mobile number', 'mobile', 'Phone number', { keyboardType: 'phone-pad' })}{field('Address', 'address', 'Delivery address', { multiline: true })}</View>
    <CustomButton title="Save changes" onPress={save} loading={saving} style={styles.button} />
  </ScrollView>;
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40 }, subtitle: { color: colors.textLight, marginTop: 9, marginBottom: 16 }, card: { backgroundColor: colors.card, borderRadius: 15, padding: 16 }, field: { marginBottom: 14 }, label: { color: colors.text, fontWeight: '700', fontSize: 14, marginBottom: 7 }, input: { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, fontSize: 15, minHeight: 47 }, button: { marginTop: 18 } });
