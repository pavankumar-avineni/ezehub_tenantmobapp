// C:\ezehub\src\screens\VisitorsScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const INITIAL_VISITORS = [
  { id: 'v1', name: 'Suresh (Swiggy)', purpose: '🍔 Food Delivery • Room 204', time: '8:12 PM', status: 'CHECKED_IN' },
  { id: 'v2', name: 'Meenakshi Sundaram', purpose: '👪 Parent Visit • Room 102', time: '6:45 PM', status: 'OTP_SENT' },
  { id: 'v3', name: 'ACT Fibernet Tech', purpose: '📡 Wi-Fi Maintenance • Floor 2', time: '4:30 PM', status: 'VERIFIED' },
];

export default function VisitorsScreen() {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [visitors, setVisitors] = useState(INITIAL_VISITORS);
  const [modalVisible, setModalVisible] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorPurpose, setVisitorPurpose] = useState('');

  const filtered = visitors.filter(
    (v) =>
      v.name.toLowerCase().includes(search.toLowerCase()) ||
      v.purpose.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreatePass = () => {
    if (!visitorName.trim()) return;
    const entry = {
      id: `v-${Date.now()}`,
      name: visitorName.trim(),
      purpose: visitorPurpose.trim() || '🪪 Guest Pass • Main Gate',
      time: 'Just now',
      status: 'OTP_SENT',
    };
    setVisitors([entry, ...visitors]);
    logAction?.('CREATE_VISITOR_PASS', entry);
    setVisitorName('');
    setVisitorPurpose('');
    setModalVisible(false);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>🪪 Visitor Gate Log</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Live entry passes & OTP verification
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={[styles.passBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.passBtnText}>+ Pass</Text>
        </TouchableOpacity>
      </View>

      {/* Unclipped Android Search Input */}
      <View style={styles.searchWrap}>
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search visitor, room or delivery..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={{ color: colors.textSecondary, fontWeight: '700', paddingHorizontal: 4 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {filtered.map((v, idx) => (
          <RevealCard key={v.id} delay={idx * 55}>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.visitorName, { color: colors.textPrimary }]}>{v.name}</Text>
                <Text style={[styles.visitorPurpose, { color: colors.textSecondary }]}>{v.purpose}</Text>
                <Text style={[styles.visitorTime, { color: colors.textSecondary }]}>Logged: {v.time}</Text>
              </View>
              <StatusBadge label={v.status.replace('_', ' ')} theme={colors} />
            </View>
          </RevealCard>
        ))}
      </ScrollView>

      {/* New Visitor Pass Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Issue Visitor Pass</Text>
            <TextInput
              placeholder="Visitor Name (e.g. Ramesh / Zomato)"
              placeholderTextColor={colors.textSecondary}
              value={visitorName}
              onChangeText={setVisitorName}
              style={[styles.modalInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <TextInput
              placeholder="Purpose & Room (e.g. Parent Visit • Room 204)"
              placeholderTextColor={colors.textSecondary}
              value={visitorPurpose}
              onChangeText={setVisitorPurpose}
              style={[styles.modalInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={[styles.modalBtn, { borderWidth: 1, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreatePass}
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: '#090D16', fontWeight: '800' }}>Send OTP Pass</Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: { fontSize: 21, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { fontSize: 12, marginTop: 2 },
  passBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14 },
  passBtnText: { color: '#090D16', fontSize: 12, fontWeight: '800' },
  searchWrap: { paddingHorizontal: 16, marginBottom: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  searchIcon: { fontSize: 15, marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
    includeFontPadding: false,
  },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    marginBottom: 10,
  },
  visitorName: { fontSize: 15, fontWeight: '700' },
  visitorPurpose: { fontSize: 12, marginTop: 3 },
  visitorTime: { fontSize: 11, marginTop: 4 },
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
  modalTitle: { fontSize: 18, fontWeight: '800' },
  modalInput: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  modalBtn: { flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});