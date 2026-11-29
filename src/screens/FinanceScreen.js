import { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';

export default function FinanceScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  // GET /tenant/finance/dashboard returns { totalIncome, totalExpenses, profit, pendingRent, ... }.
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: ['finance-summary'],
    queryFn: async () => (await api.get('/tenant/finance/dashboard')).data.data,
  });

  // There is no combined transactions endpoint; merge income and expense records.
  const { data: transactions = [], isLoading: txnLoading, refetch: refetchTxns } = useQuery({
    queryKey: ['finance-transactions'],
    queryFn: async () => {
      const [income, expenses] = await Promise.all([
        api.get('/tenant/finance/income', { params: { limit: 30 } }),
        api.get('/tenant/finance/expenses', { params: { limit: 30 } }),
      ]);
      return [
        ...(income.data.data || []).map((r) => ({ ...r, type: 'INCOME' })),
        ...(expenses.data.data || []).map((r) => ({ ...r, type: 'EXPENSE' })),
      ]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 30);
    },
  });

  const onRefresh = () => {
    refetch();
    refetchTxns();
  };

  return (
    <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} tintColor={colors.primary} />}>
      {error ? <Text style={[styles.empty, { color: colors.danger }]}>{error.response?.data?.message || 'Could not load finance data'}</Text> : null}
      {/* Summary Cards */}
      <View style={styles.summaryRow}>
        <View style={styles.card}>
          <Ionicons name="trending-up-outline" size={20} color={colors.success} />
          <Text style={styles.cardLabel}>Total Income</Text>
          <Text style={[styles.cardValue, { color: colors.success }]}>₹{Number(data?.totalIncome || 0).toLocaleString('en-IN')}</Text>
        </View>
        <View style={styles.card}>
          <Ionicons name="trending-down-outline" size={20} color={colors.danger} />
          <Text style={styles.cardLabel}>Total Expense</Text>
          <Text style={[styles.cardValue, { color: colors.danger }]}>₹{Number(data?.totalExpenses || 0).toLocaleString('en-IN')}</Text>
        </View>
      </View>
      <View style={styles.summaryRow}>
        <View style={styles.card}>
          <Ionicons name="wallet-outline" size={20} color={colors.primary} />
          <Text style={styles.cardLabel}>Net Profit</Text>
          <Text style={styles.cardValue}>₹{Number(data?.profit || 0).toLocaleString('en-IN')}</Text>
        </View>
        <View style={styles.card}>
          <Ionicons name="alert-circle-outline" size={20} color={colors.warning} />
          <Text style={styles.cardLabel}>Pending Dues</Text>
          <Text style={[styles.cardValue, { color: colors.warning }]}>₹{Number(data?.pendingRent || 0).toLocaleString('en-IN')}</Text>
        </View>
      </View>

      {/* Recent Transactions */}
      <Text style={styles.sectionTitle}>Recent Transactions</Text>
      {transactions.length === 0 && !txnLoading && (
        <Text style={styles.empty}>No transactions yet</Text>
      )}
      {transactions.map((txn) => (
        <View key={txn.id} style={styles.txnCard}>
          <View style={styles.txnRow}>
            <View style={[styles.txnIcon, { backgroundColor: txn.type === 'INCOME' ? colors.successSoft : colors.dangerSoft }]}>
              <Ionicons name={txn.type === 'INCOME' ? 'arrow-down' : 'arrow-up'} size={16} color={txn.type === 'INCOME' ? colors.success : colors.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.txnTitle}>{txn.description || txn.category}</Text>
              <Text style={styles.txnDate}>{txn.date ? new Date(txn.date).toLocaleDateString('en-IN') : '-'}</Text>
            </View>
            <Text style={[styles.txnAmount, { color: txn.type === 'INCOME' ? colors.success : colors.danger }]}>
              {txn.type === 'INCOME' ? '+' : '-'}₹{Number(txn.amount || 0).toLocaleString('en-IN')}
            </Text>
          </View>
        </View>
      ))}
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const createStyles = (c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background, padding: 16 },
  summaryRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  card: { flex: 1, backgroundColor: c.surface, borderRadius: 14, padding: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  cardLabel: { fontSize: 11, color: c.textSecondary, marginTop: 6, textTransform: 'uppercase' },
  cardValue: { fontSize: 17, fontWeight: '700', color: c.textPrimary, marginTop: 4 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: c.primary, textTransform: 'uppercase', marginTop: 16, marginBottom: 10 },
  empty: { textAlign: 'center', color: c.textMuted, marginTop: 20, fontSize: 13 },
  txnCard: { backgroundColor: c.surface, borderRadius: 12, padding: 12, marginBottom: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.03, shadowRadius: 3, elevation: 1 },
  txnRow: { flexDirection: 'row', alignItems: 'center' },
  txnIcon: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  txnTitle: { fontSize: 13, fontWeight: '600', color: c.textPrimary },
  txnDate: { fontSize: 11, color: c.textSecondary, marginTop: 2 },
  txnAmount: { fontSize: 14, fontWeight: '700' },
});
