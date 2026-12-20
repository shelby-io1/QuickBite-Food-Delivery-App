import React, { useCallback, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getCurrentUser, requireSupabase } from '../services/supabase';
import CustomHeader from '../components/CustomHeader';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

export default function ProfileScreen() {
  const [form, setForm] = useState({ name: '', email: '', mobile: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [savedVisible, setSavedVisible] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    const load = async () => {
      const user = await getCurrentUser();
      if (!user) return;
      let saved = {};
      try {
        const { data, error } = await requireSupabase().from('profiles').select('*').eq('user_id', user.uid).maybeSingle();
        if (error) throw error;
        saved = data || {};
      } catch (error) { if (active) Alert.alert('Could not load profile', error.message); }
      if (active) setForm({ name: saved.display_name || user.displayName || '', email: user.email || '', mobile: saved.mobile || user.phoneNumber || '', address: saved.address || '' });
    };
    load();
    return () => { active = false; };
  }, []));
  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));
  const save = async () => {
    const user = await getCurrentUser();
    if (!user) return;
    if (!form.name.trim()) { Alert.alert('Name required', 'Enter your name to save your profile.'); return; }
    setSaving(true);
    try {
      const { error: authError } = await requireSupabase().auth.updateUser({ data: { full_name: form.name.trim() } });
      if (authError) throw authError;
      const { error } = await requireSupabase().from('profiles').upsert({ user_id: user.uid, email: user.email || '', display_name: form.name.trim(), mobile: form.mobile.trim(), address: form.address.trim(), updated_at: new Date().toISOString() });
      if (error) throw error;
      setSavedVisible(true);
    } catch (error) { Alert.alert('Could not save profile', error.message); }
    finally { setSaving(false); }
  };
  const field = (label, key, placeholder, options = {}) => <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput style={styles.input} value={form[key]} onChangeText={set(key)} placeholder={placeholder} placeholderTextColor={colors.textLight} editable={options.editable !== false} keyboardType={options.keyboardType || 'default'} multiline={options.multiline} /></View>;
  return <>
  <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <CustomHeader title="Profile" icon="person" />
    <Text style={styles.subtitle}>Your personal details</Text>
    <View style={styles.card}>{field('Name', 'name', 'Your name')}{field('Email', 'email', 'Email address', { editable: false, keyboardType: 'email-address' })}{field('Mobile number', 'mobile', 'Phone number', { keyboardType: 'phone-pad' })}{field('Address', 'address', 'Delivery address', { multiline: true })}</View>
    <CustomButton title="Save changes" onPress={save} loading={saving} style={styles.button} />
  </ScrollView>
  <Modal transparent visible={savedVisible} animationType="fade" onRequestClose={() => setSavedVisible(false)}>
    <View style={styles.shade}><View style={styles.dialog}>
      <View style={styles.successIcon}><Text style={styles.checkmark}>✓</Text></View>
      <Text style={styles.dialogTitle}>Settings saved</Text>
      <Text style={styles.dialogCopy}>Your profile details have been updated.</Text>
      <TouchableOpacity style={styles.doneButton} onPress={() => setSavedVisible(false)}><Text style={styles.doneText}>Done</Text></TouchableOpacity>
    </View></View>
  </Modal>
  </>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40 }, subtitle: { color: colors.textLight, marginTop: 9, marginBottom: 16 }, card: { backgroundColor: colors.card, borderRadius: 15, padding: 16 }, field: { marginBottom: 14 }, label: { color: colors.text, fontWeight: '700', fontSize: 14, marginBottom: 7 }, input: { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, fontSize: 15, minHeight: 47 }, button: { marginTop: 18 },
  shade: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(0,0,0,0.72)' }, dialog: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 18, padding: 24 }, successIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, checkmark: { color: colors.background, fontSize: 29, fontWeight: '900' }, dialogTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 14 }, dialogCopy: { color: colors.textLight, textAlign: 'center', marginTop: 7 }, doneButton: { alignSelf: 'stretch', minHeight: 46, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 19 }, doneText: { color: colors.background, fontWeight: '800' },
});
