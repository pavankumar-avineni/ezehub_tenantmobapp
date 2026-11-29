import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import { SheetField, SheetChips } from '../components/FormSheet';
import { apiErrorMessage } from '../utils/format';
import {
  buildingBody,
  buildingUpdateBody,
  validateBuilding,
  createBuilding,
  updateBuilding,
  refreshStructure,
} from '../services/structure';

const EMPTY = { buildingTypeId: '', name: '', code: '', address: '', city: '', state: '', pincode: '', amenities: '' };

// Add a building (no params) or edit one (route.params.buildingId).
export default function BuildingFormScreen({ navigation, route }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const buildingId = route?.params?.buildingId;
  const isEdit = Boolean(buildingId);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const prefilled = useRef(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Edit Building' : 'Add Building' });
  }, [isEdit, navigation]);

  const typesQ = useQuery({
    queryKey: ['building-types'],
    queryFn: async () => (await api.get('/tenant/building-types')).data.data || [],
  });
  const types = typesQ.data || [];

  const existingQ = useQuery({
    queryKey: ['building-stats', buildingId],
    queryFn: async () => (await api.get(`/tenant/buildings/${buildingId}/stats`)).data.data,
    enabled: isEdit,
  });

  useEffect(() => {
    const b = existingQ.data;
    if (!b || prefilled.current) return;
    prefilled.current = true;
    const amenities = Array.isArray(b.amenities) ? b.amenities.filter((a) => typeof a === 'string') : [];
    setForm({
      buildingTypeId: b.buildingTypeId || '',
      name: b.name || '',
      code: b.code || '',
      address: b.address || '',
      city: b.city || '',
      state: b.state || '',
      pincode: b.pincode || '',
      amenities: amenities.join(', '),
    });
  }, [existingQ.data]);

  // New building: preselect the only type when there is just one.
  useEffect(() => {
    if (!isEdit && !form.buildingTypeId && types.length === 1) set('buildingTypeId')(types[0].id);
  }, [isEdit, types, form.buildingTypeId]);

  const saveMutation = useMutation({
    mutationFn: async () => (isEdit ? updateBuilding(buildingId, buildingUpdateBody(form)) : createBuilding(buildingBody(form))),
    onSuccess: (saved) => {
      refreshStructure(queryClient);
      Alert.alert(isEdit ? 'Building updated' : 'Building added', `${saved.name} was saved.`, [
        {
          text: 'OK',
          // Returns to the Buildings screen already in the stack, with this building selected.
          onPress: () => navigation.navigate('Buildings', { buildingId: saved.id }),
        },
      ]);
    },
    onError: (err) => Alert.alert('Could not save building', apiErrorMessage(err)),
  });

  const submit = () => {
    const e = validateBuilding(form);
    setErrors(e);
    if (Object.keys(e).length) {
      Alert.alert('Please fix these fields', `• ${Object.values(e).join('\n• ')}`);
      return;
    }
    saveMutation.mutate();
  };

  if (isEdit && existingQ.isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (isEdit && existingQ.isError) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.danger }}>{apiErrorMessage(existingQ.error)}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {typesQ.isLoading ? (
          <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start', marginBottom: 12 }} />
        ) : typesQ.isError ? (
          <Text style={{ color: colors.danger, marginBottom: 12 }}>{apiErrorMessage(typesQ.error)}</Text>
        ) : (
          <SheetChips
            label="Building type"
            required
            options={types}
            value={form.buildingTypeId}
            onChange={set('buildingTypeId')}
            error={errors.buildingTypeId}
          />
        )}
        <SheetField label="Building name" required value={form.name} onChangeText={set('name')} error={errors.name} autoCapitalize="words" />
        <SheetField
          label="Code"
          required
          value={form.code}
          onChangeText={(t) => set('code')(t.toUpperCase())}
          error={errors.code}
          autoCapitalize="characters"
          placeholder="Short unique code, e.g. BLK-A"
        />
        <SheetField label="Address" required value={form.address} onChangeText={set('address')} error={errors.address} multiline />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <SheetField label="City" value={form.city} onChangeText={set('city')} autoCapitalize="words" />
          </View>
          <View style={{ flex: 1 }}>
            <SheetField label="State" value={form.state} onChangeText={set('state')} autoCapitalize="words" />
          </View>
        </View>
        <SheetField
          label="Pincode"
          value={form.pincode}
          onChangeText={(t) => set('pincode')(t.replace(/\D/g, '').slice(0, 6))}
          error={errors.pincode}
          keyboardType="number-pad"
        />
        <SheetField
          label="Amenities"
          value={form.amenities}
          onChangeText={set('amenities')}
          placeholder="Comma separated, e.g. Wi-Fi, Power backup, CCTV"
        />
      </View>

      <TouchableOpacity
        style={[styles.submit, { backgroundColor: colors.primary, opacity: saveMutation.isPending ? 0.7 : 1 }]}
        onPress={submit}
        disabled={saveMutation.isPending}
      >
        {saveMutation.isPending ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Ionicons name="checkmark-circle-outline" size={20} color={colors.onPrimary} />
        )}
        <Text style={[styles.submitText, { color: colors.onPrimary }]}>
          {saveMutation.isPending ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Building'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16 },
  row: { flexDirection: 'row', gap: 10 },
  submit: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, height: 52, marginTop: 18 },
  submitText: { fontSize: 15, fontWeight: '800' },
});
