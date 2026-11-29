import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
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
import { apiErrorMessage, formatDate, formatINR, humanize, toNumber } from '../utils/format';

const DISCOUNT_TYPES = ['FLAT', 'PERCENTAGE'];

const valueLabel = (d) =>
  d.type === 'PERCENTAGE' ? `${toNumber(d.value)}% OFF` : `${formatINR(d.value)} OFF`;

export default function DiscountsScreen({ navigation }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('FLAT');
  const [newValue, setNewValue] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const listQ = useQuery({
    queryKey: ['discounts'],
    queryFn: async () => (await api.get('/tenant/discounts', { params: { limit: 100 } })).data,
  });
  const discounts = listQ.data?.data || [];

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }) => (await api.put(`/tenant/discounts/${id}`, { isActive })).data,
    onSuccess: (_res, vars) => {
      logAction?.('TOGGLE_DISCOUNT', vars);
      queryClient.invalidateQueries({ queryKey: ['discounts'] });
    },
    onError: (err) => Alert.alert('Update failed', apiErrorMessage(err)),
  });

  const createMutation = useMutation({
    mutationFn: async (body) => (await api.post('/tenant/discounts', body)).data,
    onSuccess: (res) => {
      logAction?.('CREATE_DISCOUNT', { id: res?.data?.id });
      queryClient.invalidateQueries({ queryKey: ['discounts'] });
      setNewName('');
      setNewValue('');
      setNewDescription('');
      setNewType('FLAT');
      setModalVisible(false);
    },
    onError: (err) => Alert.alert('Create failed', apiErrorMessage(err)),
  });

  const handleAddDiscount = () => {
    const value = Number(newValue);
    if (!newName.trim()) return Alert.alert('Missing name', 'Enter a name for the discount.');
    if (!Number.isFinite(value) || value <= 0) return Alert.alert('Invalid value', 'Enter a value greater than 0.');
    if (newType === 'PERCENTAGE' && value > 100) return Alert.alert('Invalid value', 'A percentage cannot exceed 100.');
    const body = {
      name: newName.trim(),
      type: newType,
      value,
      startDate: new Date().toISOString(),
    };
    if (newDescription.trim()) body.description = newDescription.trim();
    createMutation.mutate(body);
  };

  const activeCount = discounts.filter((d) => d.isActive).length;
  const totalUsage = discounts.reduce((sum, d) => sum + toNumber(d.usageCount), 0);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => goBackSafe(navigation)}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>🏷️ Discounts & Waivers</Text>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={listQ.isRefetching} onRefresh={() => listQ.refetch()} tintColor={colors.primary} />}
      >
        {listQ.isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : listQ.isError ? (
          <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(listQ.error)}</Text>
        ) : (
          <>
            <RevealCard isHero>
              <View style={[styles.summaryCard, { backgroundColor: colors.heroStart }]}>
                <View>
                  <Text style={[styles.summaryLabel, { color: colors.primary }]}>ACTIVE WAIVER RULES</Text>
                  <Text style={styles.summaryValue}>{activeCount} of {discounts.length} Active</Text>
                  <Text style={styles.summarySub}>Redeemed {totalUsage} times in total</Text>
                </View>
                <Text style={{ fontSize: 28 }}>🎟️</Text>
              </View>
            </RevealCard>

            {discounts.length === 0 ? (
              <Text style={[styles.message, { color: colors.textSecondary }]}>No discounts yet. Tap “+ New” to create one.</Text>
            ) : null}

            {discounts.map((item, idx) => (
              <RevealCard key={item.id} delay={80 + idx * 60}>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.cardTop}>
                    <View style={[styles.codePill, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                      <Text style={[styles.codeText, { color: colors.primary }]}>{humanize(item.category)}</Text>
                    </View>
                    <Switch
                      value={item.isActive}
                      disabled={toggleMutation.isPending}
                      onValueChange={(v) => toggleMutation.mutate({ id: item.id, isActive: v })}
                      trackColor={{ false: colors.border, true: colors.primary }}
                      thumbColor="#FFFFFF"
                    />
                  </View>

                  <Text style={[styles.discountValue, { color: colors.textPrimary }]}>{valueLabel(item)}</Text>
                  <Text style={[styles.discountTitle, { color: colors.textPrimary }]}>{item.name}</Text>
                  {item.description ? (
                    <Text style={[styles.discountDesc, { color: colors.textSecondary }]}>{item.description}</Text>
                  ) : null}
                  <Text style={[styles.discountDesc, { color: colors.textSecondary }]}>
                    {formatDate(item.startDate)}{item.endDate ? ` – ${formatDate(item.endDate)}` : ' onwards'}
                  </Text>

                  <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                    <Text style={[styles.usedText, { color: colors.textSecondary }]}>
                      Redeemed {item.usageCount}{item.maxUsage ? ` / ${item.maxUsage}` : ''} times
                    </Text>
                    <StatusBadge label={item.isActive ? 'ACTIVE' : 'INACTIVE'} theme={colors} />
                  </View>
                </View>
              </RevealCard>
            ))}
          </>
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>New Discount Rule</Text>
            <TextInput
              placeholder="Discount name"
              placeholderTextColor={colors.textSecondary}
              value={newName}
              onChangeText={setNewName}
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <View style={styles.typeRow}>
              {DISCOUNT_TYPES.map((t) => {
                const active = newType === t;
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setNewType(t)}
                    style={[
                      styles.typePill,
                      { backgroundColor: active ? colors.primary : colors.background, borderColor: active ? colors.primary : colors.border },
                    ]}
                  >
                    <Text style={{ color: active ? '#0A0A0A' : colors.textPrimary, fontWeight: '700' }}>
                      {t === 'FLAT' ? '₹ Flat amount' : '% Percentage'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              placeholder={newType === 'FLAT' ? 'Amount in ₹' : 'Percentage'}
              placeholderTextColor={colors.textSecondary}
              value={newValue}
              onChangeText={setNewValue}
              keyboardType="numeric"
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <TextInput
              placeholder="Description (optional)"
              placeholderTextColor={colors.textSecondary}
              value={newDescription}
              onChangeText={setNewDescription}
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={[styles.cancelBtn, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleAddDiscount}
                disabled={createMutation.isPending}
                style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: createMutation.isPending ? 0.6 : 1 }]}
              >
                <Text style={{ color: '#0A0A0A', fontWeight: '800' }}>
                  {createMutation.isPending ? 'Saving...' : 'Create Rule'}
                </Text>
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
  addBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  addBtnText: { color: '#0A0A0A', fontSize: 12, fontWeight: '800' },
  message: { textAlign: 'center', marginTop: 24, fontSize: 13, paddingHorizontal: 24 },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  summaryCard: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  summaryValue: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginTop: 4 },
  summarySub: { fontSize: 12, color: '#D6D3D1', marginTop: 3 },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  codePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  codeText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  discountValue: { fontSize: 22, fontWeight: '800', marginTop: 10 },
  discountTitle: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  discountDesc: { fontSize: 12, marginTop: 3, lineHeight: 17 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  usedText: { fontSize: 12, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  input: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typePill: { flex: 1, height: 42, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
