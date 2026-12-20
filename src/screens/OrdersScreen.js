import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Alert, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions } from '../services/firebase';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';
import { formatPrice } from '../data/menu';
import { Ionicons } from '@expo/vector-icons';

const statusLabels = {
  placed: 'Order received', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready for pickup',
  out_for_delivery: 'On the way', picked_up: 'Picked up', delivered: 'Delivered', cancelled: 'Cancelled',
};

const OrdersScreen = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const userId = auth?.currentUser?.uid;

  useEffect(() => {
    if (!userId || !db) { setLoading(false); return undefined; }
    const q = query(collection(db, 'orders'), where('userId', '==', userId));
    return onSnapshot(q, (snapshot) => {
      const rows = snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }));
      rows.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setOrders(rows); setLoading(false);
    }, (error) => {
      Alert.alert('Orders unavailable', error.message); setLoading(false);
    });
  }, [userId]);

  const cancel = (orderId) => Alert.alert('Cancel order?', 'You can cancel before preparation begins.', [
    { text: 'Keep order', style: 'cancel' },
    { text: 'Cancel order', style: 'destructive', onPress: async () => {
      try { await httpsCallable(functions, 'cancelOrder')({ orderId }); }
      catch (error) { Alert.alert('Could not cancel', error.message); }
    } },
  ]);

  const renderOrder = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}><Text style={styles.orderName}>Order {item.id.slice(0, 7).toUpperCase()}</Text><Text style={styles.date}>{item.createdAt?.toDate?.().toLocaleString() || 'Just placed'}</Text></View>
        <View style={styles.status}><Text style={styles.statusText}>{statusLabels[item.status] || item.status}</Text></View>
      </View>
      {(item.items || []).map((line) => <View key={line.mealId} style={styles.itemRow}><Text style={styles.itemText}>{line.quantity} × {line.name}{line.specialInstructions ? `\nNote: ${line.specialInstructions}` : ''}</Text><Text style={styles.itemPrice}>{formatPrice(line.lineTotalMinor || 0, item.currency || 'PKR')}</Text></View>)}
      <View style={styles.divider} />
      <View style={styles.totalRow}><Text style={styles.itemText}>Total</Text><Text style={styles.total}>{formatPrice(item.totalMinor || 0, item.currency || 'PKR')}</Text></View>
      <Text style={styles.address}>{item.fulfillmentType === 'pickup' ? `Pick-up from: ${item.pickupAddress}` : item.address ? `Delivery: ${item.address.line1}, ${item.address.city} · ${item.address.phone}` : ''}{item.requestedTime ? `\nTime: ${item.requestedTime}` : ''}{item.paymentMethod ? `\nPayment: ${item.paymentMethod === 'pay_at_pickup' ? 'Pay at pickup' : 'Pay on delivery'}` : ''}</Text>
      {(item.statusHistory || []).length > 1 ? <View style={styles.history}>{item.statusHistory.map((entry, index) => <Text key={`${entry.status}-${index}`} style={styles.historyItem}>• {statusLabels[entry.status] || entry.status}</Text>)}</View> : null}
      {['placed', 'accepted'].includes(item.status) ? <TouchableOpacity style={styles.cancel} onPress={() => cancel(item.id)}><Ionicons name="close-circle-outline" size={17} color={colors.danger} /><Text style={styles.cancelText}>Cancel order</Text></TouchableOpacity> : null}
    </View>
  );

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  return (
    <View style={styles.container}>
      <View style={styles.headerSection}><CustomHeader title="My Orders" icon="receipt" /></View>
      {orders.length === 0 ? <View style={styles.center}><Ionicons name="receipt-outline" size={60} color={colors.border} /><Text style={styles.emptyTitle}>No orders yet</Text><Text style={styles.emptyText}>Your orders will appear here after checkout.</Text></View> : <FlatList
        data={orders} renderItem={renderOrder} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}
      />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20 }, headerSection: { paddingTop: 40 }, list: { paddingBottom: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: 20 }, emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 12 }, emptyText: { color: colors.textLight, fontSize: 13, marginTop: 6, textAlign: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 15, padding: 15, marginTop: 12 }, headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, titleWrap: { flex: 1 }, orderName: { color: colors.text, fontSize: 16, fontWeight: '800' }, date: { color: colors.textLight, fontSize: 11, marginTop: 4 }, status: { backgroundColor: colors.inputBg, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6, marginLeft: 8 }, statusText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }, itemText: { color: colors.textLight, fontSize: 13, flex: 1 }, itemPrice: { color: colors.text, fontSize: 13, fontWeight: '600' }, divider: { height: 1, backgroundColor: colors.border, marginTop: 13 }, totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }, total: { color: colors.primary, fontSize: 16, fontWeight: '800' }, address: { color: colors.textLight, fontSize: 11, marginTop: 10 }, cancel: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 12 }, cancelText: { color: colors.danger, fontWeight: '700', marginLeft: 5, fontSize: 12 },
  history: { marginTop: 10 }, historyItem: { color: colors.textLight, fontSize: 11, marginTop: 3 },
});

export default OrdersScreen;
