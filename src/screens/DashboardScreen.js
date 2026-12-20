import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { signOut } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../services/firebase';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const perks = [
  { label: 'Become a pro', icon: 'diamond-outline' },
  { label: 'Panda rewards', icon: 'trophy-outline' },
  { label: 'Vouchers', icon: 'ticket-outline' },
  { label: 'Invite friends', icon: 'gift-outline' },
];
const general = [
  { label: 'Help center', icon: 'help-circle-outline' },
  { label: 'Become a partner', icon: 'storefront-outline' },
  { label: 'QuickBite for business', icon: 'business-outline' },
  { label: 'Terms & policies', icon: 'document-text-outline' },
];

export default function DashboardScreen({ navigation }) {
  const user = auth?.currentUser;
  const logout = () => Alert.alert('Log out', 'Are you sure you want to log out?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: () => signOut(auth).catch((error) => Alert.alert('Could not log out', error.message)) },
  ]);
  const row = (item, index, items) => <TouchableOpacity key={item.label} style={[styles.row, index < items.length - 1 && styles.divided]} onPress={() => Alert.alert(item.label, `${item.label} information will be available here soon.`)} activeOpacity={0.7}>
    <Ionicons name={item.icon} size={25} color={item.label === 'Become a pro' ? '#772E91' : colors.text} />
    <Text style={styles.rowLabel}>{item.label}</Text>
    <Ionicons name="chevron-forward" size={21} color={colors.textLight} />
  </TouchableOpacity>;

  return <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <CustomHeader title="My Account" icon="person" />
    <TouchableOpacity style={styles.profile} onPress={() => navigation.navigate('Profile')} activeOpacity={0.7}>
      <View style={styles.avatar}><Ionicons name="person" size={27} color={colors.textWhite} /></View>
      <View style={styles.profileCopy}><Text style={styles.name}>{user?.displayName || 'Your profile'}</Text><Text style={styles.email}>{user?.email || 'View and edit your profile'}</Text></View>
      <Ionicons name="create-outline" size={23} color={colors.primary} />
    </TouchableOpacity>
    <View style={styles.shortcuts}>
      <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('Orders')}><Ionicons name="receipt-outline" size={23} color={colors.primary} /><Text style={styles.shortcutText}>Orders</Text></TouchableOpacity>
      <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('Favorites')}><Ionicons name="heart-outline" size={23} color={colors.primary} /><Text style={styles.shortcutText}>Favourites</Text></TouchableOpacity>
    </View>
    <Text style={styles.sectionTitle}>Perks for you</Text>
    <View style={styles.group}>{perks.map((item, index) => row(item, index, perks))}</View>
    <Text style={[styles.sectionTitle, styles.generalTitle]}>General</Text>
    <View style={styles.group}>{general.map((item, index) => row(item, index, general))}</View>
    <TouchableOpacity style={styles.logout} onPress={logout}><Text style={styles.logoutText}>Log out</Text></TouchableOpacity>
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { paddingHorizontal: 20, paddingTop: 40, paddingBottom: 28 },
  profile: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 15, padding: 16, marginTop: 18 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  profileCopy: { flex: 1, marginLeft: 14 }, name: { color: colors.text, fontSize: 18, fontWeight: '800' }, email: { color: colors.textLight, fontSize: 13, marginTop: 3 },
  shortcuts: { flexDirection: 'row', gap: 12, marginTop: 16 }, shortcut: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingVertical: 16, backgroundColor: colors.card, borderRadius: 13 }, shortcutText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  sectionTitle: { color: colors.text, fontSize: 23, fontWeight: '800', marginTop: 27, marginBottom: 8 }, group: { backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 14 }, row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 14 }, divided: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, rowLabel: { flex: 1, color: colors.text, fontSize: 16 }, generalTitle: { marginTop: 25 },
  logout: { marginTop: 25, minHeight: 58, borderRadius: 30, backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center' }, logoutText: { color: colors.text, fontWeight: '800', fontSize: 17 },
});
