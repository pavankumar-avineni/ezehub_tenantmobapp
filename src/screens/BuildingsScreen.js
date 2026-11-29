import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FloorSheet } from '../components/StructureSheets';
import { planBuildingDelete, deleteBuilding, refreshStructure } from '../services/structure';
import api from '../services/api';
import { goBackSafe } from '../navigation/goBack';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';
import { apiErrorMessage, toNumber } from '../utils/format';

const amenityLabels = (amenities) => {
  if (Array.isArray(amenities)) {
    return amenities.map((a) => (typeof a === 'string' ? a : a?.name)).filter(Boolean);
  }
  if (amenities && typeof amenities === 'object') {
    return Object.entries(amenities).filter(([, v]) => v).map(([k]) => k);
  }
  return [];
};

export default function BuildingsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState(route?.params?.buildingId || null);
  const [floorSheet, setFloorSheet] = useState(false);

  const buildingsQ = useQuery({
    queryKey: ['buildings-list'],
    queryFn: async () => (await api.get('/tenant/buildings', { params: { limit: 100 } })).data,
  });
  const buildings = buildingsQ.data?.data || [];

  useEffect(() => {
    if (route?.params?.buildingId) setSelectedId(route.params.buildingId);
  }, [route?.params?.buildingId]);

  useEffect(() => {
    if (!buildings.length) return;
    if (!selectedId || !buildings.some((b) => b.id === selectedId)) setSelectedId(buildings[0].id);
  }, [buildings, selectedId]);

  const statsQ = useQuery({
    queryKey: ['building-stats', selectedId],
    queryFn: async () => (await api.get(`/tenant/buildings/${selectedId}/stats`)).data.data,
    enabled: !!selectedId,
  });

  const bedMapQ = useQuery({
    queryKey: ['bed-map', selectedId],
    queryFn: async () => (await api.get(`/tenant/bed-map/${selectedId}`)).data.data,
    enabled: !!selectedId,
  });

  const building = statsQ.data;
  const stats = building?.stats;
  const pct = stats ? Math.round(toNumber(stats.occupancyRate)) : null;
  const amenities = amenityLabels(building?.amenities);
  const place = building ? [building.address, building.city, building.state, building.pincode].filter(Boolean).join(', ') : '';

  const floors = (bedMapQ.data || []).map((fl) => {
    const beds = fl.rooms.flatMap((r) => r.beds);
    const occupied = beds.filter((b) => b.status === 'OCCUPIED').length;
    const available = beds.filter((b) => b.status === 'AVAILABLE').length;
    const roomNames = fl.rooms.map((r) => r.name || r.number).filter(Boolean);
    return {
      id: fl.id,
      name: fl.name,
      rooms: roomNames.length ? `${roomNames.length} Rooms` : 'No rooms',
      beds: `${occupied}/${beds.length} Occupied`,
      available,
      totalBeds: beds.length,
    };
  });

  const onRefresh = () => {
    buildingsQ.refetch();
    statsQ.refetch();
    bedMapQ.refetch();
  };

  // Next floor number = highest existing number + 1 (0 when the building has no floors).
  const nextFloorNumber = (bedMapQ.data || []).reduce((max, fl) => Math.max(max, Number(fl.number) + 1), 0);

  const deleteMutation = useMutation({
    mutationFn: () => deleteBuilding(selectedId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['building-stats', selectedId] });
      queryClient.removeQueries({ queryKey: ['bed-map', selectedId] });
      setSelectedId(null);
      refreshStructure(queryClient);
    },
    onError: (err) => {
      refreshStructure(queryClient);
      Alert.alert('Could not delete building', apiErrorMessage(err));
    },
  });

  const confirmDeleteBuilding = async () => {
    try {
      const plan = await planBuildingDelete(selectedId);
      if (plan.occupied) {
        Alert.alert(
          'Building has residents',
          `${plan.occupied} bed(s) in ${building.name} are occupied. Check out those residents before deleting the building.`
        );
        return;
      }
      const parts = [
        plan.floors ? `${plan.floors} floor(s)` : null,
        plan.rooms ? `${plan.rooms} room(s)` : null,
        plan.beds ? `${plan.beds} bed(s)` : null,
      ].filter(Boolean);
      Alert.alert(
        'Delete building',
        `Delete ${building.name}${parts.length ? ` with its ${parts.join(', ')}` : ''}? This can't be undone from the app.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
        ]
      );
    } catch (err) {
      Alert.alert('Could not check building', apiErrorMessage(err));
    }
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
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>🏢 Property Blocks</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('BuildingForm')}
          accessibilityLabel="Add building"
          style={[styles.headerAdd, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.headerAddText, { color: colors.onPrimary }]}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {buildingsQ.isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : buildingsQ.isError ? (
        <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(buildingsQ.error)}</Text>
      ) : buildings.length === 0 ? (
        <View style={{ alignItems: 'center' }}>
          <Text style={[styles.message, { color: colors.textSecondary }]}>No buildings added yet.</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('BuildingForm')}
            style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.headerAddText, { color: colors.onPrimary }]}>Add your first building</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.switcherScroll}
            contentContainerStyle={styles.switcherRow}
          >
            {buildings.map((b) => {
              const active = selectedId === b.id;
              return (
                <TouchableOpacity
                  key={b.id}
                  onPress={() => {
                    setSelectedId(b.id);
                    logAction?.('SWITCH_BUILDING_BLOCK', { block: b.id });
                  }}
                  style={[
                    styles.switchPill,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text numberOfLines={1} style={[styles.switchText, { color: active ? colors.onPrimary : colors.textPrimary }]}>
                    {b.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={statsQ.isRefetching} onRefresh={onRefresh} tintColor={colors.primary} />}
          >
            {statsQ.isLoading ? (
              <ActivityIndicator style={{ marginTop: 24 }} color={colors.primary} />
            ) : statsQ.isError ? (
              <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(statsQ.error)}</Text>
            ) : building ? (
              <>
                <RevealCard isHero>
                  <View style={[styles.heroCard, { backgroundColor: colors.heroStart }]}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.heroTag, { color: colors.primary }]}>
                        {[building.code, building.buildingType?.name].filter(Boolean).join(' • ')}
                      </Text>
                      {pct !== null ? <StatusBadge label={`${pct}% FULL`} variant="success" theme={colors} /> : null}
                    </View>
                    <Text style={styles.heroName}>{building.name}</Text>
                    {place ? <Text style={styles.heroAddr}>📍 {place}</Text> : null}

                    <View style={styles.statsStrip}>
                      <View>
                        <Text style={styles.statLabel}>Occupied Beds</Text>
                        <Text style={styles.statVal}>{stats.occupiedBeds}/{stats.totalBeds}</Text>
                      </View>
                      <View>
                        <Text style={styles.statLabel}>Available Beds</Text>
                        <Text style={styles.statVal}>{stats.availableBeds}</Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => navigation.navigate('BedMap', { buildingId: building.id })}
                        style={[styles.bedMapBtn, { backgroundColor: colors.primary }]}
                      >
                        <Text style={styles.bedMapBtnText}>Bed Map →</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </RevealCard>

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={[styles.actionBtn, { borderColor: colors.primary, backgroundColor: colors.surface }]}
                    onPress={() => navigation.navigate('BuildingForm', { buildingId: building.id })}
                    disabled={deleteMutation.isPending}
                  >
                    <Text style={[styles.actionText, { color: colors.primary }]}>✎ Edit Building</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { borderColor: colors.danger, backgroundColor: colors.surface }]}
                    onPress={confirmDeleteBuilding}
                    disabled={deleteMutation.isPending}
                  >
                    {deleteMutation.isPending ? (
                      <ActivityIndicator color={colors.danger} />
                    ) : (
                      <Text style={[styles.actionText, { color: colors.danger }]}>🗑 Delete</Text>
                    )}
                  </TouchableOpacity>
                </View>

                {amenities.length > 0 ? (
                  <RevealCard delay={60}>
                    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>AMENITIES</Text>
                      <View style={styles.amenityWrap}>
                        {amenities.map((am) => (
                          <View key={am} style={[styles.amenityChip, { backgroundColor: colors.surfaceElevated }]}>
                            <Text style={[styles.amenityText, { color: colors.textSecondary }]}>✓ {am}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </RevealCard>
                ) : null}

                <View style={styles.floorHeadRow}>
                  <Text style={[styles.floorHeading, { color: colors.textSecondary, marginBottom: 0 }]}>FLOOR & ROOM ALLOCATION</Text>
                  <TouchableOpacity
                    onPress={() => setFloorSheet(true)}
                    style={[styles.headerAdd, { backgroundColor: colors.primary }]}
                    disabled={deleteMutation.isPending}
                  >
                    <Text style={[styles.headerAddText, { color: colors.onPrimary }]}>+ Add Floor</Text>
                  </TouchableOpacity>
                </View>
                {bedMapQ.isLoading ? (
                  <ActivityIndicator color={colors.primary} />
                ) : bedMapQ.isError ? (
                  <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(bedMapQ.error)}</Text>
                ) : floors.length === 0 ? (
                  <Text style={[styles.message, { color: colors.textSecondary }]}>No floors yet. Tap “+ Add Floor”.</Text>
                ) : (
                  floors.map((fl, idx) => (
                    <RevealCard key={fl.id} delay={110 + idx * 55}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => navigation.navigate('FloorDetail', { floorId: fl.id })}
                        style={[styles.floorCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                      >
                        <View>
                          <Text style={[styles.floorTitle, { color: colors.textPrimary }]}>{fl.name}</Text>
                          <Text style={[styles.floorSub, { color: colors.textSecondary }]}>
                            {fl.rooms} • {fl.beds}
                          </Text>
                        </View>
                        <StatusBadge
                          label={fl.totalBeds === 0 ? 'NO BEDS' : fl.available > 0 ? `${fl.available} FREE` : 'FULL'}
                          variant={fl.totalBeds > 0 && fl.available > 0 ? 'success' : 'neutral'}
                          theme={colors}
                        />
                      </TouchableOpacity>
                    </RevealCard>
                  ))
                )}
              </>
            ) : null}
          </ScrollView>
        </>
      )}

      <FloorSheet
        visible={floorSheet}
        onClose={() => setFloorSheet(false)}
        buildingId={selectedId}
        suggestedNumber={nextFloorNumber}
      />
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
  headerAdd: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  headerAddText: { fontSize: 12, fontWeight: '800' },
  emptyBtn: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, marginTop: 14 },
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  actionBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 14, paddingVertical: 12, minHeight: 46 },
  actionText: { fontSize: 13, fontWeight: '700' },
  floorHeadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  message: { textAlign: 'center', marginTop: 24, fontSize: 13, paddingHorizontal: 24 },
  // Fixed row height so Android never clips the pill text.
  switcherScroll: { flexGrow: 0, flexShrink: 0, height: 56, marginBottom: 8 },
  switcherRow: { gap: 10, paddingHorizontal: 16, alignItems: 'center' },
  switchPill: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: { fontSize: 13, fontWeight: '800', lineHeight: 18, includeFontPadding: false, textAlignVertical: 'center' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  heroCard: { borderRadius: 24, padding: 18, marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  heroName: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginTop: 6 },
  heroAddr: { color: '#D6D3D1', fontSize: 12, marginTop: 4 },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  statLabel: { color: '#A8A29E', fontSize: 11 },
  statVal: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', marginTop: 2 },
  bedMapBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  bedMapBtnText: { color: '#0A0A0A', fontSize: 12, fontWeight: '800' },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 14 },
  sectionLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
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
