import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Modal, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { useFocusEffect } from '@react-navigation/native';
import { getCurrentUser, requireSupabase } from '../services/supabase';
import { useRoles } from '../context/RoleContext';
import { formatPrice } from '../data/menu';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';

const sections = ['Overview', 'Orders', 'Menu', 'Store'];
const nextStatus = (order) => ({ placed: 'accepted', accepted: 'preparing', preparing: 'ready', ready: order.fulfillmentType === 'pickup' ? 'picked_up' : 'out_for_delivery', out_for_delivery: 'delivered' })[order.status];

export default function PartnerModeScreen() {
  const { partnerStatus } = useRoles();
  const [section, setSection] = useState('Overview');
  const [partner, setPartner] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [message, setMessage] = useState('');
  const [publishedName, setPublishedName] = useState('');
  const [publishedVisible, setPublishedVisible] = useState(false);
  const [imageAsset, setImageAsset] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', image: '' });
  const load = useCallback(async () => {
    const user = await getCurrentUser();
    const uid = user?.uid;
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
  }, [partnerStatus]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const addMenuItem = async () => {
    const price = Number(form.price);
    if (!form.name.trim() || !Number.isFinite(price) || price <= 0) { setMessage('Enter a food name and a valid price.'); return; }
    if (!partner?.id) { setMessage('Restaurant details are still loading. Please try again.'); return; }
    setWorkingId('menu'); setMessage('');
    try {
      const client = requireSupabase();
      let imageUrl = '';
      if (imageAsset) {
        const user = await getCurrentUser();
        if (!user) throw new Error('Sign in again before publishing a menu item.');
        if (imageAsset.base64.length * 0.75 > 5 * 1024 * 1024) throw new Error('Choose a smaller image. Menu photos must be under 5 MB.');
        const extension = imageAsset.mimeType === 'image/png' ? 'png' : imageAsset.mimeType === 'image/webp' ? 'webp' : 'jpg';
        const path = `${user.uid}/${partner.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
        const { data: uploaded, error: uploadError } = await client.storage.from('menu-images').upload(path, decode(imageAsset.base64), { contentType: imageAsset.mimeType || 'image/jpeg', upsert: false });
        if (uploadError) throw uploadError;
        imageUrl = client.storage.from('menu-images').getPublicUrl(uploaded.path).data.publicUrl;
      }
      const { error } = await client.from('menu_items').insert({ restaurant_id: partner.id, name: form.name.trim(), description: form.description.trim(), image: imageUrl, price_minor: Math.round(price * 100), is_available: true });
      if (error) throw error;
      setPublishedName(form.name.trim());
      setPublishedVisible(true);
      setForm({ name: '', description: '', price: '', image: '' });
      setImageAsset(null);
      await load();
    } catch (error) { setMessage(error.message || 'Could not publish this menu item.'); }
    finally { setWorkingId(''); }
  };

  const browseImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo access needed', 'Allow photo library access to choose a menu image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.55, base64: true });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (!asset.base64) throw new Error('Could not read this image. Please choose another photo.');
      const imageType = asset.mimeType || 'image/jpeg';
      setForm((current) => ({ ...current, image: asset.uri }));
      setImageAsset({ base64: asset.base64, mimeType: imageType });
      setMessage('');
    } catch (error) { setMessage(error.message || 'Could not open the photo library.'); }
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

  if (partnerStatus !== 'approved') return <View style={styles.center}><Ionicons name="time-outline" color={colors.primary} size={42} /><Text style={styles.title}>Application under review</Text><Text style={styles.sub}>QuickBite is reviewing your partner application. Partner tools will be available here after approval.</Text></View>;
  const activeOrders = orders.filter((order) => !['delivered', 'picked_up', 'cancelled'].includes(order.status));

  return <View style={styles.container}>
    <View style={styles.header}><View><Text style={styles.kicker}>PARTNER WORKSPACE</Text><Text style={styles.title}>{partner?.restaurantName || 'Your restaurant'}</Text></View></View>
    <View style={styles.sections}>{sections.map((item) => <TouchableOpacity key={item} onPress={() => setSection(item)} style={[styles.sectionTab, section === item && styles.selectedTab]}><Text style={[styles.sectionText, section === item && styles.selectedSectionText]}>{item}</Text></TouchableOpacity>)}</View>
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
    {loading ? <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View> : section === 'Overview' ? <ScrollView contentContainerStyle={styles.content}><View style={styles.statRow}><View style={styles.statCard}><Text style={styles.statValue}>{activeOrders.length}</Text><Text style={styles.statLabel}>Active orders</Text></View><View style={styles.statCard}><Text style={styles.statValue}>{menu.filter((item) => item.isAvailable).length}</Text><Text style={styles.statLabel}>Available items</Text></View></View><View style={styles.storeCard}><View style={styles.storeCopy}><Text style={styles.cardTitle}>Store status</Text><Text style={styles.meta}>{partner?.isOpen ? 'Your menu is visible to customers.' : 'Customers cannot order while your store is closed.'}</Text></View><Switch value={Boolean(partner?.isOpen)} onValueChange={toggleStore} trackColor={{ true: colors.primary }} /></View><Text style={styles.heading}>Recent orders</Text>{orders.slice(0, 4).map((order) => <OrderCard key={order.id} order={order} onAdvance={() => advanceOrder(order)} working={workingId === order.id} />)}</ScrollView> : section === 'Orders' ? <FlatList data={orders} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>Orders from customers will appear here.</Text>} renderItem={({ item }) => <OrderCard order={item} onAdvance={() => advanceOrder(item)} working={workingId === item.id} />} /> : section === 'Menu' ? <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"><View style={styles.formCard}><Text style={styles.heading}>Add a food item</Text>{[['name', 'Food name', 'e.g. Chicken karahi'], ['description', 'Description', 'Ingredients or serving details'], ['price', 'Price (PKR)', 'e.g. 1250']].map(([key, label, placeholder]) => <View key={key} style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={form[key]} onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))} placeholder={placeholder} placeholderTextColor={colors.textLight} keyboardType={key === 'price' ? 'decimal-pad' : 'default'} style={styles.input} multiline={key === 'description'} /></View>)}<Text style={styles.label}>Menu photo</Text><View style={styles.imagePickerRow}>{form.image ? <Image source={{ uri: form.image }} style={styles.imagePreview} /> : <View style={styles.imagePlaceholder}><Ionicons name="image-outline" size={24} color={colors.primary} /></View>}<TouchableOpacity style={styles.browseButton} onPress={browseImage}><Ionicons name="images-outline" size={18} color={colors.primary} /><Text style={styles.browseText}>{form.image ? 'Change image' : 'Browse images'}</Text></TouchableOpacity></View><Text style={styles.imageHint}>Choose a photo from your device. It will be saved with this menu item.</Text><CustomButton title="Publish menu item" onPress={addMenuItem} loading={workingId === 'menu'} /></View><Text style={styles.heading}>Your menu</Text>{menu.map((item) => <View key={item.id} style={styles.menuItem}>{item.image ? <Image source={{ uri: item.image }} style={styles.imagePreview} /> : null}<View style={styles.menuInfo}><Text style={styles.cardTitle}>{item.name}</Text><Text style={styles.meta}>{formatPrice(item.priceMinor)} · {item.isAvailable ? 'Available' : 'Hidden'}</Text>{item.description ? <Text style={styles.meta}>{item.description}</Text> : null}</View><TouchableOpacity onPress={() => setAvailable(item)}><Ionicons name={item.isAvailable ? 'eye-outline' : 'eye-off-outline'} size={21} color={colors.primary} /></TouchableOpacity><TouchableOpacity onPress={() => removeMenuItem(item)} disabled={workingId === item.id}><Ionicons name="trash-outline" size={20} color={colors.danger} /></TouchableOpacity></View>)}</ScrollView> : <ScrollView contentContainerStyle={styles.content}><Text style={styles.heading}>Restaurant details</Text><View style={styles.formCard}><Text style={styles.cardTitle}>{partner?.restaurantName}</Text><Text style={styles.meta}>{partner?.cuisine}</Text><Text style={styles.meta}>{partner?.address}</Text><Text style={styles.meta}>{partner?.phone}</Text><Text style={styles.meta}>{partner?.description}</Text></View><View style={styles.storeCard}><View style={styles.storeCopy}><Text style={styles.cardTitle}>Accepting orders</Text><Text style={styles.meta}>Turn off to hide your menu temporarily.</Text></View><Switch value={Boolean(partner?.isOpen)} onValueChange={toggleStore} trackColor={{ true: colors.primary }} /></View></ScrollView>}
    <Modal visible={publishedVisible} transparent animationType="fade" onRequestClose={() => setPublishedVisible(false)}>
      <View style={styles.modalShade}><View style={styles.publishModal}>
        <View style={styles.publishIcon}><Ionicons name="checkmark" size={26} color={colors.background} /></View>
        <Text style={styles.publishTitle}>Menu item published</Text>
        <Text style={styles.publishCopy}>{publishedName} is now available in your restaurant menu.</Text>
        <TouchableOpacity style={styles.publishDone} onPress={() => setPublishedVisible(false)}><Text style={styles.publishDoneText}>Done</Text></TouchableOpacity>
      </View></View>
    </Modal>
  </View>;
}

function OrderCard({ order, onAdvance, working }) {
  const next = nextStatus(order);
  return <View style={styles.orderCard}><View style={styles.orderTop}><Text style={styles.cardTitle}>Order {order.id.slice(0, 8).toUpperCase()}</Text><Text style={styles.orderStatus}>{order.status}</Text></View><Text style={styles.meta}>{(order.items || []).map((item) => `${item.quantity} × ${item.name}`).join(' · ')}</Text><Text style={styles.meta}>{order.fulfillmentType === 'pickup' ? 'Pickup' : 'Delivery'} · {formatPrice(order.totalMinor || 0, order.currency || 'PKR')}</Text>{order.status === 'placed' ? <View style={styles.orderActions}><CustomButton title="Accept order" onPress={onAdvance} loading={working} style={styles.smallButton} /><Text style={styles.meta}>Declines can be handled by contacting the customer.</Text></View> : next ? <CustomButton title={`Mark ${next.replaceAll('_', ' ')}`} onPress={onAdvance} loading={working} style={styles.smallButton} /> : null}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 18, paddingTop: 38 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 15 }, kicker: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1.3 }, title: { color: colors.text, fontSize: 24, fontWeight: '900', marginTop: 4 }, switchButton: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 9, borderRadius: 10, backgroundColor: colors.card }, switchText: { color: colors.primary, fontSize: 12, fontWeight: '700' }, sections: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 12, padding: 4 }, sectionTab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 }, selectedTab: { backgroundColor: colors.primary }, sectionText: { color: colors.textLight, fontSize: 11, fontWeight: '700' }, selectedSectionText: { color: colors.background }, content: { paddingTop: 14, paddingBottom: 28 }, list: { paddingTop: 12, paddingBottom: 24 }, message: { color: colors.danger, marginTop: 9, fontSize: 12, lineHeight: 17 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, sub: { color: colors.textLight, textAlign: 'center', lineHeight: 20, marginTop: 8 }, backButton: { marginTop: 18 },
  statRow: { flexDirection: 'row', gap: 10 }, statCard: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 16 }, statValue: { color: colors.primary, fontWeight: '900', fontSize: 25 }, statLabel: { color: colors.textLight, fontSize: 12, marginTop: 4 }, storeCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: 15, borderRadius: 14, marginTop: 12 }, storeCopy: { flex: 1 }, heading: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 19, marginBottom: 9 }, cardTitle: { color: colors.text, fontSize: 15, fontWeight: '800' }, meta: { color: colors.textLight, fontSize: 12, lineHeight: 18, marginTop: 4 }, orderCard: { backgroundColor: colors.card, borderRadius: 14, padding: 15, marginBottom: 10 }, orderTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, orderStatus: { color: colors.primary, fontWeight: '700', fontSize: 11, textTransform: 'capitalize' }, orderActions: { marginTop: 10 }, smallButton: { marginTop: 10, minHeight: 42, paddingVertical: 9, paddingHorizontal: 14 }, empty: { color: colors.textLight, textAlign: 'center', padding: 30 }, formCard: { backgroundColor: colors.card, padding: 15, borderRadius: 14 }, field: { marginTop: 10 }, label: { color: colors.text, fontWeight: '700', fontSize: 12, marginBottom: 5 }, input: { color: colors.text, backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 10, minHeight: 42 }, menuItem: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: 12, padding: 13, marginBottom: 9 }, menuInfo: { flex: 1 }, imagePickerRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 7 }, imagePreview: { width: 64, height: 52, borderRadius: 9, backgroundColor: colors.inputBg }, imagePlaceholder: { width: 64, height: 52, borderRadius: 9, backgroundColor: colors.inputBg, alignItems: 'center', justifyContent: 'center' }, browseButton: { minHeight: 42, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 7 }, browseText: { color: colors.primary, fontWeight: '800', fontSize: 12 }, imageHint: { color: colors.textLight, fontSize: 11, marginTop: 7, marginBottom: 10 }, modalShade: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(0,0,0,0.72)' }, publishModal: { alignItems: 'center', backgroundColor: colors.card, borderRadius: 18, padding: 22 }, publishIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, publishTitle: { color: colors.text, fontSize: 19, fontWeight: '900', marginTop: 13 }, publishCopy: { color: colors.textLight, textAlign: 'center', lineHeight: 19, marginTop: 7 }, publishDone: { alignSelf: 'stretch', minHeight: 46, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 18 }, publishDoneText: { color: colors.background, fontWeight: '800' },
});
