import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getCurrentUser, requireSupabase } from '../services/supabase';
import { useRoles } from '../context/RoleContext';
import CustomButton from '../components/CustomButton';
import colors from '../theme/colors';
import { formatPrice } from '../data/menu';

export default function AdminModeScreen({ route, navigation }) {
  const { isAdmin, user: currentUser } = useRoles();
  const tab = route?.params?.section || 'Applications';
  const userOffset = Math.max(0, Number(route?.params?.offset) || 0);
  const [applications, setApplications] = useState([]);
  const [partners, setPartners] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersHasMore, setUsersHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [message, setMessage] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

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
      const rawOrders = results[2].data || [];
      if (tab === 'Orders' && rawOrders.length) {
        const userIds = [...new Set(rawOrders.map((order) => order.user_id).filter(Boolean))];
        const restaurantIds = [...new Set(rawOrders.map((order) => order.restaurant_id).filter(Boolean))];
        const orderIds = rawOrders.map((order) => order.id);
        const [profileResult, restaurantResult, itemResult] = await Promise.all([
          userIds.length ? client.from('profiles').select('user_id,display_name,email,mobile').in('user_id', userIds) : Promise.resolve({ data: [], error: null }),
          restaurantIds.length ? client.from('restaurants').select('id,restaurant_name,owner_id').in('id', restaurantIds) : Promise.resolve({ data: [], error: null }),
          client.from('order_items').select('*').in('order_id', orderIds),
        ]);
        for (const result of [profileResult, restaurantResult, itemResult]) if (result.error) throw result.error;
        const profiles = new Map((profileResult.data || []).map((row) => [row.user_id, row]));
        const restaurantsById = new Map((restaurantResult.data || []).map((row) => [row.id, row]));
        const itemsByOrder = new Map();
        for (const row of itemResult.data || []) itemsByOrder.set(row.order_id, [...(itemsByOrder.get(row.order_id) || []), row]);
        setOrders(rawOrders.map((order) => ({
          ...order,
          customer: profiles.get(order.user_id) || null,
          restaurant: restaurantsById.get(order.restaurant_id) || null,
          items: itemsByOrder.get(order.id) || [],
        })));
      } else setOrders(rawOrders);
      if (tab === 'Users') {
        const { data: userRows, error: usersError } = await client.rpc('admin_list_users', { p_offset: userOffset });
        if (usersError) throw usersError;
        const rows = userRows || [];
        const userIds = rows.map((row) => row.user_id);
        let adminIds = new Set();
        let partnerIds = new Set();
        if (userIds.length) {
          const [roleResult, applicationResult] = await Promise.all([
            client.from('user_roles').select('user_id').eq('role', 'admin').in('user_id', userIds),
            client.from('partner_applications').select('owner_id').in('owner_id', userIds).in('status', ['pending', 'approved']),
          ]);
          if (roleResult.error) throw roleResult.error;
          if (applicationResult.error) throw applicationResult.error;
          adminIds = new Set((roleResult.data || []).map((row) => row.user_id));
          partnerIds = new Set((applicationResult.data || []).map((row) => row.owner_id));
        }
        setUsers(rows.map((row) => ({
          ...row,
          app_role: adminIds.has(row.user_id) ? 'admin' : partnerIds.has(row.user_id) ? 'partner' : 'customer',
        })));
        setUsersHasMore(Boolean(userRows?.[0]?.has_more));
      }
    } catch (error) { setMessage(error.message || 'Could not load admin data.'); }
    finally { setLoading(false); }
  }, [isAdmin, tab, userOffset]);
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

  const requestAction = (type, target, action) => {
    setActionError('');
    setPendingAction({ type, target, action });
  };

  const confirmAction = async () => {
    if (!pendingAction) return;
    const { type, target, action } = pendingAction;
    setActionLoading(true);
    setActionError('');
    try {
      const client = requireSupabase();
      let result;
      if (type === 'user' && action === 'delete') result = await client.rpc('admin_delete_user', { p_user_id: target.user_id });
      else if (type === 'user') result = await client.rpc('admin_set_user_suspended', { p_user_id: target.user_id, p_suspended: action === 'suspend' });
      else if (action === 'delete') result = await client.rpc('admin_delete_restaurant', { p_restaurant_id: target.id });
      else result = await client.from('restaurants').update({ status: action === 'suspend' ? 'suspended' : 'approved', updated_at: new Date().toISOString() }).eq('id', target.id);
      if (result.error) throw result.error;
      setPendingAction(null);
      await load();
    } catch (error) { setActionError(error.message || 'Could not complete this action.'); }
    finally { setActionLoading(false); }
  };

  const changeUsersPage = (offset) => navigation.setParams({ offset: Math.max(0, offset) });
  const dateLabel = (value) => value ? new Date(value).toLocaleDateString() : 'Never';

  if (!isAdmin) return <View style={styles.center}><Ionicons name="lock-closed" size={40} color={colors.danger} /><Text style={styles.deniedTitle}>Admin access required</Text><Text style={styles.note}>Only QuickBite administrators can open this workspace.</Text></View>;

  return <View style={styles.container}>
    <View style={styles.header}><View><Text style={styles.kicker}>QUICKBITE CONTROL</Text><Text style={styles.title}>{tab}</Text></View><Ionicons name="shield-checkmark" color={colors.primary} size={26} /></View>
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
    {loading ? <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View> : tab === 'Applications' ? <FlatList data={applications} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No pending partner applications.</Text>} renderItem={({ item }) => <View style={styles.card}><Text style={styles.cardTitle}>{item.restaurantName}</Text><Text style={styles.meta}>{item.cuisine} · {item.address}</Text><Text style={styles.meta}>Owner: {item.ownerName || item.ownerEmail} · {item.phone}</Text>{item.description ? <Text style={styles.description}>{item.description}</Text> : null}<View style={styles.actions}><CustomButton title={workingId === item.id ? 'Saving…' : 'Approve'} onPress={() => decide(item, true)} loading={workingId === item.id} style={styles.actionButton} /><CustomButton title="Reject" variant="outline" onPress={() => decide(item, false)} disabled={Boolean(workingId)} style={styles.actionButton} /></View></View>} /> : tab === 'Restaurants' ? <FlatList data={partners} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No partner restaurants yet.</Text>} renderItem={({ item }) => <View style={styles.card}><View style={styles.partnerHeading}><Text style={styles.cardTitle}>{item.restaurantName}</Text><Text style={[styles.badge, item.status !== 'approved' && styles.badgeOff]}>{item.status}</Text></View><Text style={styles.meta}>{item.cuisine} · {item.address}</Text><Text style={styles.meta}>Owner: {item.ownerEmail}</Text><View style={styles.manageActions}><TouchableOpacity onPress={() => requestAction('restaurant', item, item.status === 'approved' ? 'suspend' : 'restore')} style={styles.manageButton}><Text style={styles.manageText}>{item.status === 'approved' ? 'Suspend' : 'Restore'}</Text></TouchableOpacity><TouchableOpacity onPress={() => requestAction('restaurant', item, 'delete')} style={styles.manageButton}><Text style={styles.deleteText}>Delete restaurant</Text></TouchableOpacity></View></View>} /> : tab === 'Orders' ? <FlatList data={orders} keyExtractor={(item) => item.id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No orders yet.</Text>} renderItem={({ item }) => <TouchableOpacity activeOpacity={0.75} onPress={() => setSelectedOrder(item)} style={styles.card}><Text style={styles.cardTitle}>Order {item.id.slice(0, 8).toUpperCase()}</Text><Text style={styles.meta}>Status: {item.status} · Total: {formatPrice(item.total_minor || 0, item.currency || 'PKR')}</Text><Text style={styles.meta}>Customer: {item.customer?.display_name || item.customer?.email || 'Customer details unavailable'}</Text><Text style={styles.meta}>Partner: {item.restaurant?.restaurant_name || 'Restaurant details unavailable'}</Text><Text style={styles.tapHint}>Tap to view order details</Text></TouchableOpacity>} /> : <FlatList data={users} keyExtractor={(item) => item.user_id} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No users found.</Text>} renderItem={({ item }) => <View style={styles.card}><View style={styles.userHeading}><Text style={styles.cardTitle}>{item.full_name || 'Unnamed user'}</Text><View style={[styles.roleBadge, item.app_role === 'admin' ? styles.adminBadge : item.app_role === 'partner' ? styles.partnerBadge : styles.customerBadge]}><Text style={styles.roleBadgeText}>{item.app_role}</Text></View></View><Text style={styles.meta}>{item.email || 'No email address'}</Text><Text style={styles.meta}>{item.email_confirmed_at ? 'Email verified' : 'Email not verified'} · Joined {dateLabel(item.created_at)} · Last sign-in {dateLabel(item.last_sign_in_at)}</Text>{item.is_suspended ? <Text style={[styles.badge, styles.badgeOff]}>Suspended</Text> : null}<Text style={styles.userId}>{item.user_id}</Text>{item.user_id !== currentUser?.id ? <View style={styles.manageActions}><TouchableOpacity onPress={() => requestAction('user', item, item.is_suspended ? 'restore' : 'suspend')} style={styles.manageButton}><Text style={styles.manageText}>{item.is_suspended ? 'Restore account' : 'Suspend account'}</Text></TouchableOpacity><TouchableOpacity onPress={() => requestAction('user', item, 'delete')} style={styles.manageButton}><Text style={styles.deleteText}>Delete account</Text></TouchableOpacity></View> : <Text style={styles.currentUser}>Current admin account</Text>}</View>} ListFooterComponent={<View style={styles.pagination}><TouchableOpacity disabled={userOffset === 0 || loading} onPress={() => changeUsersPage(userOffset - 50)} style={[styles.pageButton, (userOffset === 0 || loading) && styles.pageDisabled]}><Ionicons name="chevron-back" size={16} color={colors.text} /><Text style={styles.pageText}>Previous</Text></TouchableOpacity><Text style={styles.pageNumber}>Page {Math.floor(userOffset / 50) + 1}</Text><TouchableOpacity disabled={!usersHasMore || loading} onPress={() => changeUsersPage(userOffset + 50)} style={[styles.pageButton, (!usersHasMore || loading) && styles.pageDisabled]}><Text style={styles.pageText}>Next</Text><Ionicons name="chevron-forward" size={16} color={colors.text} /></TouchableOpacity></View>} />}
    <Modal visible={Boolean(selectedOrder)} transparent animationType="fade" onRequestClose={() => setSelectedOrder(null)}>
      <View style={styles.modalShade}><View style={styles.orderModal}>
        <View style={styles.orderModalHeader}><Text style={styles.confirmTitle}>Order {selectedOrder?.id?.slice(0, 8).toUpperCase()}</Text><TouchableOpacity onPress={() => setSelectedOrder(null)} accessibilityLabel="Close order details"><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity></View>
        <ScrollView style={styles.orderModalContent}>
          <Text style={styles.detailLabel}>Customer</Text><Text style={styles.detailValue}>{selectedOrder?.customer?.display_name || 'Name unavailable'}</Text><Text style={styles.meta}>{selectedOrder?.customer?.email || selectedOrder?.user_id}</Text><Text style={styles.meta}>{selectedOrder?.customer?.mobile || ''}</Text>
          <Text style={styles.detailLabel}>Partner</Text><Text style={styles.detailValue}>{selectedOrder?.restaurant?.restaurant_name || 'Restaurant unavailable'}</Text>
          <Text style={styles.detailLabel}>Order status</Text><Text style={styles.detailValue}>{selectedOrder?.status}</Text>
          <Text style={styles.detailLabel}>Fulfillment</Text><Text style={styles.detailValue}>{selectedOrder?.fulfillment_type === 'pickup' ? `Pick-up · ${selectedOrder?.pickup_address || ''}` : `Delivery · ${selectedOrder?.address_snapshot?.line1 || 'Address on file'}`}</Text>
          <Text style={styles.detailLabel}>Items</Text>{(selectedOrder?.items || []).map((item) => <Text key={item.id} style={styles.meta}>{item.quantity} × {item.name} — {formatPrice(item.line_total_minor || 0, selectedOrder?.currency || 'PKR')}</Text>)}
          <Text style={styles.detailLabel}>Total</Text><Text style={styles.detailValue}>{formatPrice(selectedOrder?.total_minor || 0, selectedOrder?.currency || 'PKR')}</Text>
        </ScrollView>
        <CustomButton title="Close" onPress={() => setSelectedOrder(null)} style={styles.modalClose} />
      </View></View>
    </Modal>
    <Modal visible={Boolean(pendingAction)} transparent animationType="fade" onRequestClose={() => !actionLoading && setPendingAction(null)}>
      <View style={styles.modalShade}><View style={styles.confirmCard}>
        <Text style={styles.confirmTitle}>{pendingAction?.action === 'delete' ? 'Delete permanently?' : pendingAction?.action === 'suspend' ? 'Suspend access?' : 'Restore access?'}</Text>
        <Text style={styles.confirmCopy}>{pendingAction?.type === 'user' ? pendingAction?.action === 'delete' ? `Delete ${pendingAction.target.full_name || pendingAction.target.email || 'this user'} and their account data? This cannot be undone.` : pendingAction?.action === 'suspend' ? `Suspend ${pendingAction.target.full_name || pendingAction.target.email || 'this account'}? They will not be able to sign in.` : `Restore sign-in access for ${pendingAction.target.full_name || pendingAction.target.email || 'this account'}?` : pendingAction?.action === 'delete' ? `Delete ${pendingAction.target.restaurantName} and its menu? Existing order history will be kept without restaurant links.` : `${pendingAction?.action === 'suspend' ? 'Suspend' : 'Restore'} ${pendingAction?.target.restaurantName}?`}</Text>
        {actionError ? <Text accessibilityRole="alert" style={styles.message}>{actionError}</Text> : null}
        <View style={styles.confirmActions}><TouchableOpacity disabled={actionLoading} onPress={() => setPendingAction(null)} style={styles.cancelAction}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity><TouchableOpacity disabled={actionLoading} onPress={confirmAction} style={[styles.confirmActionButton, pendingAction?.action === 'delete' && styles.deleteActionButton]}>{actionLoading ? <ActivityIndicator color={colors.textWhite} /> : <Text style={styles.confirmActionText}>{pendingAction?.action === 'delete' ? 'Delete' : pendingAction?.action === 'suspend' ? 'Suspend' : 'Restore'}</Text>}</TouchableOpacity></View>
      </View></View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 18, paddingTop: 38 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16 }, kicker: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1.4 }, title: { color: colors.text, fontSize: 26, fontWeight: '900', marginTop: 4 },
  list: { paddingTop: 12, paddingBottom: 24 }, card: { backgroundColor: colors.card, borderRadius: 14, padding: 15, marginBottom: 11 }, cardTitle: { color: colors.text, fontSize: 16, fontWeight: '800', flex: 1 }, meta: { color: colors.textLight, fontSize: 12, lineHeight: 18, marginTop: 4 }, tapHint: { color: colors.primary, fontSize: 11, fontWeight: '700', marginTop: 8 }, detailLabel: { color: colors.primary, fontSize: 11, fontWeight: '900', textTransform: 'uppercase', marginTop: 14 }, detailValue: { color: colors.text, fontSize: 14, fontWeight: '700', marginTop: 4 }, orderModal: { maxHeight: '85%', backgroundColor: colors.card, borderRadius: 18, padding: 20 }, orderModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, orderModalContent: { marginTop: 5 }, modalClose: { marginTop: 14 }, description: { color: colors.text, fontSize: 13, lineHeight: 19, marginTop: 10 }, actions: { flexDirection: 'row', gap: 9, marginTop: 14 }, actionButton: { flex: 1, paddingHorizontal: 8 }, partnerHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, userHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, badge: { color: colors.success, textTransform: 'uppercase', fontSize: 10, fontWeight: '900' }, badgeOff: { color: colors.danger }, roleBadge: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 11 }, roleBadgeText: { color: colors.background, fontSize: 9, fontWeight: '900', textTransform: 'uppercase' }, adminBadge: { backgroundColor: colors.primary }, partnerBadge: { backgroundColor: colors.success }, customerBadge: { backgroundColor: colors.textLight }, userId: { color: colors.textLight, fontSize: 9, marginTop: 8 }, currentUser: { color: colors.textLight, fontSize: 11, marginTop: 12 }, pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }, pageButton: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 10, paddingVertical: 9, backgroundColor: colors.card, borderRadius: 9 }, pageDisabled: { opacity: 0.4 }, pageText: { color: colors.text, fontSize: 11, fontWeight: '700' }, pageNumber: { color: colors.textLight, fontSize: 12, fontWeight: '700' }, manageActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }, manageButton: { alignSelf: 'flex-start', paddingTop: 5 }, manageText: { color: colors.warning, fontWeight: '700', fontSize: 12 }, deleteText: { color: colors.danger, fontWeight: '700', fontSize: 12 }, modalShade: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(0,0,0,0.72)' }, confirmCard: { backgroundColor: colors.card, borderRadius: 18, padding: 20 }, confirmTitle: { color: colors.text, fontSize: 20, fontWeight: '900', textAlign: 'center' }, confirmCopy: { color: colors.textLight, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 9, marginBottom: 14 }, confirmActions: { flexDirection: 'row', gap: 9, marginTop: 8 }, cancelAction: { flex: 1, minHeight: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.inputBg }, cancelText: { color: colors.text, fontWeight: '800' }, confirmActionButton: { flex: 1, minHeight: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }, confirmActionText: { color: colors.background, fontWeight: '900' }, deleteActionButton: { backgroundColor: colors.danger }, empty: { color: colors.textLight, textAlign: 'center', padding: 30 }, message: { color: colors.danger, marginTop: 8, lineHeight: 18 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, deniedTitle: { color: colors.text, fontSize: 19, fontWeight: '800', marginTop: 12 }, note: { color: colors.textLight, textAlign: 'center', marginTop: 8 },
});
