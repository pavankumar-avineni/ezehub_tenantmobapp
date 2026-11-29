import { useState, useMemo } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { goBackSafe } from '../navigation/goBack';
import { StatusBadge } from '../components/StatusBadge';
import { useTheme } from '../theme/ThemeContext';
import { formatDate, formatINR } from '../utils/format';

// Line items on a RentCharge, in the backend's field names.
const CHARGE_LINES = [
  { key: 'rentAmount', label: 'Base Rent' },
  { key: 'electricity', label: 'Electricity' },
  { key: 'water', label: 'Water' },
  { key: 'wifi', label: 'Wi-Fi' },
  { key: 'laundry', label: 'Laundry' },
  { key: 'food', label: 'Food' },
  { key: 'parking', label: 'Parking' },
  { key: 'maintenance', label: 'Maintenance' },
  { key: 'lateFee', label: 'Late Fee' },
];

export default function RentDetailScreen({ route, navigation }) {
  const { id, charge: initialCharge } = route.params;
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [cashAmount, setCashAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');

  // The backend has no single-charge GET, so the charge is re-read from the filtered list.
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['rent-detail', id],
    queryFn: async () => {
      const params = { limit: 100 };
      if (initialCharge?.residentId) params.residentId = initialCharge.residentId;
      if (initialCharge?.month) params.month = initialCharge.month;
      if (initialCharge?.year) params.year = initialCharge.year;
      const list = (await api.get('/tenant/rent/charges', { params })).data.data || [];
      return list.find((c) => c.id === id) || null;
    },
    initialData: initialCharge,
  });

  const residentId = data?.residentId;

  const { data: payments } = useQuery({
    queryKey: ['rent-detail-payments', id],
    queryFn: async () => {
      const list = (await api.get('/tenant/payments', { params: { residentId, limit: 100 } })).data.data || [];
      return list.filter((p) => p.rentChargeId === id);
    },
    enabled: !!residentId,
  });

  const { data: resident } = useQuery({
    queryKey: ['resident', residentId],
    queryFn: async () => (await api.get(`/tenant/residents/${residentId}`)).data.data,
    enabled: !!residentId,
  });

  const markPaidMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/tenant/payments', payload)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rent-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['rent-detail-payments', id] });
      queryClient.invalidateQueries({ queryKey: ['rent-charges'] });
      queryClient.invalidateQueries({ queryKey: ['rent-outstanding'] });
      queryClient.invalidateQueries({ queryKey: ['tenant-dashboard'] });
      Alert.alert('Success', 'Payment recorded.', [
        { text: 'OK', onPress: () => goBackSafe(navigation) },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to record payment');
    },
  });

  const handleMarkPaid = () => {
    const totalAmount = Number(data?.totalAmount || 0);
    const paidAmount = Number(data?.paidAmount || 0);
    const pendingAmount = totalAmount - paidAmount;
    const enteredAmount = cashAmount ? Number(cashAmount) : pendingAmount;

    if (enteredAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    Alert.alert(
      'Confirm Payment',
      `Mark ₹${enteredAmount.toLocaleString('en-IN')} as paid via cash?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            const payload = {
              residentId: data.residentId,
              rentChargeId: data.id,
              amount: enteredAmount,
              method: 'CASH',
            };
            if (paymentNote.trim()) payload.notes = paymentNote.trim();
            markPaidMutation.mutate(payload);
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Rent charge not found</Text>
      </View>
    );
  }

  const totalAmount = Number(data.totalAmount || 0);
  const paidAmount = Number(data.paidAmount || 0);
  const pendingAmount = totalAmount - paidAmount;
  const isPaid = data.status === 'PAID';
  const isOverdue = data.status === 'OVERDUE';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
    >
      {/* Resident Info Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {data.resident?.firstName?.[0]}{data.resident?.lastName?.[0]}
          </Text>
        </View>
        <Text style={styles.residentName}>
          {data.resident?.firstName} {data.resident?.lastName}
        </Text>
        <Text style={styles.residentPhone}>{data.resident?.phone}</Text>
        <StatusBadge status={data.status} />
      </View>

      {/* Rent Period */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Ionicons name="calendar-outline" size={16} color={colors.primary} />
          <Text style={styles.sectionTitle}>Rent Period</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Month/Year</Text>
          <Text style={styles.infoValue}>{data.month}/{data.year}</Text>
        </View>
        {data.dueDate && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Due Date</Text>
            <Text style={[styles.infoValue, isOverdue && { color: colors.danger }]}>
              {new Date(data.dueDate).toLocaleDateString('en-IN')}
            </Text>
          </View>
        )}
      </View>

      {/* Amount Breakdown */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Ionicons name="wallet-outline" size={16} color={colors.primary} />
          <Text style={styles.sectionTitle}>Amount Details</Text>
        </View>

        {CHARGE_LINES.filter((line) => Number(data[line.key]) > 0).map((line) => (
          <View key={line.key} style={styles.infoRow}>
            <Text style={styles.infoLabel}>{line.label}</Text>
            <Text style={styles.infoValue}>{formatINR(data[line.key])}</Text>
          </View>
        ))}
        {Number(data.discount) > 0 && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Discount</Text>
            <Text style={[styles.infoValue, { color: colors.success }]}>-{formatINR(data.discount)}</Text>
          </View>
        )}

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.textPrimary }]}>Total Amount</Text>
          <Text style={[styles.infoValue, { fontWeight: '700', fontSize: 16 }]}>₹{totalAmount.toLocaleString('en-IN')}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.success }]}>Paid</Text>
          <Text style={[styles.infoValue, { color: colors.success }]}>₹{paidAmount.toLocaleString('en-IN')}</Text>
        </View>

        {pendingAmount > 0 && (
          <View style={[styles.pendingBox]}>
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={styles.pendingLabel}>Pending</Text>
            <Text style={styles.pendingAmount}>₹{pendingAmount.toLocaleString('en-IN')}</Text>
          </View>
        )}

        {isPaid && (
          <View style={styles.paidBox}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text style={styles.paidText}>Fully Paid</Text>
          </View>
        )}
      </View>

      {/* Payment History */}
      {payments?.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="receipt-outline" size={16} color={colors.primary} />
            <Text style={styles.sectionTitle}>Payment History</Text>
          </View>
          {payments.map((payment) => (
            <View key={payment.id} style={styles.paymentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.paymentMethod}>
                  {payment.method?.replace(/_/g, ' ')} • {payment.status}
                </Text>
                <Text style={styles.paymentDate}>{formatDate(payment.paidAt || payment.createdAt)}</Text>
                {payment.receiptNumber ? <Text style={styles.paymentNote}>Receipt {payment.receiptNumber}</Text> : null}
                {payment.notes ? <Text style={styles.paymentNote}>{payment.notes}</Text> : null}
              </View>
              <Text style={styles.paymentAmount}>{formatINR(payment.amount)}</Text>
            </View>
          ))}
        </View>
      )}

      {resident?.bed && (
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="bed-outline" size={16} color={colors.primary} />
            <Text style={styles.sectionTitle}>Location</Text>
          </View>
          <Text style={styles.locationText}>
            {[resident.bed.room?.floor?.building?.name, resident.bed.room?.floor?.name, resident.bed.room?.name]
              .filter(Boolean)
              .join(' → ')}{' '}
            ({resident.bed.label})
          </Text>
        </View>
      )}

      {/* Mark as Paid Section (only for unpaid) */}
      {!isPaid && (
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="cash-outline" size={16} color={colors.success} />
            <Text style={[styles.sectionTitle, { color: colors.success }]}>Record Cash Payment</Text>
          </View>

          <Text style={styles.inputLabel}>Amount (₹)</Text>
          <TextInput
            style={styles.input}
            value={cashAmount}
            onChangeText={setCashAmount}
            placeholder={`${pendingAmount.toLocaleString('en-IN')} (full pending amount)`}
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
          />

          <Text style={styles.inputLabel}>Note (optional)</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={paymentNote}
            onChangeText={setPaymentNote}
            placeholder="e.g. Cash collected by manager"
            placeholderTextColor={colors.textMuted}
            multiline
          />

          <TouchableOpacity
            style={styles.payButton}
            onPress={handleMarkPaid}
            disabled={markPaidMutation.isPending}
          >
            {markPaidMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                <Text style={styles.payButtonText}>Mark as Paid</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.autoPayNote}>
            💡 If the resident pays through their app, this will automatically update to PAID.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const createStyles = (c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: c.textSecondary, marginTop: 8 },
  emptyText: { color: c.textSecondary, fontSize: 14 },

  header: { alignItems: 'center', paddingVertical: 20 },
  avatar: { width: 56, height: 56, borderRadius: 18, backgroundColor: c.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 10, shadowColor: c.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  avatarText: { color: '#0A0A0A', fontSize: 20, fontWeight: '700' },
  residentName: { fontSize: 18, fontWeight: '700', color: c.textPrimary, marginBottom: 2 },
  residentPhone: { fontSize: 13, color: c.textSecondary, marginBottom: 8 },

  section: { backgroundColor: c.surface, borderRadius: 14, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: c.primary, textTransform: 'uppercase', letterSpacing: 0.5 },

  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  infoLabel: { fontSize: 13, color: c.textSecondary },
  infoValue: { fontSize: 14, fontWeight: '600', color: c.textPrimary },

  divider: { height: 1, backgroundColor: c.border, marginVertical: 10 },

  pendingBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.dangerSoft, borderRadius: 10, padding: 12, marginTop: 10 },
  pendingLabel: { fontSize: 13, color: c.danger, fontWeight: '600', flex: 1 },
  pendingAmount: { fontSize: 16, fontWeight: '700', color: c.danger },

  paidBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.successSoft, borderRadius: 10, padding: 12, marginTop: 10 },
  paidText: { fontSize: 14, color: c.success, fontWeight: '600' },

  paymentRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.divider },
  paymentMethod: { fontSize: 13, fontWeight: '600', color: c.textPrimary },
  paymentDate: { fontSize: 11, color: c.textSecondary, marginTop: 2 },
  paymentNote: { fontSize: 11, color: c.textMuted, marginTop: 2, fontStyle: 'italic' },
  paymentAmount: { fontSize: 14, fontWeight: '600', color: c.success },

  locationText: { fontSize: 13, color: c.textSecondary },

  inputLabel: { fontSize: 12, color: c.textSecondary, fontWeight: '600', marginBottom: 6, marginTop: 8 },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: c.textPrimary, backgroundColor: c.inputBg },
  multilineInput: { minHeight: 60, textAlignVertical: 'top' },

  payButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.success, borderRadius: 12, padding: 16, marginTop: 16, shadowColor: c.success, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  payButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },

  autoPayNote: { fontSize: 11, color: c.textSecondary, textAlign: 'center', marginTop: 12, lineHeight: 16 },
});
