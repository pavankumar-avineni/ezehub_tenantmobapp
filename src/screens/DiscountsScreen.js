// C:\ezehub\src\screens\DiscountsScreen.js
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const INITIAL_DISCOUNTS = [
  {
    id: 'd1',
    code: 'STUDENT1000',
    title: 'Semester Early-Bird Waiver',
    value: '₹1,000 OFF',
    desc: 'Applied to first month rent for verified college IDs',
    usedCount: 14,
    active: true,
  },
  {
    id: 'd2',
    code: 'ANNUAL10',
    title: '6-Month Advance Stay',
    value: '10% OFF',
    desc: 'Automatic monthly waiver for 6+ month lock-in agreements',
    usedCount: 8,
    active: true,
  },
  {
    id: 'd3',
    code: 'WELCOME500',
    title: 'Spot Booking Instant Off',
    value: '₹500 OFF',
    desc: 'Valid on same-day token deposit payments',
    usedCount: 21,
    active: false,
  },
];

export default function DiscountsScreen({ navigation }) {
  const { colors } = useTheme();
  const [discounts, setDiscounts] = useState(INITIAL_DISCOUNTS);
  const [modalVisible, setModalVisible] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newValue, setNewValue] = useState('');

  const toggleDiscount = (id) => {
    setDiscounts((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          logAction?.('TOGGLE_DISCOUNT', { id, active: !item.active });
          return { ...item, active: !item.active };
        }
        return item;
      })
    );
  };

  const handleAddDiscount = () => {
    if (!newCode.trim() || !newValue.trim()) return;
    const created = {
      id: `d-${Date.now()}`,
      code: newCode.trim().toUpperCase(),
      title: newTitle.trim() || 'Custom Rent Discount',
      value: newValue.trim(),
      desc: 'Created from EzeHub Owner Console',
      usedCount: 0,
      active: true,
    };
    setDiscounts([created, ...discounts]);
    logAction?.('CREATE_DISCOUNT', created);
    setNewCode('');
    setNewTitle('');
    setNewValue('');
    setModalVisible(false);
  };

  const activeCount = discounts.filter((d) => d.active).length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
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

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <RevealCard isHero>
          <View style={[styles.summaryCard, { backgroundColor: colors.heroStart }]}>
            <View>
              <Text style={[styles.summaryLabel, { color: colors.primary }]}>ACTIVE WAIVER RULES</Text>
              <Text style={styles.summaryValue}>{activeCount} Active Rules</Text>
              <Text style={styles.summarySub}>₹14,500 total waived across 22 beds this month</Text>
            </View>
            <Text style={{ fontSize: 28 }}>🎟️</Text>
          </View>
        </RevealCard>

        {discounts.map((item, idx) => (
          <RevealCard key={item.id} delay={80 + idx * 60}>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardTop}>
                <View style={[styles.codePill, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                  <Text style={[styles.codeText, { color: colors.primary }]}>{item.code}</Text>
                </View>
                <Switch
                  value={item.active}
                  onValueChange={() => toggleDiscount(item.id)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Text style={[styles.discountValue, { color: colors.textPrimary }]}>{item.value}</Text>
              <Text style={[styles.discountTitle, { color: colors.textPrimary }]}>{item.title}</Text>
              <Text style={[styles.discountDesc, { color: colors.textSecondary }]}>{item.desc}</Text>

              <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                <Text style={[styles.usedText, { color: colors.textSecondary }]}>
                  Redeemed {item.usedCount} times
                </Text>
                <StatusBadge label={item.active ? 'ACTIVE' : 'INACTIVE'} theme={colors} />
              </View>
            </View>
          </RevealCard>
        ))}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>New Discount Rule</Text>
            <TextInput
              placeholder="Coupon Code (e.g. FESTIVE1000)"
              placeholderTextColor={colors.textSecondary}
              value={newCode}
              onChangeText={setNewCode}
              autoCapitalize="characters"
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />
            <TextInput
              placeholder="Offer Title (e.g. Pongal Move-In Offer)"
              placeholderTextColor={colors.textSecondary}
              value={newTitle}
              onChangeText={setNewTitle}
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />
            <TextInput
              placeholder="Discount Value (e.g. ₹1,000 OFF or 15% OFF)"
              placeholderTextColor={colors.textSecondary}
              value={newValue}
              onChangeText={setNewValue}
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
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
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: '#090D16', fontWeight: '800' }}>Create Rule</Text>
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
  addBtnText: { color: '#090D16', fontSize: 12, fontWeight: '800' },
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
  summarySub: { fontSize: 12, color: '#CBD5E1', marginTop: 3 },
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