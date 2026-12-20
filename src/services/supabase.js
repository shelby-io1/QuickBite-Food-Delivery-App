import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { auth } from './firebase';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = supabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
  accessToken: async () => {
    const user = auth?.currentUser;
    return user ? user.getIdToken() : null;
  },
}) : null;

export const requireSupabase = () => {
  if (!supabase) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.local, then restart Expo.');
  if (!auth?.currentUser) throw new Error('Please sign in before using QuickBite data.');
  return supabase;
};
