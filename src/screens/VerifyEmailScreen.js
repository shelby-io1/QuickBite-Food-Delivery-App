import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { reload, sendEmailVerification, signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

export default function VerifyEmailScreen({ onVerified }) {
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState('');
  const email = auth?.currentUser?.email || 'your Gmail address';

  const resend = async () => {
    if (!auth?.currentUser) return;
    setSending(true);
    setMessage('');
    try {
      await sendEmailVerification(auth.currentUser);
      setMessage(`Verification email sent to ${email}. Check your inbox and spam folder.`);
    } catch (error) {
      setMessage(error.message || 'Could not send the verification email. Please try again.');
    } finally { setSending(false); }
  };

  const checkVerification = async () => {
    if (!auth?.currentUser) return;
    setChecking(true);
    setMessage('');
    try {
      await reload(auth.currentUser);
      if (auth.currentUser.emailVerified) {
        await auth.currentUser.getIdToken(true);
        onVerified(auth.currentUser);
      }
      else setMessage('Your email is not verified yet. Open the link in the email, then check again.');
    } catch (error) {
      setMessage(error.message || 'Could not check verification. Please try again.');
    } finally { setChecking(false); }
  };

  const useDifferentAccount = async () => {
    try { await signOut(auth); }
    catch (error) { setMessage(error.message || 'Could not sign out. Please try again.'); }
  };

  return <View style={styles.container}>
    <View style={styles.card}>
      <Text style={styles.eyebrow}>ONE LAST STEP</Text>
      <Text style={styles.title}>Verify your Gmail</Text>
      <Text style={styles.copy}>We sent a verification link to <Text style={styles.email}>{email}</Text>. Open that email and follow the link to activate your account.</Text>
      {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
      <CustomButton title={checking ? 'Checking…' : 'I verified my email'} onPress={checkVerification} loading={checking} style={styles.primaryButton} />
      <CustomButton title="Resend verification email" onPress={resend} loading={sending} variant="outline" style={styles.secondaryButton} />
      <Text onPress={useDifferentAccount} style={styles.signOut}>Use a different Gmail address</Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', backgroundColor: colors.background, padding: 22 },
  card: { backgroundColor: colors.card, borderRadius: 18, padding: 24 },
  eyebrow: { color: colors.primary, fontWeight: '800', fontSize: 12, letterSpacing: 1.2 },
  title: { color: colors.text, fontWeight: '900', fontSize: 28, marginTop: 10 },
  copy: { color: colors.textLight, fontSize: 15, lineHeight: 23, marginTop: 12 },
  email: { color: colors.text, fontWeight: '700' },
  message: { color: colors.primary, fontSize: 13, lineHeight: 19, marginTop: 14 },
  primaryButton: { marginTop: 22 }, secondaryButton: { marginTop: 11 },
  signOut: { color: colors.textLight, textAlign: 'center', paddingTop: 20, fontWeight: '700' },
});
