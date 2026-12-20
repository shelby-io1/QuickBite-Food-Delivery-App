import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = supabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    storage: AsyncStorage,
  },
}) : null;

export const getCurrentUser = async () => {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  const user = data.user;
  return user ? {
    uid: user.id,
    email: user.email || '',
    displayName: user.user_metadata?.full_name || '',
    emailVerified: Boolean(user.email_confirmed_at),
    phoneNumber: user.phone || '',
    raw: user,
  } : null;
};

export const requireSupabase = () => {
  if (!supabase) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local, then restart Expo.');
  return supabase;
};
