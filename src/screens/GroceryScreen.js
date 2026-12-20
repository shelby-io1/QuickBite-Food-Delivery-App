import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const GroceryScreen = () => (
  <View style={styles.container}>
    <CustomHeader title="Grocery" icon="basket" />
    <View style={styles.content}>
      <View style={styles.iconCircle}>
        <Ionicons name="basket-outline" size={38} color={colors.primary} />
      </View>
      <Text style={styles.title}>Grocery is coming soon</Text>
      <Text style={styles.message}>We’re preparing a local grocery selection for Islamabad and Rawalpindi. Food discovery and your cart are ready to explore in the meantime.</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 40 },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingBottom: 40 },
  iconCircle: { width: 82, height: 82, borderRadius: 41, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  message: { color: colors.textLight, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
});

export default GroceryScreen;
