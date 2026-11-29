import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';
import { apiErrorMessage, formatDate, formatTime, humanize } from '../utils/format';
import { goHome } from '../navigation/goBack';

export default function VisitorsScreen({ navigation }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [buildingId, setBuildingId] = useState(null);
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorPurpose, setVisitorPurpose] = useState('');
  const [hostName, setHostName] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const visitorsQ = useQuery({
    queryKey: ['visitors', debouncedSearch],
    queryFn: async () =>
      (await api.get('/tenant/visitors', { params: { limit: 50, ...(debouncedSearch ? { search: debouncedSearch } : {}) } })).data,
  });
  const visitors = visitorsQ.data?.data || [];

  const buildingsQ = useQuery({
    queryKey: ['buildings-list'],
    queryFn: async () => (await api.get('/tenant/buildings', { params: { limit: 100 } })).data,
    enabled: modalVisible,
  });
  const buildings = buildingsQ.data?.data || [];

  useEffect(() => {
    if (modalVisible && !buildingId && buildings.length) setBuildingId(buildings[0].id);
  }, [modalVisible, buildings, buildingId]);

  const createMutation = useMutation({
    mutationFn: async (body) => (await api.post('/tenant/visitors', body)).data,
    onSuccess: (res) => {
      logAction?.('CREATE_VISITOR_PASS', { id: res?.data?.id });
      queryClient.invalidateQueries({ queryKey: ['visitors'] });
      setVisitorName('');
      setVisitorPhone('');
      setVisitorPurpose('');
      setHostName('');
      setModalVisible(false);
    },
    onError: (err) => Alert.alert('Could not create pass', apiErrorMessage(err)),
  });

  const handleCreatePass = () => {
    if (!buildingId) return Alert.alert('Select building', 'Choose the building the visitor is entering.');
    if (visitorName.trim().length < 2) return Alert.alert('Invalid name', 'Enter the visitor name.');
    if (visitorPhone.trim().length < 10) return Alert.alert('Invalid phone', 'Enter a 10-digit phone number.');
    if (visitorPurpose.trim().length < 3) return Alert.alert('Invalid purpose', 'Enter the purpose of the visit.');
    const body = {
      buildingId,
      name: visitorName.trim(),
      phone: visitorPhone.trim(),
      purpose: visitorPurpose.trim(),
    };
    if (hostName.trim()) body.hostName = hostName.trim();
    createMutation.mutate(body);
  };

  const inputStyle = [styles.modalInput, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => goHome(navigation)}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, marginHorizontal: 12 }}>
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

      <View style={styles.searchWrap}>
        <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search visitor name or phone..."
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

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={visitorsQ.isRefetching} onRefresh={() => visitorsQ.refetch()} tintColor={colors.primary} />}
      >
        {visitorsQ.isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : visitorsQ.isError ? (
          <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(visitorsQ.error)}</Text>
        ) : visitors.length === 0 ? (
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {debouncedSearch ? 'No visitors match your search.' : 'No visitors logged yet.'}
          </Text>
        ) : (
          visitors.map((v, idx) => {
            const when = v.checkInAt || v.createdAt;
            const details = [v.purpose, v.building?.name, v.hostName ? `Host: ${v.hostName}` : null].filter(Boolean).join(' • ');
            return (
              <RevealCard key={v.id} delay={idx * 55}>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.visitorName, { color: colors.textPrimary }]}>{v.name}</Text>
                    <Text style={[styles.visitorPurpose, { color: colors.textSecondary }]}>{details}</Text>
                    <Text style={[styles.visitorTime, { color: colors.textSecondary }]}>
                      {v.phone} • {formatDate(when)} {formatTime(when)}
                    </Text>
                  </View>
                  <StatusBadge label={humanize(v.status)} theme={colors} />
                </View>
              </RevealCard>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Issue Visitor Pass</Text>

            {buildingsQ.isLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : buildingsQ.isError ? (
              <Text style={{ color: colors.danger }}>{apiErrorMessage(buildingsQ.error)}</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {buildings.map((b) => {
                  const active = b.id === buildingId;
                  return (
                    <TouchableOpacity
                      key={b.id}
                      onPress={() => setBuildingId(b.id)}
                      style={[
                        styles.buildingPill,
                        { backgroundColor: active ? colors.primary : colors.background, borderColor: active ? colors.primary : colors.border },
                      ]}
                    >
                      <Text style={{ color: active ? '#0A0A0A' : colors.textPrimary, fontWeight: '700', fontSize: 12 }}>{b.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            <TextInput placeholder="Visitor name" placeholderTextColor={colors.textSecondary} value={visitorName} onChangeText={setVisitorName} style={inputStyle} />
            <TextInput
              placeholder="Visitor phone"
              placeholderTextColor={colors.textSecondary}
              value={visitorPhone}
              onChangeText={setVisitorPhone}
              keyboardType="phone-pad"
              maxLength={10}
              style={inputStyle}
            />
            <TextInput placeholder="Purpose of visit" placeholderTextColor={colors.textSecondary} value={visitorPurpose} onChangeText={setVisitorPurpose} style={inputStyle} />
            <TextInput placeholder="Host / resident name (optional)" placeholderTextColor={colors.textSecondary} value={hostName} onChangeText={setHostName} style={inputStyle} />

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={[styles.modalBtn, { borderWidth: 1, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreatePass}
                disabled={createMutation.isPending}
                style={[styles.modalBtn, { backgroundColor: colors.primary, opacity: createMutation.isPending ? 0.6 : 1 }]}
              >
                <Text style={{ color: '#0A0A0A', fontWeight: '800' }}>{createMutation.isPending ? 'Sending...' : 'Send OTP Pass'}</Text>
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
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 16, fontWeight: '800' },
  title: { fontSize: 21, fontWeight: '800', letterSpacing: -0.3 },
  subtitle: { fontSize: 12, marginTop: 2 },
  passBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14 },
  passBtnText: { color: '#0A0A0A', fontSize: 12, fontWeight: '800' },
  message: { textAlign: 'center', marginTop: 24, fontSize: 13, paddingHorizontal: 24 },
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
  buildingPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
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
