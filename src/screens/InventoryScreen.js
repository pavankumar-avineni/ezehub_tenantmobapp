import { useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import { StatusBadge } from '../components/StatusBadge';
import { apiErrorMessage, fullName, humanize } from '../utils/format';

// Conditions that need attention are highlighted. These are the backend InventoryCondition values.
const ATTENTION_CONDITIONS = ['POOR', 'DAMAGED'];

export default function InventoryScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: ['inventory'],
    queryFn: async () => (await api.get('/tenant/inventory', { params: { limit: 50 } })).data,
  });

  const items = data?.data || [];

  return (
    <FlatList
      style={styles.container}
      data={items}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item }) => {
        const needsAttention = ATTENTION_CONDITIONS.includes(item.condition) || item.status === 'UNDER_REPAIR';
        const location = [item.building?.name, item.room?.name].filter(Boolean).join(' • ');
        const assignee = fullName(item.assignedResident);
        return (
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={[styles.icon, { backgroundColor: needsAttention ? colors.dangerSoft : colors.successSoft }]}>
                <Ionicons name="cube-outline" size={18} color={needsAttention ? colors.danger : colors.success} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.detail}>
                  {[item.category, item.uniqueCode].filter(Boolean).join(' • ')}
                </Text>
                {location ? <Text style={styles.detail}>{location}</Text> : null}
                {assignee ? <Text style={styles.detail}>Assigned to {assignee}</Text> : null}
              </View>
              <View style={styles.qtyBox}>
                <StatusBadge status={item.status} />
                <Text style={[styles.qtyLabel, needsAttention && { color: colors.danger }]}>{humanize(item.condition)}</Text>
              </View>
            </View>
          </View>
        );
      }}
      ListEmptyComponent={
        !isLoading && (
          <Text style={[styles.empty, error && { color: colors.danger }]}>
            {error ? apiErrorMessage(error) : 'No inventory items'}
          </Text>
        )
      }
    />
  );
}

const createStyles = (c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background },
  card: { backgroundColor: c.surface, borderRadius: 12, padding: 14, marginBottom: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  name: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
  detail: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
  qtyBox: { alignItems: 'flex-end', gap: 4 },
  qtyLabel: { fontSize: 10, color: c.textMuted },
  empty: { textAlign: 'center', color: c.textMuted, marginTop: 40, fontSize: 14 },
});
