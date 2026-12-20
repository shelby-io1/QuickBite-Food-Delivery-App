import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getCurrentUser, requireSupabase } from '../services/supabase';
import { useRoles } from '../context/RoleContext';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';
import { formatPrice } from '../data/menu';

const tabs = ['Applications', 'Restaurants', 'Orders'];

export default function AdminModeScreen({ navigation }) {
  const { isAdmin } = useRoles();
  const [tab, setTab] = useState('Applications');
  const [applications, setApplications] = useState([]);
  const [partners, setPartners] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!isAdmin) { setLoading(false); return; }
    setLoading(true); setMessage('');
    try {
      const client = requireSupabase();
      const results = await Promise.all([
        client.from('partner_applications').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
        client.from('restaurants').select('*').order('restaurant_name'),
        client.from('orders').select('*').order('created_at', { ascending: false }).limit(30),
      ]);
      for (const result of results) if (result.error) throw result.error;
      setApplications((results[0].data || []).map((x) => ({ ...x, ownerName: x.owner_name, ownerEmail: x.owner_email, restaurantName: x.restaurant_name })));
      setPartners((results[1].data || []).map((x) => ({ ...x, restaurantName: x.restaurant_name, ownerEmail: x.owner_id })));
      setOrders(results[2].data || []);
    } catch (error) { setMessage(error.message || 'Could not load admin data.'); }
    finally { setLoading(false); }
  }, [isAdmin]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const decide = async (application, approved) => {
    setWorkingId(application.id); setMessage('');
    try {
      const user = await getCurrentUser();
      if (!user) throw new Error('Please sign in again before reviewing applications.');
      const client = requireSupabase();
      const { error: appError } = await client.from('partner_applications').update({ status: approved ? 'approved' : 'rejected', reviewed_at: new Date().toISOString(), reviewed_by: user.uid }).eq('id', application.id);
      if (appError) throw appError;
      if (approved) {
        const { error } = await client.from('restaurants').upsert({ application_id: application.id, owner_id: application.owner_id, restaurant_name: application.restaurant_name, cuisine: application.cuisine, phone: application.phone, address: application.address, description: application.description || '', status: 'approved', is_open: true }, { onConflict: 'owner_id' });
        if (error) throw error;
      }
      await load();
    } catch (error) { setMessage(error.message || 'Could not update this application.'); }
    finally { setWorkingId(''); }
  };

  const togglePartner = async (partner) => {
    try {
      const next = partner.status === 'approved' ? 'suspended' : 'approved';
      const { error } = await requireSupabase().from('restaurants').update({ status: next, updated_at: new Date().toISOString() }).eq('id', partner.id);
      if (error) throw error;
      await load();
    } catch (error) { setMessage(error.message || 'Could not update this restaurant.'); }
  };

  if (!isAdmin) return <View style={styles.center}><Ionicons name="lock-closed" size={40} color={colors.danger} /><Text style={styles.deniedTitle}>Admin access required</Text><Text style={styles.note}>Only QuickBite administrators can open this workspace.</Text><CustomButton title="Back to customer mode" onPress={() => navigation.goBack()} style={styles.backButton} /></View>;

  return <View style={styles.container}>
    <View style={styles.header}><View><Text style={styles.kicker}>QUICKBITE CONTROL</Text><Text style={styles.title}>Admin console</Text></View><TouchableOpacity style={styles.switchButton} onPress={() => navigation.goBack()}><Ionicons name="person-outline" color={colors.primary} size={17} /><Text style={styles.switchText}>Customer</Text></TouchableOpacity></View>
    <View style={styles.tabs}>{tabs.map((item) => <TouchableOpacity key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.selectedTab]}><Text style={[styles.tabText, tab === item && styles.selectedTabText]}>{item}</Text></TouchableOpacity>)}</View>
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
    {loading ? <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View> : tab === 'Applications' ? <FlatList data={applications} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No pending partner applications.</Text>} renderItem={({ item }) => <View style={styles.card}><Text style={styles.cardTitle}>{item.restaurantName}</Text><Text style={styles.meta}>{item.cuisine} · {item.address}</Text><Text style={styles.meta}>Owner: {item.ownerName || item.ownerEmail} · {item.phone}</Text>{item.description ? <Text style={styles.description}>{item.description}</Text> : null}<View style={styles.actions}><CustomButton title={workingId === item.id ? 'Saving…' : 'Approve'} onPress={() => decide(item, true)} loading={workingId === item.id} style={styles.actionButton} /><CustomButton title="Reject" variant="outline" onPress={() => decide(item, false)} disabled={Boolean(workingId)} style={styles.actionButton} /></View></View>} /> : tab === 'Restaurants' ? <FlatList data={partners} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No partner restaurants yet.</Text>} renderItem={({ item }) => <View style={styles.card}><View style={styles.partnerHeading}><Text style={styles.cardTitle}>{item.restaurantName}</Text><Text style={[styles.badge, item.status !== 'approved' && styles.badgeOff]}>{item.status}</Text></View><Text style={styles.meta}>{item.cuisine} · {item.address}</Text><Text style={styles.meta}>Owner: {item.ownerEmail}</Text><TouchableOpacity onPress={() => togglePartner(item)} style={styles.manageButton}><Text style={styles.manageText}>{item.status === 'approved' ? 'Suspend restaurant' : 'Reapprove restaurant'}</Text></TouchableOpacity></View>} /> : <FlatList data={orders} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No orders yet.</Text>} renderItem={({ item }) => <View style={styles.card}><Text style={styles.cardTitle}>Order {item.id.slice(0, 8).toUpperCase()}</Text><Text style={styles.meta}>Status: {item.status} · Total: {formatPrice(item.totalMinor || 0, item.currency || 'PKR')}</Text><Text style={styles.meta}>Customer: {item.userId}{item.partnerId ? ` · Partner: ${item.partnerId}` : ''}</Text></View>} />}
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 18, paddingTop: 38 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16 }, kicker: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1.4 }, title: { color: colors.text, fontSize: 26, fontWeight: '900', marginTop: 4 }, switchButton: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 10, borderRadius: 10, backgroundColor: colors.card }, switchText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  tabs: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 12, padding: 4 }, tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 9 }, selectedTab: { backgroundColor: colors.primary }, tabText: { color: colors.textLight, fontSize: 12, fontWeight: '700' }, selectedTabText: { color: colors.background }, list: { paddingTop: 12, paddingBottom: 24 }, card: { backgroundColor: colors.card, borderRadius: 14, padding: 15, marginBottom: 11 }, cardTitle: { color: colors.text, fontSize: 16, fontWeight: '800', flex: 1 }, meta: { color: colors.textLight, fontSize: 12, lineHeight: 18, marginTop: 4 }, description: { color: colors.text, fontSize: 13, lineHeight: 19, marginTop: 10 }, actions: { flexDirection: 'row', gap: 9, marginTop: 14 }, actionButton: { flex: 1, paddingHorizontal: 8 }, partnerHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, badge: { color: colors.success, textTransform: 'uppercase', fontSize: 10, fontWeight: '900' }, badgeOff: { color: colors.danger }, manageButton: { alignSelf: 'flex-start', paddingTop: 12 }, manageText: { color: colors.danger, fontWeight: '700', fontSize: 12 }, empty: { color: colors.textLight, textAlign: 'center', padding: 30 }, message: { color: colors.danger, marginTop: 8, lineHeight: 18 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, deniedTitle: { color: colors.text, fontSize: 19, fontWeight: '800', marginTop: 12 }, note: { color: colors.textLight, textAlign: 'center', marginTop: 8 }, backButton: { marginTop: 18 },
});
