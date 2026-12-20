import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Linking, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { restaurants } from '../data/restaurants';
import SearchBar from '../components/SearchBar';
import CustomHeader from '../components/CustomHeader';
import colors from '../theme/colors';

const RestaurantScreen = () => {
  const [search, setSearch] = useState('');
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? restaurants.filter((item) => `${item.name} ${item.cuisine} ${item.address}`.toLowerCase().includes(term)) : restaurants;
  }, [search]);

  return (
    <View style={styles.container}>
      <View style={styles.headerSection}>
        <CustomHeader title="Restaurants in Attock" icon="restaurant" />
        <Text style={styles.subtitle}>Explore local restaurants and pickup locations around Attock.</Text>
        <View style={styles.searchContainer}><SearchBar value={search} onChangeText={setSearch} placeholder="Search name, cuisine, or area…" /></View>
      </View>
      {visible.length === 0 ? <View style={styles.empty}><Ionicons name="business-outline" size={56} color={colors.border} /><Text style={styles.emptyText}>No matching restaurants</Text></View> : <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.iconBox}><Ionicons name="restaurant" size={30} color={colors.primary} /></View>
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.cuisine}>{item.cuisine}</Text>
              <View style={styles.meta}><Ionicons name="location-outline" size={15} color={colors.textLight} /><Text style={styles.metaText}>{item.address}</Text></View>
              <View style={styles.meta}><Ionicons name="time-outline" size={15} color={colors.textLight} /><Text style={styles.metaText}>{item.hours}</Text></View>
              {item.phone ? <View style={styles.meta}><Ionicons name="call-outline" size={15} color={colors.textLight} /><Text style={styles.metaText}>{item.phone}</Text></View> : null}
              <TouchableOpacity style={styles.source} onPress={() => Linking.openURL(item.sourceUrl)}><Text style={styles.sourceText}>Business details</Text><Ionicons name="open-outline" size={14} color={colors.primary} /></TouchableOpacity>
            </View>
          </View>
        )}
      />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20 },
  headerSection: { paddingTop: 40 }, subtitle: { color: colors.textLight, fontSize: 12, marginTop: 2 }, searchContainer: { marginTop: 12, marginBottom: 8 }, listContent: { paddingBottom: 24 },
  card: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 15, padding: 14, marginBottom: 12 }, iconBox: { width: 54, height: 54, borderRadius: 14, backgroundColor: colors.inputBg, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  info: { flex: 1 }, name: { color: colors.text, fontSize: 16, fontWeight: '800' }, cuisine: { color: colors.primary, fontSize: 12, fontWeight: '700', marginTop: 3, marginBottom: 5 }, meta: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 5 }, metaText: { color: colors.textLight, fontSize: 12, marginLeft: 6, flex: 1 },
  source: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 9 }, sourceText: { color: colors.primary, fontSize: 12, fontWeight: '700', marginRight: 4 }, empty: { flex: 1, alignItems: 'center', justifyContent: 'center' }, emptyText: { color: colors.textLight, marginTop: 10 },
});

export default RestaurantScreen;
