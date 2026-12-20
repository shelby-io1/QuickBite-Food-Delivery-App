import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const policies = [
  ['Using QuickBite', 'Use your own account details and keep your sign-in information private. QuickBite connects customers with restaurants that publish menus in the app.'],
  ['Menus and orders', 'Restaurant menus, availability, and prices are provided by each partner and may change. The restaurant confirms order acceptance and any final delivery charges.'],
  ['Payments', 'Online payments are not currently connected. Do not send payment details through profile fields or order notes.'],
  ['Account information', 'Your account and delivery details are used to provide account, ordering, and partner application features. Keep your profile and addresses current.'],
];

export default function TermsPoliciesScreen() {
  return <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <CustomHeader title="Terms & policies" icon="document-text-outline" />
    <Text style={styles.updated}>QuickBite app summary</Text>
    {policies.map(([title, copy]) => <View key={title} style={styles.card}><Text style={styles.title}>{title}</Text><Text style={styles.copy}>{copy}</Text></View>)}
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40, paddingBottom: 30 },
  updated: { color: colors.textLight, fontSize: 12, marginTop: 7, marginBottom: 15 }, card: { backgroundColor: colors.card, borderRadius: 14, padding: 15, marginBottom: 10 },
  title: { color: colors.text, fontSize: 14, fontWeight: '800' }, copy: { color: colors.textLight, fontSize: 13, lineHeight: 20, marginTop: 7 },
});
