import { requireSupabase } from './supabase';

const toProduct = (restaurant, item) => ({
  id: item.id,
  mealId: `partner_${restaurant.id}_${item.id}`,
  partnerId: restaurant.id,
  menuItemId: item.id,
  name: item.name,
  description: item.description || '',
  image: item.image || '',
  category: restaurant.cuisine || '',
  restaurantName: restaurant.restaurant_name,
  restaurantAddress: restaurant.address || '',
  unitPriceMinor: item.price_minor,
  currency: 'PKR',
});

export const fetchPublishedRestaurants = async () => {
  const client = requireSupabase();
  const { data: restaurants, error } = await client.from('restaurants').select('*').eq('status', 'approved').eq('is_open', true).order('restaurant_name');
  if (error) throw error;
  return Promise.all((restaurants || []).map(async (restaurant) => {
    const { data: items, error: menuError } = await client.from('menu_items').select('*').eq('restaurant_id', restaurant.id).eq('is_available', true).order('created_at', { ascending: false });
    if (menuError) throw menuError;
    return { ...restaurant, menu: (items || []).map((item) => toProduct(restaurant, item)) };
  }));
};

export const fetchPublishedMenuItem = async (id) => {
  const itemId = String(id || '').startsWith('partner_') ? String(id).split('_').at(-1) : String(id || '');
  if (!itemId) return null;
  const client = requireSupabase();
  const { data: item, error } = await client.from('menu_items').select('*').eq('id', itemId).eq('is_available', true).maybeSingle();
  if (error) throw error;
  if (!item) return null;
  const { data: restaurant, error: restaurantError } = await client.from('restaurants').select('*').eq('id', item.restaurant_id).eq('status', 'approved').eq('is_open', true).maybeSingle();
  if (restaurantError) throw restaurantError;
  return restaurant ? toProduct(restaurant, item) : null;
};
