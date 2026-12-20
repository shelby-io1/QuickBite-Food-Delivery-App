import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { auth } from '../services/firebase';
import { requireSupabase } from '../services/supabase';
import { useRoles } from '../context/RoleContext';
import { formatPrice } from '../data/menu';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

const sections = ['Overview', 'Orders', 'Menu', 'Store'];
const nextStatus = (order) => ({ placed: 'accepted', accepted: 'preparing', preparing: 'ready', ready: order.fulfillmentType === 'pickup' ? 'picked_up' : 'out_for_delivery', out_for_delivery: 'delivered' })[order.status];

export default function PartnerModeScreen({ navigation }) {
  const { partnerStatus } = useRoles();
  const [section, setSection] = useState('Overview');
  const [partner, setPartner] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ name: '', description: '', price: '', image: '' });
  const uid = auth?.currentUser?.uid;

  const load = useCallback(async () => {
    if (!uid || partnerStatus !== 'approved') { setLoading(false); return; }
    setLoading(true); setMessage('');
    try {
      const client = requireSupabase();
      const { data: restaurant, error: restaurantError } = await client.from('restaurants').select('*').eq('owner_id', uid).maybeSingle();
      if (restaurantError) throw restaurantError;
      if (!restaurant) { setPartner(null); setOrders([]); setMenu([]); return; }
      const [orderResult, menuResult] = await Promise.all([
        client.from('orders').select('*, order_items(*)').eq('restaurant_id', restaurant.id).order('created_at', { ascending: false }),
        client.from('menu_items').select('*').eq('restaurant_id', restaurant.id).order('created_at', { ascending: false }),
      ]);
      if (orderResult.error) throw orderResult.error;
      if (menuResult.error) throw menuResult.error;
      setPartner({ ...restaurant, restaurantName: restaurant.restaurant_name, isOpen: restaurant.is_open });
      setOrders((orderResult.data || []).map((o) => ({ ...o, totalMinor: o.total_minor, currency: o.currency, fulfillmentType: o.fulfillment_type, items: o.order_items || [] })));
      setMenu((menuResult.data || []).map((m) => ({ ...m, priceMinor: m.price_minor, isAvailable: m.is_available })));
    } catch (error) { setMessage(error.message || 'Could not load partner data.'); }
    finally { setLoading(false); }
  }, [uid, partnerStatus]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const addMenuItem = async () => {
    const price = Number(form.price);
    if (!form.name.trim() || !Number.isFinite(price) || price <= 0) { setMessage('Enter a food name and a valid price.'); return; }
    setWorkingId('menu'); setMessage('');
    try {
      const { error } = await requireSupabase().from('menu_items').insert({ restaurant_id: partner.id, name: form.name.trim(), description: form.description.trim(), image: form.image.trim(), price_minor: Math.round(price * 100), is_available: true });
      if (error) throw error;
      setForm({ name: '', description: '', price: '', image: '' }); await load();
    } catch (error) { setMessage(error.message || 'Could not publish this menu item.'); }
    finally { setWorkingId(''); }
  };

  const setAvailable = async (item) => {
    try { const { error } = await requireSupabase().from('menu_items').update({ is_available: !item.isAvailable, updated_at: new Date().toISOString() }).eq('id', item.id); if (error) throw error; await load(); }
    catch (error) { setMessage(error.message || 'Could not update this item.'); }
  };

  const removeMenuItem = async (item) => {
    setWorkingId(item.id); setMessage('');
    try { const { error } = await requireSupabase().from('menu_items').delete().eq('id', item.id); if (error) throw error; await load(); }
    catch (error) { setMessage(error.message || 'Could not remove this item.'); }
    finally { setWorkingId(''); }
  };

  const advanceOrder = async (order) => {
    const status = nextStatus(order);
    if (!status) return;
    setWorkingId(order.id); setMessage('');
    try { const { error } = await requireSupabase().rpc('update_partner_order_status', { p_order_id: order.id, p_status: status }); if (error) throw error; await load(); }
    catch (error) { setMessage(error.message || 'Could not update this order.'); }
    finally { setWorkingId(''); }
  };

  const toggleStore = async (isOpen) => {
    if (!partner) return;
    try { const { error } = await requireSupabase().from('restaurants').update({ is_open: isOpen, updated_at: new Date().toISOString() }).eq('id', partner.id); if (error) throw error; setPartner((current) => ({ ...current, isOpen })); }
    catch (error) { setMessage(error.message || 'Could not update store status.'); }
  };

  if (partnerStatus !== 'approved') return <View style={styles.center}><Ionicons name="time-outline" color={colors.primary} size={42} /><Text style={styles.title}>Partner approval required</Text><Text style={styles.sub}>Your restaurant must be approved before you can open Partner mode.</Text><CustomButton title="Back to customer mode" onPress={() => navigation.goBack()} style={styles.backButton} /></View>;
  const activeOrders = orders.filter((order) => !['delivered', 'picked_up', 'cancelled'].includes(order.status));

  return <View style={styles.container}>
    <View style={styles.header}><View><Text style={styles.kicker}>PARTNER WORKSPACE</Text><Text style={styles.title}>{partner?.restaurantName || 'Your restaurant'}</Text></View><TouchableOpacity onPress={() => navigation.goBack()} style={styles.switchButton}><Ionicons name="person-outline" color={colors.primary} size={16} /><Text style={styles.switchText}>Customer</Text></TouchableOpacity></View>
    <View style={styles.sections}>{sections.map((item) => <TouchableOpacity key={item} onPress={() => setSection(item)} style={[styles.sectionTab, section === item && styles.selectedTab]}><Text style={[styles.sectionText, section === item && styles.selectedSectionText]}>{item}</Text></TouchableOpacity>)}</View>
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
    {loading ? <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View> : section === 'Overview' ? <ScrollView contentContainerStyle={styles.content}><View style={styles.statRow}><View style={styles.statCard}><Text style={styles.statValue}>{activeOrders.length}</Text><Text style={styles.statLabel}>Active orders</Text></View><View style={styles.statCard}><Text style={styles.statValue}>{menu.filter((item) => item.isAvailable).length}</Text><Text style={styles.statLabel}>Available items</Text></View></View><View style={styles.storeCard}><View style={styles.storeCopy}><Text style={styles.cardTitle}>Store status</Text><Text style={styles.meta}>{partner?.isOpen ? 'Your menu is visible to customers.' : 'Customers cannot order while your store is closed.'}</Text></View><Switch value={Boolean(partner?.isOpen)} onValueChange={toggleStore} trackColor={{ true: colors.primary }} /></View><Text style={styles.heading}>Recent orders</Text>{orders.slice(0, 4).map((order) => <OrderCard key={order.id} order={order} onAdvance={() => advanceOrder(order)} working={workingId === order.id} />)}</ScrollView> : section === 'Orders' ? <FlatList data={orders} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>Orders from customers will appear here.</Text>} renderItem={({ item }) => <OrderCard order={item} onAdvance={() => advanceOrder(item)} working={workingId === item.id} />} /> : section === 'Menu' ? <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><View style={styles.formCard}><Text style={styles.heading}>Add a food item</Text>{[['name', 'Food name', 'e.g. Chicken karahi'], ['description', 'Description', 'Ingredients or serving details'], ['price', 'Price (PKR)', 'e.g. 1250'], ['image', 'Photo URL (optional)', 'https://…']].map(([key, label, placeholder]) => <View key={key} style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={form[key]} onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))} placeholder={placeholder} placeholderTextColor={colors.textLight} keyboardType={key === 'price' ? 'decimal-pad' : 'default'} style={styles.input} multiline={key === 'description'} /></View>)}<CustomButton title="Publish menu item" onPress={addMenuItem} loading={workingId === 'menu'} /></View><Text style={styles.heading}>Your menu</Text>{menu.map((item) => <View key={item.id} style={styles.menuItem}><View style={styles.menuInfo}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.meta}>{formatPrice(item.priceMinor)} · {item.isAvailable ? 'Available' : 'Hidden'}</Text>{item.description ? <Text style={styles.meta}>{item.description}</Text> : null}</View><TouchableOpacity onPress={() => setAvailable(item)}><Ionicons name={item.isAvailable ? 'eye-outline' : 'eye-off-outline'} size={21} color={colors.primary} /></TouchableOpacity><TouchableOpacity onPress={() => removeMenuItem(item)} disabled={workingId === item.id}><Ionicons name="trash-outline" size={20} color={colors.danger} /></TouchableOpacity></View>)}</ScrollView> : <ScrollView contentContainerStyle={styles.content}><Text style={styles.heading}>Restaurant details</Text><View style={styles.formCard}><Text style={styles.cardTitle}>{partner?.restaurantName}</Text><Text style={styles.meta}>{partner?.cuisine}</Text><Text style={styles.meta}>{partner?.address}</Text><Text style={styles.meta}>{partner?.phone}</Text><Text style={styles.meta}>{partner?.description}</Text></View><View style={styles.storeCard}><View style={styles.storeCopy}><Text style={styles.cardTitle}>Accepting orders</Text><Text style={styles.meta}>Turn off to hide your menu temporarily.</Text></View><Switch value={Boolean(partner?.isOpen)} onValueChange={toggleStore} trackColor={{ true: colors.primary }} /></View></ScrollView>}
  </View>;
}

function OrderCard({ order, onAdvance, working }) {
  const next = nextStatus(order);
  return <View style={styles.orderCard}><View style={styles.orderTop}><Text style={styles.cardTitle}>Order {order.id.slice(0, 8).toUpperCase()}</Text><Text style={styles.orderStatus}>{order.status}</Text></View><Text style={styles.meta}>{(order.items || []).map((item) => `${item.quantity} × ${item.name}`).join(' · ')}</Text><Text style={styles.meta}>{order.fulfillmentType === 'pickup' ? 'Pickup' : 'Delivery'} · {formatPrice(order.totalMinor || 0, order.currency || 'PKR')}</Text>{order.status === 'placed' ? <View style={styles.orderActions}><CustomButton title="Accept order" onPress={onAdvance} loading={working} style={styles.smallButton} /><Text style={styles.meta}>Declines can be handled by contacting the customer.</Text></View> : next ? <CustomButton title={`Mark ${next.replaceAll('_', ' ')}`} onPress={onAdvance} loading={working} style={styles.smallButton} /> : null}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 18, paddingTop: 38 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 15 }, kicker: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1.3 }, title: { color: colors.text, fontSize: 24, fontWeight: '900', marginTop: 4 }, switchButton: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 9, borderRadius: 10, backgroundColor: colors.card }, switchText: { color: colors.primary, fontSize: 12, fontWeight: '700' }, sections: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 12, padding: 4 }, sectionTab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 }, selectedTab: { backgroundColor: colors.primary }, sectionText: { color: colors.textLight, fontSize: 11, fontWeight: '700' }, selectedSectionText: { color: colors.background }, content: { paddingTop: 14, paddingBottom: 28 }, list: { paddingTop: 12, paddingBottom: 24 }, message: { color: colors.danger, marginTop: 9, fontSize: 12, lineHeight: 17 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, sub: { color: colors.textLight, textAlign: 'center', lineHeight: 20, marginTop: 8 }, backButton: { marginTop: 18 },
  statRow: { flexDirection: 'row', gap: 10 }, statCard: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 16 }, statValue: { color: colors.primary, fontWeight: '900', fontSize: 25 }, statLabel: { color: colors.textLight, fontSize: 12, marginTop: 4 }, storeCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: 15, borderRadius: 14, marginTop: 12 }, storeCopy: { flex: 1 }, heading: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 19, marginBottom: 9 }, cardTitle: { color: colors.text, fontSize: 15, fontWeight: '800' }, meta: { color: colors.textLight, fontSize: 12, lineHeight: 18, marginTop: 4 }, orderCard: { backgroundColor: colors.card, borderRadius: 14, padding: 15, marginBottom: 10 }, orderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, orderStatus: { color: colors.primary, fontWeight: '700', fontSize: 11, textTransform: 'capitalize' }, orderActions: { marginTop: 10 }, smallButton: { marginTop: 10, minHeight: 42, paddingVertical: 9, paddingHorizontal: 14 }, empty: { color: colors.textLight, textAlign: 'center', padding: 30 }, formCard: { backgroundColor: colors.card, padding: 15, borderRadius: 14 }, field: { marginTop: 10 }, label: { color: colors.text, fontWeight: '700', fontSize: 12, marginBottom: 5 }, input: { color: colors.text, backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 10, minHeight: 42 }, menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: 12, padding: 13, marginBottom: 9 }, menuInfo: { flex: 1 },
});
