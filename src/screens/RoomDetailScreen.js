import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import StatusBadge from '../components/StatusBadge';
import { RoomSheet, BedSheet } from '../components/StructureSheets';
import { apiErrorMessage, formatINR, fullName } from '../utils/format';
import { planRoomDelete, deleteRoom, deleteSingleBed, refreshStructure } from '../services/structure';

// Next free label B1, B2, ... for a new bed.
const nextBedLabel = (beds) => {
  const used = new Set(beds.map((b) => String(b.label).toUpperCase()));
  let i = 1;
  while (used.has(`B${i}`)) i += 1;
  return `B${i}`;
};

export default function RoomDetailScreen({ navigation, route }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { roomId } = route.params;
  const [roomSheet, setRoomSheet] = useState(false);
  const [bedSheet, setBedSheet] = useState({ visible: false, bed: null });

  // GET /tenant/rooms/:id returns the room, its floor and building, and beds with ACTIVE residents.
  const roomQ = useQuery({
    queryKey: ['room-detail', roomId],
    queryFn: async () => (await api.get(`/tenant/rooms/${roomId}`)).data.data,
  });
  const room = roomQ.data;

  useEffect(() => {
    if (room) navigation.setOptions({ title: room.name });
  }, [room, navigation]);

  const deleteRoomMutation = useMutation({
    mutationFn: () => deleteRoom(roomId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['room-detail', roomId] });
      refreshStructure(queryClient);
      navigation.goBack();
    },
    onError: (err) => {
      refreshStructure(queryClient);
      Alert.alert('Could not delete room', apiErrorMessage(err));
    },
  });

  const deleteBedMutation = useMutation({
    mutationFn: (bed) => deleteSingleBed(bed),
    onSuccess: () => refreshStructure(queryClient),
    onError: (err) => Alert.alert('Could not delete bed', apiErrorMessage(err)),
  });

  const confirmDeleteRoom = async () => {
    try {
      const plan = await planRoomDelete(roomId);
      if (plan.occupied) {
        Alert.alert('Room has residents', `${plan.occupied} bed(s) in this room are occupied. Check out those residents before deleting the room.`);
        return;
      }
      Alert.alert(
        'Delete room',
        `Delete ${room.name}${plan.beds ? ` and its ${plan.beds} bed(s)` : ''}? This can't be undone from the app.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => deleteRoomMutation.mutate() },
        ]
      );
    } catch (err) {
      Alert.alert('Could not check room', apiErrorMessage(err));
    }
  };

  const bedResident = (bed) => bed.residents?.[0] || null;

  const onBedPress = (bed) => {
    const resident = bedResident(bed);
    const buttons = [{ text: 'Close', style: 'cancel' }];
    if (resident) buttons.push({ text: 'View Resident', onPress: () => navigation.navigate('ResidentDetail', { id: resident.id }) });
    buttons.push({ text: 'Edit Bed', onPress: () => setBedSheet({ visible: true, bed }) });
    if (!resident && bed.status !== 'OCCUPIED') {
      buttons.push({
        text: 'Delete Bed',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete bed', `Delete bed ${bed.label}?`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => deleteBedMutation.mutate(bed) },
          ]),
      });
    }
    const details = [
      `Status: ${String(bed.status).replace(/_/g, ' ')}`,
      Number(bed.rentAmount) ? `Rent: ${formatINR(bed.rentAmount)}/month` : null,
      resident ? `Resident: ${fullName(resident)}${resident.phone ? ` (${resident.phone})` : ''}` : null,
    ].filter(Boolean);
    Alert.alert(`Bed ${bed.label}`, details.join('\n'), buttons);
  };

  if (roomQ.isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (roomQ.isError || !room) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.danger, textAlign: 'center' }}>{apiErrorMessage(roomQ.error)}</Text>
      </View>
    );
  }

  const beds = room.beds || [];
  const occupied = beds.filter((b) => b.status === 'OCCUPIED').length;
  const busy = deleteRoomMutation.isPending || deleteBedMutation.isPending;
  const amenities = Array.isArray(room.amenities) ? room.amenities.filter((a) => typeof a === 'string') : [];
  const overCapacity = beds.length > room.capacity;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={roomQ.isRefetching} onRefresh={() => roomQ.refetch()} tintColor={colors.primary} />}
    >
      <View style={[styles.hero, { backgroundColor: colors.heroStart }]}>
        <View style={styles.heroTop}>
          <Text style={[styles.heroKicker, { color: colors.gold }]}>
            {[room.floor?.building?.name, room.floor?.name].filter(Boolean).join(' • ').toUpperCase()}
          </Text>
          <StatusBadge status={room.status} theme={colors} />
        </View>
        <Text style={styles.heroTitle}>{room.name}</Text>
        <Text style={styles.heroSub}>{[`No. ${room.number}`, room.type].filter(Boolean).join(' • ')}</Text>
        <View style={styles.statsRow}>
          <View>
            <Text style={styles.statLabel}>Occupied</Text>
            <Text style={styles.statValue}>{occupied}/{beds.length}</Text>
          </View>
          <View>
            <Text style={styles.statLabel}>Capacity</Text>
            <Text style={styles.statValue}>{room.capacity}</Text>
          </View>
          <View>
            <Text style={styles.statLabel}>Rent / bed</Text>
            <Text style={styles.statValue}>{Number(room.rentAmount) ? formatINR(room.rentAmount) : '—'}</Text>
          </View>
        </View>
      </View>

      {amenities.length ? (
        <View style={styles.amenityWrap}>
          {amenities.map((a) => (
            <View key={a} style={[styles.amenity, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>✓ {a}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionBtn, { borderColor: colors.primary, backgroundColor: colors.surface }]} onPress={() => setRoomSheet(true)} disabled={busy}>
          <Ionicons name="create-outline" size={16} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]}>Edit Room</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { borderColor: colors.danger, backgroundColor: colors.surface }]} onPress={confirmDeleteRoom} disabled={busy}>
          {deleteRoomMutation.isPending ? <ActivityIndicator color={colors.danger} /> : <Ionicons name="trash-outline" size={16} color={colors.danger} />}
          <Text style={[styles.actionText, { color: colors.danger }]}>{deleteRoomMutation.isPending ? 'Deleting...' : 'Delete Room'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionRow}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>BEDS</Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setBedSheet({ visible: true, bed: null })}
          disabled={busy}
        >
          <Ionicons name="add" size={16} color={colors.onPrimary} />
          <Text style={[styles.addText, { color: colors.onPrimary }]}>Add Bed</Text>
        </TouchableOpacity>
      </View>
      {overCapacity ? (
        <Text style={[styles.warn, { color: colors.warning }]}>This room has more beds ({beds.length}) than its capacity ({room.capacity}).</Text>
      ) : null}

      {beds.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>No beds in this room yet. Tap “Add Bed”.</Text>
      ) : (
        beds.map((b) => {
          const resident = bedResident(b);
          return (
            <TouchableOpacity
              key={b.id}
              activeOpacity={0.85}
              onPress={() => onBedPress(b)}
              style={[styles.bedCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.bedIcon, { backgroundColor: b.status === 'AVAILABLE' ? colors.primarySoft : colors.surfaceElevated }]}>
                <Ionicons name="bed-outline" size={18} color={b.status === 'AVAILABLE' ? colors.primary : colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.bedTitle, { color: colors.textPrimary }]}>Bed {b.label}</Text>
                <Text style={[styles.bedSub, { color: colors.textSecondary }]}>
                  {resident ? fullName(resident) : 'No resident'}
                  {Number(b.rentAmount) ? ` • ${formatINR(b.rentAmount)}/mo` : ''}
                </Text>
              </View>
              <StatusBadge status={b.status} theme={colors} />
            </TouchableOpacity>
          );
        })
      )}

      <RoomSheet visible={roomSheet} onClose={() => setRoomSheet(false)} room={room} />
      <BedSheet
        visible={bedSheet.visible}
        onClose={() => setBedSheet({ visible: false, bed: null })}
        roomId={roomId}
        bed={bedSheet.bed}
        defaultRent={room.rentAmount}
        suggestedLabel={nextBedLabel(beds)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  hero: { borderRadius: 22, padding: 18 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  heroKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, flex: 1 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: 6 },
  heroSub: { color: '#D6D3D1', fontSize: 12, marginTop: 3 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  statLabel: { color: '#A8A29E', fontSize: 11 },
  statValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginTop: 2 },
  amenityWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  amenity: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 14, paddingVertical: 12 },
  actionText: { fontSize: 13, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 10 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12 },
  addText: { fontSize: 12, fontWeight: '800' },
  warn: { fontSize: 12, marginBottom: 8 },
  empty: { textAlign: 'center', marginTop: 16, fontSize: 13 },
  bedCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 12, marginBottom: 8 },
  bedIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bedTitle: { fontSize: 14, fontWeight: '800' },
  bedSub: { fontSize: 12, marginTop: 2 },
});
