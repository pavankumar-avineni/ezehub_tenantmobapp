import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTheme } from '../theme/ThemeContext';
import FormSheet, { SheetField, SheetChips } from './FormSheet';
import { apiErrorMessage } from '../utils/format';
import {
  validateFloor,
  floorBody,
  createFloor,
  updateFloor,
  validateRoom,
  roomBody,
  createRoom,
  updateRoom,
  createBedsForRoom,
  validateBed,
  bedBody,
  createBed,
  updateBed,
  MANUAL_BED_STATUSES,
  refreshStructure,
} from '../services/structure';

const showErrors = (e) => {
  const list = Object.values(e);
  if (list.length) Alert.alert('Please fix these fields', `• ${list.join('\n• ')}`);
  return list.length === 0;
};

// ---------- Floor ----------
// `floor` set = edit; otherwise creates a floor in `buildingId` with `suggestedNumber`.
export function FloorSheet({ visible, onClose, buildingId, floor, suggestedNumber = 0 }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: '', number: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!visible) return;
    setErrors({});
    setForm(floor ? { name: floor.name, number: String(floor.number) } : { name: '', number: String(suggestedNumber) });
  }, [visible, floor, suggestedNumber]);

  const mutation = useMutation({
    mutationFn: () => (floor ? updateFloor(floor.id, floorBody(form)) : createFloor(floorBody(form, buildingId))),
    onSuccess: () => {
      refreshStructure(queryClient);
      onClose();
    },
    onError: (err) => Alert.alert('Could not save floor', apiErrorMessage(err)),
  });

  const submit = () => {
    const e = validateFloor(form);
    setErrors(e);
    if (showErrors(e)) mutation.mutate();
  };

  return (
    <FormSheet
      visible={visible}
      title={floor ? 'Edit Floor' : 'Add Floor'}
      onClose={onClose}
      onSubmit={submit}
      submitting={mutation.isPending}
      submitLabel={floor ? 'Save' : 'Add Floor'}
    >
      <SheetField label="Floor name" required value={form.name} onChangeText={(t) => setForm((f) => ({ ...f, name: t }))} error={errors.name} placeholder="e.g. Ground Floor" autoCapitalize="words" />
      <SheetField
        label="Floor number"
        required
        value={form.number}
        onChangeText={(t) => setForm((f) => ({ ...f, number: t.replace(/\D/g, '') }))}
        error={errors.number}
        keyboardType="number-pad"
        placeholder="0 for ground floor"
      />
    </FormSheet>
  );
}

// ---------- Room ----------
// `room` set = edit; otherwise creates a room on `floorId` and, optionally, its beds.
export function RoomSheet({ visible, onClose, floorId, room }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: '', number: '', type: '', capacity: '1', rentAmount: '', amenities: '' });
  const [createBeds, setCreateBeds] = useState(true);
  const [errors, setErrors] = useState({});
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!visible) return;
    setErrors({});
    setCreateBeds(true);
    setForm(
      room
        ? {
            name: room.name || '',
            number: room.number || '',
            type: room.type || '',
            capacity: String(room.capacity || 1),
            rentAmount: Number(room.rentAmount) ? String(Number(room.rentAmount)) : '',
            amenities: Array.isArray(room.amenities) ? room.amenities.filter((a) => typeof a === 'string').join(', ') : '',
          }
        : { name: '', number: '', type: '', capacity: '1', rentAmount: '', amenities: '' }
    );
  }, [visible, room]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (room) return { saved: await updateRoom(room.id, roomBody(form)), failedBeds: [] };
      const saved = await createRoom(roomBody(form, floorId));
      const failedBeds = createBeds ? await createBedsForRoom(saved, saved.capacity) : [];
      return { saved, failedBeds };
    },
    onSuccess: ({ failedBeds }) => {
      refreshStructure(queryClient);
      onClose();
      if (failedBeds.length) Alert.alert('Room added', `These beds could not be created: ${failedBeds.join(', ')}. Add them from the room.`);
    },
    onError: (err) => Alert.alert('Could not save room', apiErrorMessage(err)),
  });

  const submit = () => {
    const e = validateRoom(form);
    setErrors(e);
    if (showErrors(e)) mutation.mutate();
  };

  return (
    <FormSheet
      visible={visible}
      title={room ? 'Edit Room' : 'Add Room'}
      onClose={onClose}
      onSubmit={submit}
      submitting={mutation.isPending}
      submitLabel={room ? 'Save' : 'Add Room'}
    >
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <SheetField label="Room number" required value={form.number} onChangeText={(t) => set('number')(t.toUpperCase())} error={errors.number} autoCapitalize="characters" placeholder="e.g. 101" />
        </View>
        <View style={{ flex: 1.4 }}>
          <SheetField label="Room name" required value={form.name} onChangeText={set('name')} error={errors.name} placeholder="e.g. Room 101" />
        </View>
      </View>
      <SheetField label="Type" value={form.type} onChangeText={set('type')} placeholder="e.g. AC Double Sharing" />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <SheetField label="Capacity (beds)" required value={form.capacity} onChangeText={(t) => set('capacity')(t.replace(/\D/g, ''))} error={errors.capacity} keyboardType="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <SheetField label="Rent per bed (₹)" value={form.rentAmount} onChangeText={(t) => set('rentAmount')(t.replace(/[^\d.]/g, ''))} error={errors.rentAmount} keyboardType="numeric" />
        </View>
      </View>
      <SheetField label="Amenities" value={form.amenities} onChangeText={set('amenities')} placeholder="Comma separated, e.g. AC, Attached bath" />
      {!room ? (
        <TouchableOpacity
          onPress={() => setCreateBeds((v) => !v)}
          style={[styles.toggle, { borderColor: createBeds ? colors.primary : colors.border, backgroundColor: createBeds ? colors.primarySoft : 'transparent' }]}
        >
          <Text style={{ color: colors.textPrimary, fontWeight: '700', flex: 1 }}>
            Also create {parseInt(form.capacity, 10) || 0} bed(s) B1…B{parseInt(form.capacity, 10) || 0}
          </Text>
          <Text style={{ color: createBeds ? colors.primary : colors.textMuted, fontWeight: '800' }}>{createBeds ? 'ON' : 'OFF'}</Text>
        </TouchableOpacity>
      ) : null}
    </FormSheet>
  );
}

// ---------- Bed ----------
// `bed` set = edit; otherwise creates a bed in `roomId` with the room's rent as default.
export function BedSheet({ visible, onClose, roomId, bed, defaultRent = 0, suggestedLabel = '' }) {
  const queryClient = useQueryClient();
  const occupied = bed && (bed.status === 'OCCUPIED' || bed.residents?.length > 0);
  const [form, setForm] = useState({ label: '', rentAmount: '', status: 'AVAILABLE' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!visible) return;
    setErrors({});
    setForm(
      bed
        ? { label: bed.label, rentAmount: Number(bed.rentAmount) ? String(Number(bed.rentAmount)) : '', status: bed.status }
        : { label: suggestedLabel, rentAmount: Number(defaultRent) ? String(Number(defaultRent)) : '', status: 'AVAILABLE' }
    );
  }, [visible, bed, defaultRent, suggestedLabel]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!bed) return createBed(bedBody(form, roomId));
      // An occupied bed keeps its status; only label and rent change.
      const body = bedBody(occupied ? { ...form, status: undefined } : form);
      return updateBed(bed.id, body);
    },
    onSuccess: () => {
      refreshStructure(queryClient);
      onClose();
    },
    onError: (err) => Alert.alert('Could not save bed', apiErrorMessage(err)),
  });

  const submit = () => {
    const e = validateBed(form);
    setErrors(e);
    if (showErrors(e)) mutation.mutate();
  };

  return (
    <FormSheet
      visible={visible}
      title={bed ? `Edit Bed ${bed.label}` : 'Add Bed'}
      onClose={onClose}
      onSubmit={submit}
      submitting={mutation.isPending}
      submitLabel={bed ? 'Save' : 'Add Bed'}
    >
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <SheetField label="Label" required value={form.label} onChangeText={(t) => setForm((f) => ({ ...f, label: t.toUpperCase() }))} error={errors.label} autoCapitalize="characters" placeholder="e.g. B1" />
        </View>
        <View style={{ flex: 1 }}>
          <SheetField label="Monthly rent (₹)" value={form.rentAmount} onChangeText={(t) => setForm((f) => ({ ...f, rentAmount: t.replace(/[^\d.]/g, '') }))} error={errors.rentAmount} keyboardType="numeric" />
        </View>
      </View>
      {bed && !occupied ? (
        <SheetChips label="Status" options={MANUAL_BED_STATUSES} value={form.status} onChange={(s) => setForm((f) => ({ ...f, status: s }))} />
      ) : null}
      {occupied ? <Text style={styles.note}>This bed is occupied, so its status can't be changed here.</Text> : null}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  toggle: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 6 },
  note: { fontSize: 12, color: '#8A847A', marginBottom: 8 },
});
