import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { addFavorite, getFavorites, removeFavorite } from '../services/favoritesService';
import { fetchPublishedMenuItem } from '../services/catalog';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/menu';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

export default function FoodDetailScreen({ route, navigation }) {
  const [meal, setMeal] = useState(route.params?.meal || null);
  const [loading, setLoading] = useState(!route.params?.meal);
  const [isFav, setIsFav] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const { addItem } = useCart();
  const id = meal?.mealId || meal?.id || route.params?.mealId;

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (route.params?.meal) {
        setMeal(route.params.meal);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const result = await fetchPublishedMenuItem(route.params?.mealId);
        if (active) setMeal(result);
      } catch (error) {
        if (active) Alert.alert('Menu item unavailable', error.message || 'Could not load this item.');
      } finally { if (active) setLoading(false); }
    };
    load();
    return () => { active = false; };
  }, [route.params?.meal, route.params?.mealId]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getFavorites().then((favs) => { if (active) setIsFav(favs.some((fav) => String(fav.id) === String(id))); }).catch(() => {});
    return () => { active = false; };
  }, [id]);

  const toggleFavorite = async () => {
    if (!meal) return;
    setFavLoading(true);
    try {
      const favorite = { id: meal.mealId || meal.id, name: meal.name, image: meal.image, category: meal.category };
      if (isFav) { await removeFavorite(favorite.id); setIsFav(false); }
      else if (await addFavorite(favorite)) setIsFav(true);
    } catch (error) { Alert.alert('Favorites', error.message); }
    finally { setFavLoading(false); }
  };

  const addToCart = async () => {
    setCartLoading(true);
    try {
      await addItem(meal, specialInstructions);
      navigation.getParent()?.navigate('Carts', { screen: 'OrderSetup' });
    } catch (error) { Alert.alert('Unavailable', error.message); }
    finally { setCartLoading(false); }
  };

  if (loading) return <View style={styles.loading}><ActivityIndicator color={colors.primary} size="large" /></View>;
  if (!meal) return <View style={styles.loading}><Ionicons name="fast-food-outline" size={48} color={colors.border} /><Text style={styles.unavailable}>This item is no longer available.</Text></View>;

  return <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
    {meal.image ? <Image source={{ uri: meal.image }} style={styles.image} resizeMode="cover" /> : <View style={[styles.image, styles.imageFallback]}><Ionicons name="fast-food-outline" size={58} color={colors.primary} /></View>}
    <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} accessibilityLabel="Go back"><Ionicons name="arrow-back" size={24} color={colors.textWhite} /></TouchableOpacity>
    <View style={styles.content}>
      {meal.category ? <Text style={styles.category}>{meal.category}</Text> : null}
      <View style={styles.titleRow}><Text style={styles.name}>{meal.name}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel={isFav ? 'Remove from favorites' : 'Add to favorites'} onPress={toggleFavorite} disabled={favLoading} style={styles.favBtn}><Ionicons name={isFav ? 'heart' : 'heart-outline'} size={27} color={isFav ? colors.danger : colors.primary} /></TouchableOpacity></View>
      {meal.restaurantName ? <Text style={styles.area}>From {meal.restaurantName}</Text> : null}
      {meal.description ? <Text style={styles.description}>{meal.description}</Text> : null}
      <View style={styles.orderBox}>
        <Text style={styles.orderBoxTitle}>Available to order</Text>
        <Text style={styles.menuPrice}>{formatPrice(meal.unitPriceMinor, meal.currency || 'PKR')}</Text>
        <Text style={styles.instructionsLabel}>Special instructions</Text>
        <TextInput style={styles.instructionsInput} value={specialInstructions} onChangeText={setSpecialInstructions} placeholder="Allergies, spice level, or notes for the kitchen" placeholderTextColor={colors.textLight} maxLength={240} multiline />
        <CustomButton title="Add to Cart" onPress={addToCart} loading={cartLoading} style={styles.orderBtn} />
      </View>
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center', padding: 20 },
  unavailable: { color: colors.textLight, marginTop: 12 },
  image: { width: '100%', height: 300 }, imageFallback: { backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center' },
  backBtn: { position: 'absolute', top: 44, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  content: { padding: 20 }, category: { color: colors.primary, textTransform: 'uppercase', fontWeight: '700', fontSize: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, name: { color: colors.text, fontSize: 26, fontWeight: '900', marginTop: 4, flex: 1 }, area: { color: colors.textLight, marginTop: 4 }, description: { color: colors.textLight, fontSize: 14, lineHeight: 21, marginTop: 12 },
  orderBox: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginTop: 18 }, orderBoxTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  menuPrice: { color: colors.primary, fontSize: 18, fontWeight: '800', marginTop: 12 }, instructionsLabel: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 14, marginBottom: 6 },
  instructionsInput: { minHeight: 70, color: colors.text, textAlignVertical: 'top', backgroundColor: colors.inputBg, borderRadius: 10, padding: 11 },
  orderBtn: { marginTop: 12 }, favBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});
