import React, { useState, useEffect } from 'react';
import { ActivityIndicator, View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import colors from '../theme/colors';
import { RoleProvider } from '../context/RoleContext';
import { supabase } from '../services/supabase';

import SplashScreen from '../screens/SplashScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import DashboardScreen from '../screens/DashboardScreen';
import HomeScreen from '../screens/HomeScreen';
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
import PartnerApplicationScreen from '../screens/PartnerApplicationScreen';
import PartnerModeScreen from '../screens/PartnerModeScreen';
import AdminModeScreen from '../screens/AdminModeScreen';
import AdminAccountScreen from '../screens/AdminAccountScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import TermsPoliciesScreen from '../screens/TermsPoliciesScreen';
import { useRoles } from '../context/RoleContext';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const FoodStack = createStackNavigator();
const RootStack = createStackNavigator();
const AccountStack = createStackNavigator();
const CartStack = createStackNavigator();
const ModeStack = createStackNavigator();

const screenOptions = {
  headerShown: false,
  cardStyle: { backgroundColor: colors.background },
  cardStyleInterpolator: ({ current }) => ({ cardStyle: { backgroundColor: colors.background, opacity: current.progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) } }),
  transitionSpec: { open: { animation: 'timing', config: { duration: 240 } }, close: { animation: 'timing', config: { duration: 200 } } },
  detachPreviousScreen: false,
};

const FoodNavigator = () => (
  <FoodStack.Navigator screenOptions={screenOptions}>
    <FoodStack.Screen name="FoodList" component={HomeScreen} />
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
    <AccountStack.Screen name="Addresses" component={AddressesScreen} />
    <AccountStack.Screen name="PartnerApplication" component={PartnerApplicationScreen} />
    <AccountStack.Screen name="HelpCenter" component={HelpCenterScreen} />
    <AccountStack.Screen name="TermsPolicies" component={TermsPoliciesScreen} />
  </AccountStack.Navigator>
);

const CartNavigator = () => (
  <CartStack.Navigator screenOptions={screenOptions}>
    <CartStack.Screen name="CartHome" component={CartScreen} />
    <CartStack.Screen name="OrderSetup" component={OrderSetupScreen} />
    <CartStack.Screen name="Addresses" component={AddressesScreen} />
    <CartStack.Screen name="Checkout" component={CheckoutScreen} />
    <CartStack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
  </CartStack.Navigator>
);

const TabNavigator = () => {
  const { isAdmin, activeMode, partnerStatus } = useRoles();
  const adminMode = isAdmin;
  const partnerMode = ['pending', 'approved'].includes(partnerStatus) && activeMode === 'partner';
  return (
  <Tab.Navigator
    backBehavior="history"
    screenOptions={({ route }) => ({
      headerShown: false,
      unmountOnBlur: false,
      tabBarIcon: ({ focused, color, size }) => {
        let iconName;
        switch (route.name) {
          case 'Food':
            iconName = focused ? 'restaurant' : 'restaurant-outline';
            break;
          case 'Explore':
            iconName = focused ? 'search' : 'search-outline';
            break;
          case 'Partner':
            iconName = focused ? 'storefront' : 'storefront-outline';
            break;
          case 'Carts':
            iconName = focused ? 'cart' : 'cart-outline';
            break;
          case 'Account':
            iconName = focused ? 'person' : 'person-outline';
            break;
          case 'Admin':
            iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
            break;
          case 'Applications':
            iconName = focused ? 'document-text' : 'document-text-outline';
            break;
          case 'Orders':
            iconName = focused ? 'receipt' : 'receipt-outline';
            break;
          case 'Users':
            iconName = focused ? 'people' : 'people-outline';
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
    {adminMode ? <>
      <Tab.Screen name="Applications" component={AdminModeScreen} initialParams={{ section: 'Applications' }} />
      <Tab.Screen name="Restaurants" component={AdminModeScreen} initialParams={{ section: 'Restaurants' }} />
      <Tab.Screen name="Orders" component={AdminModeScreen} initialParams={{ section: 'Orders' }} />
      <Tab.Screen name="Users" component={AdminModeScreen} initialParams={{ section: 'Users', offset: 0 }} />
      <Tab.Screen name="Account" component={AdminAccountScreen} />
    </> : <>
      <Tab.Screen name="Food" component={FoodNavigator} />
      <Tab.Screen name="Explore" component={RestaurantScreen} options={{ title: 'Explore' }} />
      <Tab.Screen name="Carts" component={CartNavigator} />
      {partnerMode ? <Tab.Screen name="Partner" component={PartnerModeScreen} /> : null}
      <Tab.Screen name="Account" component={AccountNavigator} />
    </>}
  </Tab.Navigator>
  );
};

const AuthNavigator = () => (
  <Stack.Navigator screenOptions={screenOptions}>
    <Stack.Screen name="Welcome" component={WelcomeScreen} />
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Signup" component={SignupScreen} />
  </Stack.Navigator>
);

const ModeNavigator = () => (
  <ModeStack.Navigator screenOptions={screenOptions}>
    <ModeStack.Screen name="PartnerMode" component={PartnerModeScreen} />
    <ModeStack.Screen name="AdminMode" component={AdminModeScreen} />
  </ModeStack.Navigator>
);

const AppNavigator = () => {
  const [user, setUser] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState(null);
  const [roleUserId, setRoleUserId] = useState(null);

  useEffect(() => {
    if (!supabase) {
      setAuthError(true);
      setAuthLoading(false);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(true);
      setUser(data.session?.user || null);
      setAuthLoading(false);
    }).catch(() => { if (active) { setAuthError(true); setAuthLoading(false); } });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user || null));
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let active = true;
    setIsAdmin(false);
    setPartnerStatus(null);
    if (!user?.email_confirmed_at || !supabase) { setRoleUserId(null); return () => { active = false; }; }
    setRoleUserId(null);
    Promise.all([
      supabase.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle(),
      supabase.from('partner_applications').select('status').eq('owner_id', user.id).maybeSingle(),
    ]).then(([adminResult, partnerResult]) => {
      if (!active) return;
      setIsAdmin(!adminResult.error && Boolean(adminResult.data));
      setPartnerStatus(!partnerResult.error ? partnerResult.data?.status || null : null);
      setRoleUserId(user.id);
    }).catch(() => { if (active) { setIsAdmin(false); setPartnerStatus(null); setRoleUserId(user.id); } });
    return () => { active = false; };
  }, [user?.id, user?.email_confirmed_at]);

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

  if (authError || !supabase) {
    return <View style={styles.loadingContainer}><Text style={styles.errorTitle}>Sign-in is unavailable</Text><Text style={styles.errorText}>Check the Supabase project URL, public key, and network connection, then restart the app.</Text></View>;
  }

  if (user?.email_confirmed_at && roleUserId !== user.id) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  return (
    <RoleProvider value={{ isAdmin, partnerStatus, setPartnerStatus, user }}>
    <NavigationContainer>
      {user ? (
        user.email_confirmed_at ? <RootStack.Navigator screenOptions={screenOptions}>
          <RootStack.Screen name="MainTabs" component={TabNavigator} />
          <RootStack.Screen name="ModeWorkspace" component={ModeNavigator} />
        </RootStack.Navigator> : <AuthNavigator />
      ) : <AuthNavigator />}
    </NavigationContainer>
    </RoleProvider>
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
