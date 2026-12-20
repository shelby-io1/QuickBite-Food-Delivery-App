import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { auth } from '../services/firebase';
import { requireSupabase } from '../services/supabase';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/menu';
import CustomHeader from '../components/CustomHeader';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

export default function RestaurantScreen() {
  const { addItem } = useCart();
  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState('');
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    if (!auth?.currentUser) { setLoading(false); return; }
    setLoading(true); setMessage('');
    try {
      const client = requireSupabase();
      const { data: approved, error } = await client.from('restaurants').select('*').eq('status', 'approved').eq('is_open', true).order('restaurant_name');
      if (error) throw error;
      const withMenu = await Promise.all(approved.map(async (restaurant) => {
        const { data: items, error: menuError } = await client.from('menu_items').select('*').eq('restaurant_id', restaurant.id).eq('is_available', true).order('created_at', { ascending: false });
        if (menuError) throw menuError;
        const menu = (items || []).map((entry) => ({
          id: entry.id,
          partnerId: restaurant.id,
          menuItemId: entry.id,
          mealId: `partner_${restaurant.id}_${entry.id}`,
          currency: 'PKR',
          name: entry.name,
          description: entry.description,
          image: entry.image,
          unitPriceMinor: entry.price_minor,
        }));
        return { ...restaurant, menu };
      }));
      setRestaurants(withMenu);
    } catch (error) { setMessage(error.message || 'Could not load partner restaurants.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? restaurants.filter((restaurant) => `${restaurant.restaurant_name} ${restaurant.cuisine} ${restaurant.address} ${restaurant.menu.map((item) => item.name).join(' ')}`.toLowerCase().includes(term)) : restaurants;
  }, [restaurants, search]);

  const add = async (item) => {
    const key = `${item.partnerId}/${item.menuItemId}`;
    setAddingId(key); setMessage('');
    try { await addItem(item); setMessage(`${item.name} added to your cart.`); }
    catch (error) { setMessage(error.message || 'Could not add this item.'); }
    finally { setAddingId(''); }
  };

  const renderRestaurant = ({ item }) => <View style={styles.restaurantCard}>
    <TouchableOpacity style={styles.restaurantHeader} onPress={() => setOpenId((current) => current === item.id ? null : item.id)} activeOpacity={0.75}>
      <View style={styles.storeIcon}><Ionicons name="restaurant-outline" size={25} color={colors.primary} /></View>
      <View style={styles.restaurantCopy}><Text style={styles.restaurantName}>{item.restaurant_name}</Text><Text style={styles.meta}>{item.cuisine} · {item.address}</Text></View>
      <Ionicons name={openId === item.id ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textLight} />
    </TouchableOpacity>
    {openId === item.id ? <View style={styles.menuList}>{item.menu.length ? item.menu.map((food) => <View key={food.id} style={styles.foodRow}>
      {food.image ? <Image source={{ uri: food.image }} style={styles.foodImage} /> : <View style={styles.foodFallback}><Ionicons name="fast-food-outline" size={21} color={colors.primary} /></View>}
      <View style={styles.foodCopy}><Text style={styles.foodName}>{food.name}</Text>{food.description ? <Text style={styles.meta}>{food.description}</Text> : null}<Text style={styles.price}>{formatPrice(food.priceMinor)}</Text></View>
      <TouchableOpacity style={styles.addButton} onPress={() => add(food)} disabled={Boolean(addingId)} accessibilityRole="button" accessibilityLabel={`Add ${food.name} to cart`}><Ionicons name="add" size={22} color={colors.background} /></TouchableOpacity>
    </View>) : <Text style={styles.emptyMenu}>This restaurant hasn’t published menu items yet.</Text>}</View> : null}
  </View>;

  return <View style={styles.container}>
    <View style={styles.header}><CustomHeader title="Restaurants in Attock" icon="restaurant" /><Text style={styles.subtitle}>Menus published by local QuickBite partners.</Text><TextInput style={styles.search} value={search} onChangeText={setSearch} placeholder="Search restaurants and meals" placeholderTextColor={colors.textLight} /></View>
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
    {loading ? <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View> : visible.length ? <FlatList data={visible} keyExtractor={(item) => item.id} renderItem={renderRestaurant} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false} /> : <View style={styles.center}><Ionicons name="storefront-outline" size={53} color={colors.border} /><Text style={styles.emptyTitle}>{search ? 'No matches found' : 'No partner menus yet'}</Text><Text style={styles.meta}>{search ? 'Try another restaurant or food name.' : 'Approved restaurants will appear here when they publish menu items.'}</Text><CustomButton title="Refresh restaurants" onPress={load} style={styles.refresh} /></View>}
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 18 }, header: { paddingTop: 38 }, subtitle: { color: colors.textLight, fontSize: 12, marginTop: 2 }, search: { color: colors.text, backgroundColor: colors.card, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 11, marginTop: 12, marginBottom: 12 }, list: { paddingBottom: 20 }, message: { color: colors.primary, fontSize: 12, marginBottom: 8 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22 }, emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 12 }, meta: { color: colors.textLight, fontSize: 11, lineHeight: 16, marginTop: 3 }, refresh: { marginTop: 18 },
  restaurantCard: { backgroundColor: colors.card, borderRadius: 14, marginBottom: 10, overflow: 'hidden' }, restaurantHeader: { flexDirection: 'row', alignItems: 'center', padding: 13, gap: 10 }, storeIcon: { width: 43, height: 43, borderRadius: 12, backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' }, restaurantCopy: { flex: 1 }, restaurantName: { color: colors.text, fontSize: 15, fontWeight: '800' }, menuList: { borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 12 }, foodRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, foodImage: { width: 52, height: 52, borderRadius: 9 }, foodFallback: { width: 52, height: 52, borderRadius: 9, backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' }, foodCopy: { flex: 1 }, foodName: { color: colors.text, fontWeight: '700', fontSize: 13 }, price: { color: colors.primary, fontWeight: '800', fontSize: 12, marginTop: 4 }, addButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, emptyMenu: { color: colors.textLight, textAlign: 'center', padding: 17, fontSize: 12 },
});
