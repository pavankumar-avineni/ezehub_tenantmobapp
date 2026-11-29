import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { goBackSafe } from '../navigation/goBack';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';
import { apiErrorMessage } from '../utils/format';

// Index matches the backend's dayOfWeek (0 = Sunday) and the keys of GET /tenant/menu/:buildingId.
const DAYS = [
  { key: 'Sunday', short: 'Sun' },
  { key: 'Monday', short: 'Mon' },
  { key: 'Tuesday', short: 'Tue' },
  { key: 'Wednesday', short: 'Wed' },
  { key: 'Thursday', short: 'Thu' },
  { key: 'Friday', short: 'Fri' },
  { key: 'Saturday', short: 'Sat' },
];

// Backend MealType enum, in serving order.
const MEALS = [
  { type: 'BREAKFAST', emoji: '🌅', label: 'Breakfast' },
  { type: 'LUNCH', emoji: '☀️', label: 'Lunch' },
  { type: 'SNACKS', emoji: '☕', label: 'Snacks' },
  { type: 'DINNER', emoji: '🌙', label: 'Dinner' },
];

export default function FoodMenuScreen({ navigation }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [buildingId, setBuildingId] = useState(null);
  const [dayIndex, setDayIndex] = useState(new Date().getDay());
  const [editingMeal, setEditingMeal] = useState(null);
  const [draftText, setDraftText] = useState('');

  const buildingsQ = useQuery({
    queryKey: ['buildings-list'],
    queryFn: async () => (await api.get('/tenant/buildings', { params: { limit: 100 } })).data,
  });
  const buildings = buildingsQ.data?.data || [];

  useEffect(() => {
    if (!buildingId && buildings.length) setBuildingId(buildings[0].id);
  }, [buildings, buildingId]);

  const menuQ = useQuery({
    queryKey: ['food-menu', buildingId],
    queryFn: async () => (await api.get(`/tenant/menu/${buildingId}`)).data.data,
    enabled: !!buildingId,
  });

  const saveMutation = useMutation({
    mutationFn: async (body) => (await api.post('/tenant/menu', body)).data,
    onSuccess: (_res, body) => {
      logAction?.('UPDATE_FOOD_MENU', { day: body.dayOfWeek, meal: body.mealType });
      queryClient.invalidateQueries({ queryKey: ['food-menu', buildingId] });
      setEditingMeal(null);
    },
    onError: (err) => Alert.alert('Save failed', apiErrorMessage(err)),
  });

  const dayRows = menuQ.data?.[DAYS[dayIndex].key] || [];
  const itemsFor = (mealType) => {
    const row = dayRows.find((m) => m.mealType === mealType);
    return Array.isArray(row?.items) ? row.items : [];
  };

  const openEditor = (mealType) => {
    setEditingMeal(mealType);
    setDraftText(itemsFor(mealType).join(', '));
  };

  const saveMeal = () => {
    if (!editingMeal) return;
    const items = draftText.split(',').map((s) => s.trim()).filter(Boolean);
    if (!items.length) return Alert.alert('No items', 'Enter at least one dish, separated by commas.');
    saveMutation.mutate({ buildingId, dayOfWeek: dayIndex, mealType: editingMeal, items });
  };

  const editingLabel = MEALS.find((m) => m.type === editingMeal)?.label || '';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => goBackSafe(navigation)}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>🍛 Weekly Food Menu</Text>
        <View style={{ width: 38 }} />
      </View>

      {buildingsQ.isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : buildingsQ.isError ? (
        <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(buildingsQ.error)}</Text>
      ) : buildings.length === 0 ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>No buildings added yet.</Text>
      ) : (
        <>
          {buildings.length > 1 ? (
            <View style={styles.dayStrip}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayScroll}>
                {buildings.map((b) => {
                  const active = b.id === buildingId;
                  return (
                    <TouchableOpacity
                      key={b.id}
                      onPress={() => setBuildingId(b.id)}
                      style={[
                        styles.dayPill,
                        { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border },
                      ]}
                    >
                      <Text style={[styles.dayText, { color: active ? '#0A0A0A' : colors.textPrimary }]}>{b.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          <View style={styles.dayStrip}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayScroll}>
              {DAYS.map((day, idx) => {
                const active = idx === dayIndex;
                return (
                  <TouchableOpacity
                    key={day.key}
                    onPress={() => setDayIndex(idx)}
                    style={[
                      styles.dayPill,
                      { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border },
                    ]}
                  >
                    <Text style={[styles.dayText, { color: active ? '#0A0A0A' : colors.textPrimary }]}>{day.short}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={menuQ.isRefetching} onRefresh={() => menuQ.refetch()} tintColor={colors.primary} />}
          >
            {menuQ.isLoading ? (
              <ActivityIndicator style={{ marginTop: 24 }} color={colors.primary} />
            ) : menuQ.isError ? (
              <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(menuQ.error)}</Text>
            ) : (
              MEALS.map((meal, idx) => {
                const items = itemsFor(meal.type);
                return (
                  <RevealCard key={`${dayIndex}-${meal.type}`} delay={idx * 65}>
                    <View style={[styles.mealCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <View style={styles.mealTop}>
                        <View style={styles.mealTitleRow}>
                          <Text style={{ fontSize: 22 }}>{meal.emoji}</Text>
                          <Text style={[styles.mealLabel, { color: colors.textPrimary }]}>{meal.label}</Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => openEditor(meal.type)}
                          style={[styles.editChip, { backgroundColor: colors.surfaceElevated }]}
                        >
                          <Text style={[styles.editText, { color: colors.primary }]}>{items.length ? 'Edit' : 'Add'}</Text>
                        </TouchableOpacity>
                      </View>

                      <Text style={[styles.dishText, { color: items.length ? colors.textPrimary : colors.textSecondary }]}>
                        {items.length ? items.join(', ') : 'Not set'}
                      </Text>
                      {items.length ? (
                        <View style={{ marginTop: 10 }}>
                          <StatusBadge label="PUBLISHED TO TENANTS" variant="success" theme={colors} />
                        </View>
                      ) : null}
                    </View>
                  </RevealCard>
                );
              })
            )}
          </ScrollView>
        </>
      )}

      <Modal visible={Boolean(editingMeal)} transparent animationType="fade" onRequestClose={() => setEditingMeal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {DAYS[dayIndex].key} {editingLabel}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Separate dishes with commas.</Text>
            <TextInput
              value={draftText}
              onChangeText={setDraftText}
              multiline
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setEditingMeal(null)}
                style={[styles.btn, { borderWidth: 1, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={saveMeal}
                disabled={saveMutation.isPending}
                style={[styles.btn, { backgroundColor: colors.primary, opacity: saveMutation.isPending ? 0.6 : 1 }]}
              >
                <Text style={{ color: '#0A0A0A', fontWeight: '800' }}>{saveMutation.isPending ? 'Saving...' : 'Save Menu'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  dayStrip: { paddingBottom: 12 },
  dayScroll: { paddingHorizontal: 16, gap: 8 },
  dayPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  dayText: { fontSize: 13, fontWeight: '800' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  mealCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  mealTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mealTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mealLabel: { fontSize: 15, fontWeight: '800' },
  editChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  editText: { fontSize: 12, fontWeight: '800' },
  dishText: { fontSize: 14, fontWeight: '600', marginTop: 12, lineHeight: 20 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  input: {
    minHeight: 80,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
