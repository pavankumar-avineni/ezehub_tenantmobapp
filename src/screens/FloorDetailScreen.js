import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import StatusBadge from '../components/StatusBadge';
import { FloorSheet, RoomSheet } from '../components/StructureSheets';
import { apiErrorMessage, formatINR } from '../utils/format';
import { planFloorDelete, deleteFloor, refreshStructure } from '../services/structure';

export default function FloorDetailScreen({ navigation, route }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { floorId } = route.params;
  const [floorSheet, setFloorSheet] = useState(false);
  const [roomSheet, setRoomSheet] = useState(false);

  // GET /tenant/floors/:id returns the floor with its building and rooms (each with beds).
  const floorQ = useQuery({
    queryKey: ['floor-detail', floorId],
    queryFn: async () => (await api.get(`/tenant/floors/${floorId}`)).data.data,
  });
  const floor = floorQ.data;

  useEffect(() => {
    if (floor) navigation.setOptions({ title: floor.name });
  }, [floor, navigation]);

  const deleteMutation = useMutation({
    mutationFn: () => deleteFloor(floorId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['floor-detail', floorId] });
      refreshStructure(queryClient);
      navigation.goBack();
    },
    onError: (err) => {
      refreshStructure(queryClient);
      Alert.alert('Could not delete floor', apiErrorMessage(err));
    },
  });

  const confirmDelete = async () => {
    try {
      const plan = await planFloorDelete(floorId);
      if (plan.occupied) {
        Alert.alert('Floor has residents', `${plan.occupied} bed(s) on this floor are occupied. Check out those residents before deleting the floor.`);
        return;
      }
      const parts = [plan.rooms ? `${plan.rooms} room(s)` : null, plan.beds ? `${plan.beds} bed(s)` : null].filter(Boolean);
      Alert.alert(
        'Delete floor',
        `Delete ${floor.name}${parts.length ? ` and its ${parts.join(' and ')}` : ''}? This can't be undone from the app.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
        ]
      );
    } catch (err) {
      Alert.alert('Could not check floor', apiErrorMessage(err));
    }
  };

  if (floorQ.isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (floorQ.isError || !floor) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.danger, textAlign: 'center' }}>{apiErrorMessage(floorQ.error)}</Text>
      </View>
    );
  }

  const rooms = floor.rooms || [];
  const allBeds = rooms.flatMap((r) => r.beds || []);
  const occupied = allBeds.filter((b) => b.status === 'OCCUPIED').length;
  const busy = deleteMutation.isPending;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={floorQ.isRefetching} onRefresh={() => floorQ.refetch()} tintColor={colors.primary} />}
    >
      <View style={[styles.hero, { backgroundColor: colors.heroStart }]}>
        <Text style={[styles.heroKicker, { color: colors.gold }]}>{floor.building?.name} • FLOOR {floor.number}</Text>
        <Text style={styles.heroTitle}>{floor.name}</Text>
        <View style={styles.statsRow}>
          <View>
            <Text style={styles.statLabel}>Rooms</Text>
            <Text style={styles.statValue}>{rooms.length}</Text>
          </View>
          <View>
            <Text style={styles.statLabel}>Beds occupied</Text>
            <Text style={styles.statValue}>{occupied}/{allBeds.length}</Text>
          </View>
          <View>
            <Text style={styles.statLabel}>Vacant</Text>
            <Text style={styles.statValue}>{allBeds.filter((b) => b.status === 'AVAILABLE').length}</Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionBtn, { borderColor: colors.primary, backgroundColor: colors.surface }]} onPress={() => setFloorSheet(true)} disabled={busy}>
          <Ionicons name="create-outline" size={16} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]}>Edit Floor</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { borderColor: colors.danger, backgroundColor: colors.surface }]} onPress={confirmDelete} disabled={busy}>
          {busy ? <ActivityIndicator color={colors.danger} /> : <Ionicons name="trash-outline" size={16} color={colors.danger} />}
          <Text style={[styles.actionText, { color: colors.danger }]}>{busy ? 'Deleting...' : 'Delete Floor'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionRow}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>ROOMS</Text>
        <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => setRoomSheet(true)} disabled={busy}>
          <Ionicons name="add" size={16} color={colors.onPrimary} />
          <Text style={[styles.addText, { color: colors.onPrimary }]}>Add Room</Text>
        </TouchableOpacity>
      </View>

      {rooms.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>No rooms on this floor yet. Tap “Add Room”.</Text>
      ) : (
        rooms.map((r) => {
          const beds = r.beds || [];
          const roomOccupied = beds.filter((b) => b.status === 'OCCUPIED').length;
          return (
            <TouchableOpacity
              key={r.id}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('RoomDetail', { roomId: r.id })}
              style={[styles.roomCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.roomTitle, { color: colors.textPrimary }]}>🚪 {r.name}</Text>
                <Text style={[styles.roomSub, { color: colors.textSecondary }]}>
                  {[`No. ${r.number}`, r.type, Number(r.rentAmount) ? `${formatINR(r.rentAmount)}/bed` : null].filter(Boolean).join(' • ')}
                </Text>
                <Text style={[styles.roomSub, { color: colors.textSecondary }]}>
                  {roomOccupied}/{beds.length} beds occupied • capacity {r.capacity}
                </Text>
              </View>
              <StatusBadge status={r.status} theme={colors} />
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          );
        })
      )}

      <FloorSheet visible={floorSheet} onClose={() => setFloorSheet(false)} floor={floor} />
      <RoomSheet visible={roomSheet} onClose={() => setRoomSheet(false)} floorId={floorId} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  hero: { borderRadius: 22, padding: 18 },
  heroKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: 4 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  statLabel: { color: '#A8A29E', fontSize: 11 },
  statValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 14, paddingVertical: 12 },
  actionText: { fontSize: 13, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12 },
  addText: { fontSize: 12, fontWeight: '800' },
  empty: { textAlign: 'center', marginTop: 16, fontSize: 13 },
  roomCard: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 10 },
  roomTitle: { fontSize: 15, fontWeight: '800' },
  roomSub: { fontSize: 12, marginTop: 3 },
});
