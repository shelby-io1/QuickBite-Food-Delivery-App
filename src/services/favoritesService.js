import { getCurrentUser, requireSupabase } from './supabase';
import { fetchPublishedMenuItem } from './catalog';

export const getFavorites = async () => {
  const user = await getCurrentUser();
  if (!user) return [];
  const { data, error } = await requireSupabase().from('favorites').select('*').eq('user_id', user.uid).order('added_at', { ascending: false });
  if (error) throw error;
  const published = await Promise.all((data || []).map(async (favorite) => {
    const item = await fetchPublishedMenuItem(favorite.meal_id);
    return item ? { ...item, id: item.mealId, addedAt: favorite.added_at } : null;
  }));
  return published.filter(Boolean);
};

export const addFavorite = async (item) => {
  const user = await getCurrentUser();
  if (!user) throw new Error('Sign in to save favorites.');
  const { error } = await requireSupabase().from('favorites').upsert({ user_id: user.uid, meal_id: String(item.id), name: item.name, image: item.image || '', category: item.category || '' }, { onConflict: 'user_id,meal_id', ignoreDuplicates: true });
  if (error) throw error;
  return true;
};

export const removeFavorite = async (itemId) => {
  const user = await getCurrentUser();
  if (!user) return false;
  const { error } = await requireSupabase().from('favorites').delete().eq('user_id', user.uid).eq('meal_id', String(itemId));
  if (error) throw error;
  return true;
};

export const isFavorite = async (itemId) => (await getFavorites()).some((item) => String(item.id) === String(itemId));

export const clearFavorites = async () => {
  const user = await getCurrentUser();
  if (!user) return false;
  const { error } = await requireSupabase().from('favorites').delete().eq('user_id', user.uid);
  if (error) throw error;
  return true;
};
