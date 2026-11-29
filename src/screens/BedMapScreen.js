import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { goBackSafe } from '../navigation/goBack';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';
import { apiErrorMessage, humanize } from '../utils/format';

export default function BedMapScreen({ navigation, route }) {
  const { colors } = useTheme();
  const [buildingId, setBuildingId] = useState(route?.params?.buildingId || null);

  const buildingsQ = useQuery({
    queryKey: ['buildings-list'],
    queryFn: async () => (await api.get('/tenant/buildings', { params: { limit: 100 } })).data,
  });
  const buildings = buildingsQ.data?.data || [];

  useEffect(() => {
    if (!buildings.length) return;
    if (!buildingId || !buildings.some((b) => b.id === buildingId)) setBuildingId(buildings[0].id);
  }, [buildings, buildingId]);

  const mapQ = useQuery({
    queryKey: ['bed-map', buildingId],
    queryFn: async () => (await api.get(`/tenant/bed-map/${buildingId}`)).data.data,
    enabled: !!buildingId,
  });

  const floors = mapQ.data || [];
  const rooms = floors.flatMap((fl) => fl.rooms.map((r) => ({ ...r, floorId: fl.id, floorName: fl.name })));
  const allBeds = rooms.flatMap((r) => r.beds);
  const occupied = allBeds.filter((b) => b.status === 'OCCUPIED').length;
  const vacant = allBeds.filter((b) => b.status === 'AVAILABLE').length;
  const pct = allBeds.length ? Math.round((occupied / allBeds.length) * 100) : 0;

  const handleBedPress = (room, bed) => {
    logAction?.('TAP_BED_CHIP', { room: room.id, bed: bed.id, status: bed.status });
    if (bed.status === 'AVAILABLE') {
      Alert.alert(`${room.name} • ${bed.label}`, 'This bed is vacant.');
    } else if (bed.resident) {
      Alert.alert(
        `${room.name} • ${bed.label}`,
        `Resident: ${bed.resident.name}${bed.resident.phone ? `\nPhone: ${bed.resident.phone}` : ''}`,
        [
          { text: 'Close', style: 'cancel' },
          { text: 'View Profile', onPress: () => navigation.navigate('ResidentDetail', { id: bed.resident.id }) },
        ]
      );
    } else {
      Alert.alert(`${room.name} • ${bed.label}`, `Status: ${humanize(bed.status)}`);
    }
  };

  const chipFor = (status) => {
    if (status === 'AVAILABLE') return { bg: colors.primarySoft, text: colors.primary, border: colors.primaryBorder, label: 'Free' };
    if (status === 'OCCUPIED') return { bg: colors.surfaceElevated, text: colors.textSecondary, border: 'transparent', label: 'Full' };
    return { bg: colors.warningSoft, text: colors.warning, border: 'transparent', label: humanize(status) };
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => goBackSafe(navigation)}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>🛏️ Occupancy & Bed Map</Text>
        <View style={{ width: 38 }} />
      </View>

      {buildingsQ.isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : buildingsQ.isError ? (
        <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(buildingsQ.error)}</Text>
      ) : buildings.length === 0 ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>No buildings added yet.</Text>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={mapQ.isRefetching} onRefresh={() => mapQ.refetch()} tintColor={colors.primary} />}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {buildings.map((b) => {
              const active = buildingId === b.id;
              return (
                <TouchableOpacity
                  key={b.id}
                  onPress={() => setBuildingId(b.id)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#0A0A0A' : colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                    {b.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {mapQ.isLoading ? (
            <ActivityIndicator style={{ marginTop: 24 }} color={colors.primary} />
          ) : mapQ.isError ? (
            <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(mapQ.error)}</Text>
          ) : (
            <>
              <RevealCard isHero>
                <View style={[styles.utilCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.utilTop}>
                    <View>
                      <Text style={[styles.utilLabel, { color: colors.textSecondary }]}>LIVE BED UTILIZATION</Text>
                      <Text style={[styles.utilValue, { color: colors.textPrimary }]}>
                        {pct}% <Text style={[styles.utilSub, { color: colors.textSecondary }]}>({occupied}/{allBeds.length} beds)</Text>
                      </Text>
                    </View>
                    <StatusBadge label={`${vacant} VACANT`} variant="success" theme={colors} />
                  </View>
                  <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]}>
                    <View style={[styles.fill, { width: `${pct}%`, backgroundColor: colors.primary }]} />
                  </View>
                </View>
              </RevealCard>

              {rooms.length === 0 ? (
                <Text style={[styles.message, { color: colors.textSecondary }]}>No rooms added to this building.</Text>
              ) : null}

              {rooms.map((r, idx) => (
                <RevealCard key={r.id} delay={60 + idx * 55}>
                  <View style={[styles.roomCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.roomHeader}>
                      <Text style={[styles.roomTitle, { color: colors.textPrimary }]}>🚪 {r.name}</Text>
                      <Text style={[styles.blockTag, { color: colors.textSecondary }]}>{r.floorName}</Text>
                    </View>
                    {r.beds.length === 0 ? (
                      <Text style={[styles.blockTag, { color: colors.textSecondary }]}>No beds in this room</Text>
                    ) : (
                      <View style={styles.bedRow}>
                        {r.beds.map((b) => {
                          const chip = chipFor(b.status);
                          return (
                            <TouchableOpacity
                              key={b.id}
                              onPress={() => handleBedPress(r, b)}
                              style={[
                                styles.bedChip,
                                {
                                  backgroundColor: chip.bg,
                                  borderColor: chip.border,
                                  borderWidth: chip.border !== 'transparent' ? 1 : 0,
                                },
                              ]}
                            >
                              <Text style={[styles.bedChipText, { color: chip.text }]}>
                                {b.label} • {chip.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    )}
                  </View>
                </RevealCard>
              ))}
            </>
          )}
        </ScrollView>
      )}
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
  message: { textAlign: 'center', marginTop: 24, fontSize: 13, paddingHorizontal: 24 },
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
  bedRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bedChip: { minWidth: '30%', flexGrow: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  bedChipText: { fontSize: 11, fontWeight: '800' },
});
