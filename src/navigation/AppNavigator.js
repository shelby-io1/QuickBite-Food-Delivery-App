import React, { useState, useEffect } from 'react';
import { ActivityIndicator, View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { onAuthStateChanged } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../services/firebase';
import colors from '../theme/colors';

import SplashScreen from '../screens/SplashScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import DashboardScreen from '../screens/DashboardScreen';
import FoodScreen from '../screens/FoodScreen';
import FoodDetailScreen from '../screens/FoodDetailScreen';
import RestaurantScreen from '../screens/RestaurantScreen';
import OrdersScreen from '../screens/OrdersScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import CartScreen from '../screens/CartScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import AddressesScreen from '../screens/AddressesScreen';
import OrderSetupScreen from '../screens/OrderSetupScreen';
import PaymentMethodsScreen from '../screens/PaymentMethodsScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const FoodStack = createStackNavigator();
const RootStack = createStackNavigator();
const AccountStack = createStackNavigator();

const screenOptions = {
  headerShown: false,
  cardStyle: { backgroundColor: colors.background },
};

const FoodNavigator = () => (
  <FoodStack.Navigator screenOptions={screenOptions}>
    <FoodStack.Screen name="FoodList" component={FoodScreen} />
    <FoodStack.Screen name="FoodDetail" component={FoodDetailScreen} />
  </FoodStack.Navigator>
);

const AccountNavigator = () => (
  <AccountStack.Navigator screenOptions={screenOptions}>
    <AccountStack.Screen name="AccountHome" component={DashboardScreen} />
    <AccountStack.Screen name="Profile" component={ProfileScreen} />
    <AccountStack.Screen name="Restaurant" component={RestaurantScreen} />
    <AccountStack.Screen name="Orders" component={OrdersScreen} />
    <AccountStack.Screen name="Favorites" component={FavoritesScreen} />
  </AccountStack.Navigator>
);

const TabNavigator = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarIcon: ({ focused, color, size }) => {
        let iconName;
        switch (route.name) {
          case 'Food':
            iconName = focused ? 'restaurant' : 'restaurant-outline';
            break;
          case 'Restaurants':
            iconName = focused ? 'storefront' : 'storefront-outline';
            break;
          case 'Search':
            iconName = focused ? 'search' : 'search-outline';
            break;
          case 'Carts':
            iconName = focused ? 'cart' : 'cart-outline';
            break;
          case 'Account':
            iconName = focused ? 'person' : 'person-outline';
            break;
          default:
            iconName = 'ellipse';
        }
        return <Ionicons name={iconName} size={size} color={color} />;
      },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.inactive,
      tabBarStyle: {
        backgroundColor: colors.card,
        borderTopWidth: 0,
        elevation: 10,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        height: 64,
        paddingBottom: 7,
        paddingTop: 5,
      },
      tabBarLabelStyle: {
        fontSize: 10,
        fontWeight: '600',
      },
    })}
  >
    <Tab.Screen name="Food" component={FoodNavigator} />
    <Tab.Screen name="Restaurants" component={RestaurantScreen} />
    <Tab.Screen name="Search" component={FoodNavigator} />
    <Tab.Screen name="Carts" component={CartScreen} />
    <Tab.Screen name="Account" component={AccountNavigator} />
  </Tab.Navigator>
);

const AuthNavigator = () => (
  <Stack.Navigator screenOptions={screenOptions}>
    <Stack.Screen name="Welcome" component={WelcomeScreen} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Signup" component={SignupScreen} />
  </Stack.Navigator>
);

const AppNavigator = () => {
  const [user, setUser] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    if (!auth) {
      setAuthError(true);
      setAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
      setAuthLoading(false);
    }, (error) => {
      setAuthError(true);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (authLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (authError || !auth) {
    return <View style={styles.loadingContainer}><Text style={styles.errorTitle}>Sign-in is unavailable</Text><Text style={styles.errorText}>Check the Firebase configuration and network connection, then restart the app.</Text></View>;
  }

  return (
    <NavigationContainer>
      {user ? (
        <RootStack.Navigator screenOptions={screenOptions}>
          <RootStack.Screen name="MainTabs" component={TabNavigator} />
          <RootStack.Screen name="Checkout" component={CheckoutScreen} />
          <RootStack.Screen name="OrderSetup" component={OrderSetupScreen} />
          <RootStack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
          <RootStack.Screen name="Addresses" component={AddressesScreen} />
        </RootStack.Navigator>
      ) : <AuthNavigator />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  errorTitle: { color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 8 },
  errorText: { color: colors.textLight, fontSize: 14, textAlign: 'center', paddingHorizontal: 28 },
});

export default AppNavigator;
