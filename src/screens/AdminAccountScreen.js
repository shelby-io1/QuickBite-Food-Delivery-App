import React, { useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { requireSupabase } from '../services/supabase';
import { useRoles } from '../context/RoleContext';
import colors from '../theme/colors';

export default function AdminAccountScreen() {
  const { user } = useRoles();
  const [confirming, setConfirming] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  const signOut = async () => {
    setSigningOut(true);
    setError('');
    try {
      const { error: signOutError } = await requireSupabase().auth.signOut();
      if (signOutError) throw signOutError;
      setConfirming(false);
    } catch (signOutError) {
      setError(signOutError.message || 'Could not sign out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  };

  return <View style={styles.container}>
    <Text style={styles.kicker}>QUICKBITE CONTROL</Text>
    <Text style={styles.title}>Admin account</Text>
    <View style={styles.card}>
      <View style={styles.avatar}><Ionicons name="shield-checkmark" size={25} color={colors.background} /></View>
      <Text style={styles.name}>{user?.user_metadata?.full_name || 'QuickBite administrator'}</Text>
      <Text style={styles.email}>{user?.email || ''}</Text>
      <View style={styles.badge}><Text style={styles.badgeText}>ADMINISTRATOR</Text></View>
    </View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <TouchableOpacity style={styles.signOutButton} onPress={() => { setError(''); setConfirming(true); }}>
      <Ionicons name="log-out-outline" size={20} color={colors.textWhite} />
      <Text style={styles.signOutText}>Sign out</Text>
    </TouchableOpacity>

    <Modal transparent visible={confirming} animationType="fade" onRequestClose={() => !signingOut && setConfirming(false)}>
      <View style={styles.shade}><View style={styles.dialog}>
        <Text style={styles.dialogTitle}>Sign out of QuickBite?</Text>
        <Text style={styles.dialogCopy}>You will need to sign in again to access the admin console.</Text>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <TouchableOpacity style={[styles.confirmButton, signingOut && styles.disabled]} disabled={signingOut} onPress={signOut}>
          {signingOut ? <ActivityIndicator color={colors.textWhite} /> : <Text style={styles.confirmText}>Sign out</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} disabled={signingOut} onPress={() => setConfirming(false)}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
      </View></View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 40 },
  kicker: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1.4 },
  title: { color: colors.text, fontSize: 26, fontWeight: '900', marginTop: 5, marginBottom: 18 },
  card: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 16, padding: 22 },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 12 },
  email: { color: colors.textLight, fontSize: 13, marginTop: 4 },
  badge: { marginTop: 13, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 14, backgroundColor: colors.inputBg },
  badgeText: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  signOutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 52, borderRadius: 12, backgroundColor: colors.danger, marginTop: 18 },
  signOutText: { color: colors.textWhite, fontSize: 15, fontWeight: '800' },
  error: { color: colors.danger, fontSize: 13, textAlign: 'center', marginTop: 12 },
  shade: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(0,0,0,0.72)' },
  dialog: { backgroundColor: colors.card, borderRadius: 18, padding: 22 },
  dialogTitle: { color: colors.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  dialogCopy: { color: colors.textLight, textAlign: 'center', lineHeight: 19, marginTop: 8, marginBottom: 18 },
  confirmButton: { minHeight: 48, borderRadius: 12, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: colors.textWhite, fontWeight: '800' },
  cancelButton: { minHeight: 44, justifyContent: 'center', alignItems: 'center', marginTop: 7 },
  cancelText: { color: colors.textLight, fontWeight: '700' },
  disabled: { opacity: 0.65 },
});
