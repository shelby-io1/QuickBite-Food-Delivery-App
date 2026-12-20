import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { fetchPublishedRestaurants } from '../services/catalog';
import { formatPrice } from '../data/menu';
import colors from '../theme/colors';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export default function HomeScreen({ navigation }) {
  const [restaurants, setRestaurants] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setRestaurants(await fetchPublishedRestaurants()); }
    catch (loadError) { setError(loadError.message || 'Could not load today’s menu.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openExplore = (search = query) => navigation.getParent()?.navigate('Explore', { search: search.trim() });
  const available = useMemo(() => restaurants.filter((restaurant) => restaurant.menu.length > 0), [restaurants]);
  const cuisines = useMemo(() => [...new Set(available.map((restaurant) => restaurant.cuisine).filter(Boolean))], [available]);
  const picks = useMemo(() => available.flatMap((restaurant) => restaurant.menu.map((item) => ({ ...item, restaurantName: restaurant.restaurant_name }))).slice(0, 8), [available]);

  return <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View style={styles.topLine}>
      <View><Text style={styles.greeting}>{greeting()}</Text><Text style={styles.subtitle}>What are you craving today?</Text></View>
      <TouchableOpacity style={styles.iconButton} onPress={() => navigation.getParent()?.navigate('Account', { screen: 'Favorites' })} accessibilityRole="button" accessibilityLabel="Open favourites"><Ionicons name="heart-outline" size={22} color={colors.primary} /></TouchableOpacity>
    </View>

    <View style={styles.searchBox}>
      <Ionicons name="search-outline" size={20} color={colors.textLight} />
      <TextInput value={query} onChangeText={setQuery} onSubmitEditing={() => openExplore()} placeholder="Restaurants, dishes, cuisines" placeholderTextColor={colors.textLight} style={styles.searchInput} returnKeyType="search" />
      <TouchableOpacity onPress={() => openExplore()} style={styles.searchButton}><Ionicons name="arrow-forward" size={18} color={colors.background} /></TouchableOpacity>
    </View>

    <View style={styles.hero}>
      <View style={styles.heroCopy}><Text style={styles.heroEyebrow}>QUICKBITE</Text><Text style={styles.heroTitle}>Good food, closer.</Text><Text style={styles.heroSub}>Discover meals made by restaurants near you.</Text><TouchableOpacity style={styles.heroButton} onPress={() => openExplore('')}><Text style={styles.heroButtonText}>Explore menus</Text><Ionicons name="arrow-forward" size={16} color={colors.background} /></TouchableOpacity></View>
      <View style={styles.heroArt}><Ionicons name="restaurant" size={45} color={colors.background} /></View>
    </View>

    {loading ? <View style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={styles.muted}>Finding available menus…</Text></View> : error ? <View style={styles.errorCard}><Text style={styles.errorText}>{error}</Text><TouchableOpacity onPress={load}><Text style={styles.retry}>Try again</Text></TouchableOpacity></View> : <>
      {cuisines.length ? <View style={styles.section}>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Browse by cuisine</Text><TouchableOpacity onPress={() => openExplore('')}><Text style={styles.seeAll}>See all</Text></TouchableOpacity></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{cuisines.map((cuisine) => <TouchableOpacity key={cuisine} style={styles.chip} onPress={() => openExplore(cuisine)}><Ionicons name="fast-food-outline" size={17} color={colors.primary} /><Text style={styles.chipText}>{cuisine}</Text></TouchableOpacity>)}</ScrollView>
      </View> : null}

      <View style={styles.section}>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Restaurants near you</Text><TouchableOpacity onPress={() => openExplore('')}><Text style={styles.seeAll}>See all</Text></TouchableOpacity></View>
        {available.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.restaurantRail}>{available.slice(0, 6).map((restaurant) => <TouchableOpacity key={restaurant.id} style={styles.restaurantCard} onPress={() => openExplore(restaurant.restaurant_name)} activeOpacity={0.85}>
          <View style={styles.restaurantArt}><Ionicons name="storefront-outline" size={30} color={colors.primary} /><View style={styles.openPill}><View style={styles.openDot} /><Text style={styles.openText}>OPEN</Text></View></View>
          <Text style={styles.restaurantName} numberOfLines={1}>{restaurant.restaurant_name}</Text><Text style={styles.restaurantMeta} numberOfLines={1}>{restaurant.cuisine || 'Restaurant'} · {restaurant.menu.length} {restaurant.menu.length === 1 ? 'item' : 'items'}</Text>
        </TouchableOpacity>)}</ScrollView> : <View style={styles.emptyCard}><Ionicons name="storefront-outline" size={30} color={colors.textLight} /><Text style={styles.emptyTitle}>New menus are on the way</Text><Text style={styles.muted}>Approved restaurants will appear here after they publish available items.</Text></View>}
      </View>

      {picks.length ? <View style={styles.section}>
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Menu highlights</Text><TouchableOpacity onPress={() => openExplore('')}><Text style={styles.seeAll}>Browse all</Text></TouchableOpacity></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.picksRail}>{picks.map((item) => <TouchableOpacity key={item.mealId} style={styles.pickCard} onPress={() => navigation.navigate('FoodDetail', { meal: item })} activeOpacity={0.85}>
          {item.image ? <Image source={{ uri: item.image }} style={styles.pickImage} resizeMode="cover" /> : <View style={[styles.pickImage, styles.pickFallback]}><Ionicons name="fast-food-outline" size={30} color={colors.primary} /></View>}
          <Text style={styles.pickName} numberOfLines={1}>{item.name}</Text><Text style={styles.pickRestaurant} numberOfLines={1}>{item.restaurantName}</Text><Text style={styles.pickPrice}>{formatPrice(item.unitPriceMinor, item.currency || 'PKR')}</Text>
        </TouchableOpacity>)}</ScrollView>
      </View> : null}
    </>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { paddingHorizontal: 18, paddingTop: 40, paddingBottom: 30 },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, greeting: { color: colors.textLight, fontSize: 13, fontWeight: '600' }, subtitle: { color: colors.text, fontSize: 21, fontWeight: '900', marginTop: 4 },
  iconButton: { width: 43, height: 43, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 14, marginTop: 19, padding: 8, paddingLeft: 13 }, searchInput: { flex: 1, color: colors.text, minHeight: 40, paddingVertical: 6 }, searchButton: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  hero: { backgroundColor: colors.primary, borderRadius: 19, padding: 18, marginTop: 17, minHeight: 162, flexDirection: 'row', overflow: 'hidden' }, heroCopy: { flex: 1, zIndex: 1 }, heroEyebrow: { color: colors.background, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 }, heroTitle: { color: colors.background, fontSize: 23, fontWeight: '900', marginTop: 5 }, heroSub: { color: colors.background, opacity: 0.78, fontSize: 12, lineHeight: 17, marginTop: 5, maxWidth: 215 }, heroButton: { backgroundColor: colors.textWhite, borderRadius: 9, alignSelf: 'flex-start', flexDirection: 'row', gap: 7, alignItems: 'center', paddingHorizontal: 11, paddingVertical: 9, marginTop: 12 }, heroButtonText: { color: colors.background, fontSize: 11, fontWeight: '800' }, heroArt: { width: 74, height: 74, borderRadius: 37, backgroundColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginLeft: 6 },
  section: { marginTop: 25 }, sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 }, sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800' }, seeAll: { color: colors.primary, fontSize: 12, fontWeight: '700' }, chips: { gap: 8, paddingRight: 4 }, chip: { backgroundColor: colors.card, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', gap: 7, alignItems: 'center' }, chipText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  restaurantRail: { gap: 10, paddingRight: 5 }, restaurantCard: { width: 188, backgroundColor: colors.card, borderRadius: 15, padding: 11 }, restaurantArt: { height: 88, backgroundColor: colors.inputBg, borderRadius: 11, alignItems: 'center', justifyContent: 'center', position: 'relative' }, openPill: { position: 'absolute', right: 7, top: 7, backgroundColor: colors.card, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }, openDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.success }, openText: { color: colors.textLight, fontSize: 8, fontWeight: '900' }, restaurantName: { color: colors.text, fontSize: 14, fontWeight: '800', marginTop: 9 }, restaurantMeta: { color: colors.textLight, fontSize: 11, marginTop: 3 },
  picksRail: { gap: 10, paddingRight: 5 }, pickCard: { width: 150, backgroundColor: colors.card, borderRadius: 14, padding: 9 }, pickImage: { width: '100%', height: 94, borderRadius: 10 }, pickFallback: { backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' }, pickName: { color: colors.text, fontSize: 13, fontWeight: '800', marginTop: 8 }, pickRestaurant: { color: colors.textLight, fontSize: 10, marginTop: 3 }, pickPrice: { color: colors.primary, fontSize: 13, fontWeight: '800', marginTop: 5 },
  emptyCard: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 18 }, emptyTitle: { color: colors.text, fontWeight: '800', marginTop: 8 }, muted: { color: colors.textLight, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 5 }, loading: { alignItems: 'center', paddingVertical: 30 }, errorCard: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 14, padding: 18, marginTop: 20 }, errorText: { color: colors.danger, textAlign: 'center' }, retry: { color: colors.primary, fontWeight: '800', marginTop: 10 },
});
