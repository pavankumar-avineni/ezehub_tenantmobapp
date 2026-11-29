// C:\ezehub\src\screens\BuildingsScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const BLOCK_DETAILS = {
  'block-a': {
    id: 'block-a',
    name: 'EzeHub Residency — Block A',
    address: 'No. 14, Mount Poonamallee High Rd, Porur, Chennai',
    warden: 'Senthil Murugan (+91 98401 22310)',
    occupied: 33,
    total: 36,
    monthlyTarget: '₹1,44,000',
    amenities: ['1 Gbps Wi-Fi', '24x7 Power Backup', 'RO Drinking Water', 'CCTV & Biometric'],
    floors: [
      { floor: 'Ground Floor', rooms: 'A-001 to A-004', beds: '11/12 Occupied', status: '1 FREE' },
      { floor: 'First Floor', rooms: 'A-101 to A-104', beds: '11/12 Occupied', status: '1 FREE' },
      { floor: 'Second Floor', rooms: 'A-201 to A-204', beds: '11/12 Occupied', status: '1 FREE' },
    ],
  },
  'block-b': {
    id: 'block-b',
    name: 'EzeHub Executive PG — Block B',
    address: 'No. 8, Industrial Estate Main Rd, Guindy, Chennai',
    warden: 'Rajeshwari K (+91 98409 77412)',
    occupied: 29,
    total: 36,
    monthlyTarget: '₹1,58,000',
    amenities: ['AC Twin Sharing', 'Washing Machines', 'Gym & Lounge', 'Daily Housekeeping'],
    floors: [
      { floor: 'First Floor', rooms: 'B-101 to B-104', beds: '10/12 Occupied', status: '2 FREE' },
      { floor: 'Second Floor', rooms: 'B-201 to B-204', beds: '9/12 Occupied', status: '3 FREE' },
      { floor: 'Third Floor', rooms: 'B-301 to B-304', beds: '10/12 Occupied', status: '2 FREE' },
    ],
  },
};

export default function BuildingsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const [selectedId, setSelectedId] = useState(route?.params?.buildingId || 'block-a');

  useEffect(() => {
    if (route?.params?.buildingId && BLOCK_DETAILS[route.params.buildingId]) {
      setSelectedId(route.params.buildingId);
    }
  }, [route?.params?.buildingId]);

  const activeBlock = BLOCK_DETAILS[selectedId] || BLOCK_DETAILS['block-a'];
  const pct = Math.round((activeBlock.occupied / activeBlock.total) * 100);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Top Bar with Back Arrow */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>🏢 Property Blocks</Text>
        <View style={{ width: 38 }} />
      </View>

      {/* Block Switcher */}
      <View style={styles.switcherRow}>
        {[
          { id: 'block-a', label: 'Block A • Porur' },
          { id: 'block-b', label: 'Block B • Guindy' },
        ].map((tab) => {
          const active = selectedId === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => {
                setSelectedId(tab.id);
                logAction?.('SWITCH_BUILDING_BLOCK', { block: tab.id });
              }}
              style={[
                styles.switchPill,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? '#090D16' : colors.textPrimary, fontSize: 13, fontWeight: '800' }}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero Overview */}
        <RevealCard isHero>
          <View style={[styles.heroCard, { backgroundColor: colors.heroStart }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.heroTag, { color: colors.primary }]}>ACTIVE PROPERTY</Text>
              <StatusBadge label={`${pct}% FULL`} variant="success" theme={colors} />
            </View>
            <Text style={styles.heroName}>{activeBlock.name}</Text>
            <Text style={styles.heroAddr}>📍 {activeBlock.address}</Text>

            <View style={styles.statsStrip}>
              <View>
                <Text style={styles.statLabel}>Occupied Beds</Text>
                <Text style={styles.statVal}>{activeBlock.occupied}/{activeBlock.total}</Text>
              </View>
              <View>
                <Text style={styles.statLabel}>Monthly Target</Text>
                <Text style={styles.statVal}>{activeBlock.monthlyTarget}</Text>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('BedMap')}
                style={[styles.bedMapBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.bedMapBtnText}>Bed Map →</Text>
              </TouchableOpacity>
            </View>
          </View>
        </RevealCard>

        {/* Warden & Amenities */}
        <RevealCard delay={60}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>BLOCK WARDEN</Text>
            <Text style={[styles.wardenText, { color: colors.textPrimary }]}>🧑‍💼 {activeBlock.warden}</Text>

            <View style={styles.amenityWrap}>
              {activeBlock.amenities.map((am) => (
                <View key={am} style={[styles.amenityChip, { backgroundColor: colors.surfaceElevated }]}>
                  <Text style={[styles.amenityText, { color: colors.textSecondary }]}>✓ {am}</Text>
                </View>
              ))}
            </View>
          </View>
        </RevealCard>

        {/* Floor Breakdown */}
        <Text style={[styles.floorHeading, { color: colors.textSecondary }]}>FLOOR & ROOM ALLOCATION</Text>
        {activeBlock.floors.map((fl, idx) => (
          <RevealCard key={fl.floor} delay={110 + idx * 55}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('BedMap')}
              style={[styles.floorCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View>
                <Text style={[styles.floorTitle, { color: colors.textPrimary }]}>{fl.floor}</Text>
                <Text style={[styles.floorSub, { color: colors.textSecondary }]}>
                  {fl.rooms} • {fl.beds}
                </Text>
              </View>
              <StatusBadge label={fl.status} variant="success" theme={colors} />
            </TouchableOpacity>
          </RevealCard>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 16, fontWeight: '800' },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  switcherRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 14 },
  switchPill: { flex: 1, paddingVertical: 10, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  heroCard: { borderRadius: 24, padding: 18, marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  heroName: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginTop: 6 },
  heroAddr: { color: '#CBD5E1', fontSize: 12, marginTop: 4 },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  statLabel: { color: '#94A3B8', fontSize: 11 },
  statVal: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', marginTop: 2 },
  bedMapBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  bedMapBtnText: { color: '#090D16', fontSize: 12, fontWeight: '800' },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 14 },
  sectionLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  wardenText: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  amenityWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  amenityChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  amenityText: { fontSize: 11, fontWeight: '600' },
  floorHeading: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7, marginBottom: 8, paddingLeft: 2 },
  floorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    marginBottom: 10,
  },
  floorTitle: { fontSize: 14, fontWeight: '800' },
  floorSub: { fontSize: 12, marginTop: 2 },
});