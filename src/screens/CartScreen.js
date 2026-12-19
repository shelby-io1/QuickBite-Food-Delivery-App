import React from 'react';
import { View, Text, FlatList, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/menu';
import CustomButton from '../components/CustomButton';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const CartScreen = ({ navigation }) => {
  const { items, setQuantity, ready } = useCart();
  const subtotal = items.reduce((sum, item) => sum + item.unitPriceMinor * item.quantity, 0);
  const renderItem = ({ item }) => (
    <View style={styles.card}>
      {item.image ? <Image source={{ uri: item.image }} style={styles.image} /> : <View style={styles.imageFallback}><Ionicons name="restaurant" size={28} color={colors.primary} /></View>}
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.price}>{formatPrice(item.unitPriceMinor)} each</Text>
        <View style={styles.controls}>
          <TouchableOpacity onPress={() => setQuantity(item.mealId, item.quantity - 1)} accessibilityLabel={`Remove one ${item.name}`}><Ionicons name="remove-circle-outline" size={26} color={colors.primary} /></TouchableOpacity>
          <Text style={styles.quantity}>{item.quantity}</Text>
          <TouchableOpacity onPress={() => item.quantity < 20 && setQuantity(item.mealId, item.quantity + 1)} accessibilityLabel={`Add one ${item.name}`}><Ionicons name="add-circle-outline" size={26} color={colors.primary} /></TouchableOpacity>
          <Text style={styles.lineTotal}>{formatPrice(item.unitPriceMinor * item.quantity)}</Text>
        </View>
      </View>
      <TouchableOpacity onPress={() => setQuantity(item.mealId, 0)} accessibilityLabel={`Remove ${item.name} from cart`}><Ionicons name="trash-outline" size={20} color={colors.danger} /></TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <CustomHeader title="Your Cart" icon="cart" />
      {!ready ? <Text style={styles.note}>Loading cart…</Text> : items.length === 0 ? (
        <View style={styles.empty}><Ionicons name="cart-outline" size={62} color={colors.border} /><Text style={styles.emptyTitle}>Your cart is empty</Text><Text style={styles.note}>Add an available meal from Browse Food to get started.</Text></View>
      ) : <>
        <FlatList data={items} renderItem={renderItem} keyExtractor={(item) => item.mealId} contentContainerStyle={styles.list} />
        <View style={styles.summary}><Text style={styles.note}>Menu subtotal</Text><Text style={styles.subtotal}>{formatPrice(subtotal)}</Text><Text style={styles.disclaimer}>The server calculates the final total. Delivery fees are not configured in this demo.</Text><CustomButton title="Continue to Checkout" onPress={() => navigation.navigate('Checkout')} /></View>
      </>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 40 },
  list: { paddingBottom: 16 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 12, marginTop: 12, flexDirection: 'row', alignItems: 'center' },
  image: { width: 72, height: 72, borderRadius: 10, marginRight: 12 },
  imageFallback: { width: 72, height: 72, borderRadius: 10, marginRight: 12, backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 }, name: { color: colors.text, fontWeight: '700', fontSize: 15 }, price: { color: colors.textLight, marginTop: 3, fontSize: 12 },
  controls: { flexDirection: 'row', alignItems: 'center', marginTop: 8 }, quantity: { color: colors.text, fontWeight: '700', marginHorizontal: 10 }, lineTotal: { color: colors.primary, fontWeight: '700', marginLeft: 'auto' },
  summary: { backgroundColor: colors.card, borderRadius: 14, padding: 16, marginBottom: 16 }, note: { color: colors.textLight, fontSize: 13, textAlign: 'center', marginTop: 8 }, subtotal: { color: colors.primary, fontWeight: '800', fontSize: 22, textAlign: 'right', marginVertical: 8 }, disclaimer: { color: colors.textLight, fontSize: 11, marginBottom: 14 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' }, emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 12 },
});

export default CartScreen;
