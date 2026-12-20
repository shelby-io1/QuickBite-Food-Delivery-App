import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const answers = [
  ['How do I place an order?', 'Open a restaurant menu, add available items to your cart, then choose delivery or pick-up details and confirm your order.'],
  ['Where can I see my orders?', 'Open Account and tap Orders to see your recent order history and status.'],
  ['How do I become a partner?', 'Open Account, choose Become a partner, and submit your restaurant details. Partner tools appear after approval.'],
  ['Can I pay online?', 'Online payment is not connected yet. Choose pay on delivery when that option is available.'],
];

export default function HelpCenterScreen() {
  return <ScrollView style={styles.container} contentContainerStyle={styles.content}>
    <CustomHeader title="Help center" icon="help-circle-outline" />
    <Text style={styles.intro}>Quick answers for using QuickBite.</Text>
    {answers.map(([question, answer]) => <View key={question} style={styles.card}>
      <View style={styles.question}><Ionicons name="help-circle-outline" size={19} color={colors.primary} /><Text style={styles.questionText}>{question}</Text></View>
      <Text style={styles.answer}>{answer}</Text>
    </View>)}
  </ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingTop: 40, paddingBottom: 30 },
  intro: { color: colors.textLight, marginTop: 6, marginBottom: 15 }, card: { backgroundColor: colors.card, borderRadius: 14, padding: 15, marginBottom: 10 },
  question: { flexDirection: 'row', alignItems: 'center', gap: 8 }, questionText: { color: colors.text, fontSize: 14, fontWeight: '800', flex: 1 }, answer: { color: colors.textLight, fontSize: 13, lineHeight: 19, marginTop: 9 },
});
