import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from './firebase';

const favoritesKey = () => auth?.currentUser?.uid
  ? `@quickbite_favorites_${auth.currentUser.uid}`
  : null;

export const getFavorites = async () => {
  try {
    const key = favoritesKey();
    if (!key) return [];
    const data = await AsyncStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error getting favorites:', error);
    return [];
  }
};

export const addFavorite = async (item) => {
  try {
    const key = favoritesKey();
    if (!key) return false;
    const favorites = await getFavorites();
    const exists = favorites.some((fav) => fav.id === item.id);
    if (exists) return false;
    const updated = [...favorites, { ...item, addedAt: new Date().toISOString() }];
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return true;
  } catch (error) {
    console.error('Error adding favorite:', error);
    return false;
  }
};

export const removeFavorite = async (itemId) => {
  try {
    const key = favoritesKey();
    if (!key) return false;
    const favorites = await getFavorites();
    const updated = favorites.filter((fav) => fav.id !== itemId);
    await AsyncStorage.setItem(key, JSON.stringify(updated));
    return true;
  } catch (error) {
    console.error('Error removing favorite:', error);
    return false;
  }
};

export const isFavorite = async (itemId) => {
  try {
    const favorites = await getFavorites();
    return favorites.some((fav) => fav.id === itemId);
  } catch (error) {
    console.error('Error checking favorite:', error);
    return false;
  }
};

export const clearFavorites = async () => {
  try {
    const key = favoritesKey();
    if (!key) return false;
    await AsyncStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Error clearing favorites:', error);
    return false;
  }
};
