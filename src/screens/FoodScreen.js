import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { fetchMeals } from '../services/api';
import { getFavorites, addFavorite, removeFavorite } from '../services/favoritesService';
import FoodCard from '../components/FoodCard';
import SearchBar from '../components/SearchBar';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import { getMenuItem, formatPrice } from '../data/menu';
import { useFocusEffect } from '@react-navigation/native';

const FoodScreen = ({ navigation }) => {
  const [meals, setMeals] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [category, setCategory] = useState('All');
  const requestId = useRef(0);

  useFocusEffect(useCallback(() => { loadFavorites(); }, []));

  useEffect(() => {
    const timer = setTimeout(() => {
      loadMeals();
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const loadMeals = async () => {
    const request = ++requestId.current;
    try {
      if (request === requestId.current) {
        setError(null);
        if (!refreshing) setLoading(true);
      }
      const data = await fetchMeals(search);
      if (request === requestId.current) setMeals(data);
    } catch (err) {
      if (request === requestId.current) setError('Failed to load meals. Please try again.');
    } finally {
      if (request === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  const loadFavorites = async () => {
    const favs = await getFavorites();
    setFavorites(favs);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadMeals();
  };

  const handleFavorite = async (meal) => {
    const item = {
      id: meal.idMeal,
      name: meal.strMeal,
      image: meal.strMealThumb,
      category: meal.strCategory,
    };

    const fav = favorites.find((f) => f.id === item.id);
    if (fav) {
      await removeFavorite(item.id);
    } else {
      await addFavorite(item);
    }
    loadFavorites();
  };

  const isItemFavorite = (mealId) => {
    return favorites.some((f) => f.id === mealId);
  };

  const renderMeal = ({ item }) => (
    <FoodCard
      image={item.strMealThumb}
      name={item.strMeal}
      category={item.strCategory}
      price={getMenuItem(item.idMeal) ? formatPrice(getMenuItem(item.idMeal).unitPriceMinor) : null}
      isFavorite={isItemFavorite(item.idMeal)}
      onPress={() => navigation.navigate('FoodDetail', { meal: item })}
      onFavorite={() => handleFavorite(item)}
    />
  );

  const categories = ['All', ...new Set(meals.map((meal) => meal.strCategory).filter(Boolean))];
  const visibleMeals = category === 'All' ? meals : meals.filter((meal) => meal.strCategory === category);

  if (loading && meals.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading delicious meals...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerSection}>
        <View style={styles.titleRow}>
          <CustomHeader title="Food in Attock" icon="restaurant" />
          <TouchableOpacity style={styles.favoritesButton} onPress={() => navigation.getParent()?.navigate('Account', { screen: 'Favorites' })} accessibilityRole="button" accessibilityLabel="Open favorites">
            <Ionicons name="heart" size={23} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <Text style={styles.locationNote}>Attock preview menu · displayed prices are samples while restaurant menus are being confirmed.</Text>
        <View style={styles.searchContainer}>
          <SearchBar
            value={search}
            onChangeText={(value) => { setCategory('All'); setSearch(value); }}
            placeholder="Search meals..."
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
          {categories.map((value) => <TouchableOpacity key={value} style={[styles.categoryChip, category === value && styles.categoryChipSelected]} onPress={() => setCategory(value)}><Text style={[styles.categoryText, category === value && styles.categoryTextSelected]}>{value}</Text></TouchableOpacity>)}
        </ScrollView>
      </View>

      {error ? (
        <View style={styles.centerContainer}>
          <Ionicons name="cloud-offline-outline" size={60} color={colors.border} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : meals.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="search-outline" size={60} color={colors.border} />
          <Text style={styles.emptyText}>No meals found</Text>
          <Text style={styles.emptySubtext}>Try a different search term</Text>
        </View>
      ) : (
        <FlatList
          data={visibleMeals}
          renderItem={renderMeal}
          keyExtractor={(item) => item.idMeal}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 20,
  },
  headerSection: {
    paddingTop: 40,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  favoritesButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  locationNote: { color: colors.textLight, fontSize: 11, lineHeight: 16, marginTop: 2 },
  searchContainer: {
    marginTop: 12,
    marginBottom: 4,
  },
  categoryList: { paddingVertical: 4, paddingBottom: 10 },
  categoryChip: { backgroundColor: colors.card, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8, marginRight: 8 },
  categoryChipSelected: { backgroundColor: colors.primary },
  categoryText: { color: colors.textLight, fontWeight: '600', fontSize: 12 },
  categoryTextSelected: { color: colors.textWhite },
  listContent: {
    paddingBottom: 20,
  },
  loadingText: {
    marginTop: 12,
    color: colors.textLight,
    fontSize: 14,
  },
  errorText: {
    marginTop: 12,
    color: colors.danger,
    fontSize: 15,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textLight,
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: colors.textLight,
    marginTop: 4,
  },
});

export default FoodScreen;
