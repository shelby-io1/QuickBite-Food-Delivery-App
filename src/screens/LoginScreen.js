import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { requireSupabase } from '../services/supabase';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

const LoginScreen = ({ navigation, route }) => {
  const [email, setEmail] = useState(route.params?.email || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState(route.params?.notice || '');

  const validate = () => {
    if (!email.trim()) return 'Please enter your email';
    if (!/\S+@\S+\.\S+/.test(email)) return 'Please enter a valid email';
    if (!password) return 'Please enter your password';
    return null;
  };

  const handleLogin = async () => {
    const error = validate();
    if (error) {
      Alert.alert('Validation Error', error);
      return;
    }

    setLoading(true);
    try {
      const { error } = await requireSupabase().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw error;
      Alert.alert('Welcome!', 'Logged in successfully');
    } catch (err) {
      const message = err.message?.toLowerCase().includes('not confirmed')
        ? 'Verify your email before signing in. Check your inbox for the QuickBite confirmation email.'
        : err.message || 'Login failed';
      if (message.startsWith('Verify your email')) setNotice(message);
      else Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      Alert.alert('Enter your email', 'Type your account email above, then tap Forgot password.');
      return;
    }
    try {
      const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) throw error;
      Alert.alert('Reset email sent', 'Check your inbox for a password reset link.');
    } catch (error) {
      Alert.alert('Could not send reset email', error.message || 'Please try again.');
    }
  };

  const resendVerification = async () => {
    if (!email.trim()) { setNotice('Enter your Gmail address above first.'); return; }
    setResending(true);
    try {
      const { error } = await requireSupabase().auth.resend({ type: 'signup', email: email.trim().toLowerCase() });
      if (error) throw error;
      setNotice('Verification email sent. Check your inbox and spam folder.');
    } catch (error) { setNotice(error.message || 'Could not resend the verification email.'); }
    finally { setResending(false); }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to continue ordering</Text>
        {notice ? <View><Text style={styles.notice}>{notice}</Text><TouchableOpacity onPress={resendVerification} disabled={resending}><Text style={styles.footerLink}>{resending ? 'Sending…' : 'Resend verification email'}</Text></TouchableOpacity></View> : null}

        <View style={styles.form}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            placeholderTextColor={colors.textLight}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor={colors.textLight}
            secureTextEntry
          />

          <TouchableOpacity style={styles.resetLink} onPress={handlePasswordReset}>
            <Text style={styles.footerLink}>Forgot password?</Text>
          </TouchableOpacity>

          <CustomButton
            title="Login"
            onPress={handleLogin}
            loading={loading}
            style={styles.loginBtn}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.footerLink}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textLight,
    marginTop: 4,
    marginBottom: 30,
  },
  form: {},
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  loginBtn: {
    marginTop: 24,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  footerText: {
    color: colors.textLight,
    fontSize: 14,
  },
  footerLink: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  resetLink: {
    alignSelf: 'flex-end',
    marginTop: 12,
  },
  notice: { color: colors.primary, fontSize: 13, lineHeight: 19, marginBottom: 10 },
});

export default LoginScreen;
