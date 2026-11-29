// C:\ezehub\src\screens\BedMapScreen.js
import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const ROOMS = [
  { block: 'Block A', room: 'A-101', beds: [{ id: 'B1', status: 'FULL', tenant: 'Aravind Kumar' }, { id: 'B2', status: 'FULL', tenant: 'Surya M' }, { id: 'B3', status: 'FREE' }] },
  { block: 'Block A', room: 'A-102', beds: [{ id: 'B1', status: 'FULL', tenant: 'Deepak R' }, { id: 'B2', status: 'DUE', tenant: 'Karthik Subramanian' }, { id: 'B3', status: 'FULL', tenant: 'Manoj K' }] },
  { block: 'Block B', room: 'B-201', beds: [{ id: 'B1', status: 'FREE' }, { id: 'B2', status: 'FREE' }, { id: 'B3', status: 'FULL', tenant: 'Vigneshwaran S' }] },
  { block: 'Block B', room: 'B-202', beds: [{ id: 'B1', status: 'DUE', tenant: 'Praveen Raj' }, { id: 'B2', status: 'FULL', tenant: 'Harish V' }, { id: 'B3', status: 'FULL', tenant: 'Nitin S' }] },
];

export default function BedMapScreen({ navigation }) {
  const { colors } = useTheme();
  const [blockFilter, setBlockFilter] = useState('ALL');

  const filteredRooms = ROOMS.filter((r) => blockFilter === 'ALL' || r.block === blockFilter);

  const handleBedPress = (room, bed) => {
    logAction?.('TAP_BED_CHIP', { room: room.room, bed: bed.id, status: bed.status });
    if (bed.status === 'FREE') {
      Alert.alert(
        `Bed ${room.room} • ${bed.id} is Vacant`,
        'Would you like to assign a new tenant to this bed?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Add Tenant', onPress: () => navigation.navigate('AddResident', { prefillRoom: room.room, prefillBed: bed.id }) },
        ]
      );
    } else {
      Alert.alert(
        `${room.room} • ${bed.id} (${bed.status})`,
        `Resident: ${bed.tenant}\nTap Residents tab for full profile & rent ledger.`
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>🛏️ Occupancy & Bed Map</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Utilization Card */}
        <RevealCard isHero>
          <View style={[styles.utilCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.utilTop}>
              <View>
                <Text style={[styles.utilLabel, { color: colors.textSecondary }]}>LIVE BED UTILIZATION</Text>
                <Text style={[styles.utilValue, { color: colors.textPrimary }]}>
                  86% <Text style={[styles.utilSub, { color: colors.textSecondary }]}>(62/72 beds)</Text>
                </Text>
              </View>
              <StatusBadge label="10 VACANT" variant="success" theme={colors} />
            </View>
            <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]}>
              <View style={[styles.fill, { width: '86%', backgroundColor: colors.primary }]} />
            </View>
          </View>
        </RevealCard>

        {/* Block Filter Pills */}
        <View style={styles.filterRow}>
          {['ALL', 'Block A', 'Block B'].map((blk) => {
            const active = blockFilter === blk;
            return (
              <TouchableOpacity
                key={blk}
                onPress={() => setBlockFilter(blk)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? '#090D16' : colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                  {blk === 'ALL' ? 'All Blocks' : blk}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Room Cards */}
        {filteredRooms.map((r, idx) => (
          <RevealCard key={r.room} delay={60 + idx * 55}>
            <View style={[styles.roomCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.roomHeader}>
                <Text style={[styles.roomTitle, { color: colors.textPrimary }]}>🚪 Room {r.room}</Text>
                <Text style={[styles.blockTag, { color: colors.textSecondary }]}>{r.block}</Text>
              </View>
              <View style={styles.bedRow}>
                {r.beds.map((b) => {
                  const chipStyle =
                    b.status === 'FREE'
                      ? { bg: colors.primarySoft, text: colors.primary, border: colors.primaryBorder, label: 'Free' }
                      : b.status === 'DUE'
                      ? { bg: colors.warningSoft, text: colors.warning, border: 'transparent', label: 'Due' }
                      : { bg: colors.surfaceElevated, text: colors.textSecondary, border: 'transparent', label: 'Full' };

                  return (
                    <TouchableOpacity
                      key={b.id}
                      onPress={() => handleBedPress(r, b)}
                      style={[
                        styles.bedChip,
                        {
                          backgroundColor: chipStyle.bg,
                          borderColor: chipStyle.border,
                          borderWidth: chipStyle.border !== 'transparent' ? 1 : 0,
                        },
                      ]}
                    >
                      <Text style={[styles.bedChipText, { color: chipStyle.text }]}>
                        {b.id} • {chipStyle.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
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
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  utilCard: { borderRadius: 22, borderWidth: 1, padding: 16, marginBottom: 14 },
  utilTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 },
  utilLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  utilValue: { fontSize: 24, fontWeight: '800', marginTop: 2 },
  utilSub: { fontSize: 13, fontWeight: '500' },
  track: { height: 8, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  roomCard: { borderRadius: 20, borderWidth: 1, padding: 14, marginBottom: 10 },
  roomHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  roomTitle: { fontSize: 15, fontWeight: '800' },
  blockTag: { fontSize: 12, fontWeight: '600' },
  bedRow: { flexDirection: 'row', gap: 8 },
  bedChip: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  bedChipText: { fontSize: 11, fontWeight: '800' },
});