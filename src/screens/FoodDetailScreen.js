import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Image, ScrollView, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { addFavorite, removeFavorite, getFavorites } from '../services/favoritesService';
import { fetchMealById } from '../services/api';
import { useCart } from '../context/CartContext';
import { formatPrice, getMenuItem } from '../data/menu';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

const FoodDetailScreen = ({ route, navigation }) => {
  const [meal, setMeal] = useState(route.params?.meal || null);
  const [isFav, setIsFav] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const { addItem } = useCart();

  useEffect(() => {
    let active = true;
    if (route.params?.meal) {
      setMeal(route.params.meal);
      return () => { active = false; };
    }
    const mealId = route.params?.mealId;
    setMeal(null);
    if (mealId) fetchMealById(mealId).then((result) => { if (active) setMeal(result); }).catch(() => {});
    return () => { active = false; };
  }, [route.params?.meal, route.params?.mealId]);

  useEffect(() => {
    if (!meal?.idMeal) return;
    let active = true;
    getFavorites().then((favs) => { if (active) setIsFav(favs.some((fav) => String(fav.id) === String(meal.idMeal))); });
    return () => { active = false; };
  }, [meal?.idMeal]);

  const product = meal ? getMenuItem(meal.idMeal) : null;
  const handleToggleFavorite = async () => {
    if (!meal) return;
    setFavLoading(true);
    try {
      const item = { id: meal.idMeal, name: meal.strMeal, image: meal.strMealThumb, category: meal.strCategory };
      if (isFav) {
        await removeFavorite(item.id);
        setIsFav(false);
      } else if (await addFavorite(item)) setIsFav(true);
    } catch (error) { Alert.alert('Favorites', error.message); }
    finally { setFavLoading(false); }
  };

  const handleAddToCart = async () => {
    setCartLoading(true);
    try {
      await addItem(meal, specialInstructions);
      navigation.getParent()?.navigate('Carts', { screen: 'OrderSetup' });
    } catch (error) { Alert.alert('Unavailable', error.message); }
    finally { setCartLoading(false); }
  };

  if (!meal) return <View style={styles.loading}><Text style={styles.instructions}>Loading meal details…</Text></View>;
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ingredient = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (ingredient && ingredient.trim()) ingredients.push({ ingredient, measure });
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Image source={{ uri: meal.strMealThumb }} style={styles.image} resizeMode="cover" />
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} accessibilityLabel="Go back"><Ionicons name="arrow-back" size={24} color={colors.textWhite} /></TouchableOpacity>
      <View style={styles.content}>
        <Text style={styles.category}>{meal.strCategory}</Text>
        <Text style={styles.name}>{meal.strMeal}</Text>
        <Text style={styles.area}>{meal.strArea} cuisine</Text>
        <View style={styles.orderBox}>
          <Text style={styles.orderBoxTitle}>{product ? 'Available to order' : 'Recipe details'}</Text>
          {product ? <>
            <Text style={styles.menuPrice}>{formatPrice(product.unitPriceMinor)} <Text style={styles.estimate}>· demo menu price</Text></Text>
            <Text style={styles.instructionsLabel}>Special instructions</Text>
            <TextInput style={styles.instructionsInput} value={specialInstructions} onChangeText={setSpecialInstructions} placeholder="Allergies, spice level, or notes for the kitchen" placeholderTextColor={colors.textLight} maxLength={240} multiline />
            <CustomButton title="Add to Cart" onPress={handleAddToCart} loading={cartLoading} style={styles.orderBtn} />
          </> : <Text style={styles.estimate}>This recipe is not in the current order catalog.</Text>}
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingredients</Text>
          {ingredients.map((item, index) => <View key={`${item.ingredient}-${index}`} style={styles.ingredientRow}><View style={styles.bullet} /><Text style={styles.ingredientText}>{item.ingredient} · {item.measure}</Text></View>)}
        </View>
        <View style={styles.section}><Text style={styles.sectionTitle}>Instructions</Text><Text style={styles.instructions}>{meal.strInstructions}</Text></View>
        <CustomButton title={isFav ? 'Remove from Favorites' : 'Add to Favorites'} variant={isFav ? 'outline' : 'primary'} onPress={handleToggleFavorite} loading={favLoading} style={styles.favBtn} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, loading: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: 20 },
  image: { width: '100%', height: 300 }, backBtn: { position: 'absolute', top: 44, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  content: { padding: 20 }, category: { color: colors.primary, textTransform: 'uppercase', fontWeight: '700', fontSize: 12 }, name: { color: colors.text, fontSize: 26, fontWeight: '900', marginTop: 4 }, area: { color: colors.textLight, marginTop: 4 },
  orderBox: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginTop: 18 }, orderBoxTitle: { color: colors.text, fontSize: 16, fontWeight: '800' }, menuPrice: { color: colors.primary, fontSize: 18, fontWeight: '800', marginTop: 12 }, estimate: { color: colors.textLight, fontSize: 12, fontWeight: '400' }, instructionsLabel: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 14, marginBottom: 6 }, instructionsInput: { minHeight: 70, color: colors.text, textAlignVertical: 'top', backgroundColor: colors.inputBg, borderRadius: 10, padding: 11 }, orderBtn: { marginTop: 12 },
  section: { marginTop: 22 }, sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 10 }, ingredientRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 7 }, bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary, marginRight: 10 }, ingredientText: { color: colors.text, flex: 1, fontSize: 14 }, instructions: { color: colors.text, fontSize: 14, lineHeight: 22 }, favBtn: { marginTop: 24, marginBottom: 30 },
});

export default FoodDetailScreen;
