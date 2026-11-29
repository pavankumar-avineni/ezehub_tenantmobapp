import { useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import { StatusBadge } from '../components/StatusBadge';

export default function MaintenanceScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['maintenance'],
    queryFn: async () => {
      console.log('🔧 Fetching maintenance requests...');
      return (await api.get('/tenant/maintenance', { params: { limit: 50 } })).data;
    },
  });

  const items = data?.data || [];

  return (
    <FlatList
      style={styles.container}
      data={items}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.title} numberOfLines={1}>{item.title || item.description}</Text>
            <StatusBadge status={item.status} />
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={12} color={colors.textSecondary} />
            <Text style={styles.detail}>{[item.building?.name, item.category].filter(Boolean).join(' • ')}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={12} color={colors.textSecondary} />
            <Text style={styles.detail}>
              {new Date(item.scheduledDate || item.createdAt).toLocaleDateString('en-IN')}
            </Text>
            {item.assignedStaff && (
              <>
                <Ionicons name="person-outline" size={12} color={colors.textSecondary} style={{ marginLeft: 12 }} />
                <Text style={styles.detail}>{item.assignedStaff.firstName} {item.assignedStaff.lastName}</Text>
              </>
            )}
          </View>
          {item.priority && (
            <View style={styles.detailRow}>
              <StatusBadge status={item.priority} />
            </View>
          )}
        </View>
      )}
      ListEmptyComponent={!isLoading && <Text style={styles.empty}>No maintenance requests</Text>}
    />
  );
}

const createStyles = (c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background },
  card: { backgroundColor: c.surface, borderRadius: 12, padding: 14, marginBottom: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 14, fontWeight: '600', color: c.textPrimary, flex: 1, marginRight: 8 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  detail: { fontSize: 12, color: c.textSecondary },
  empty: { textAlign: 'center', color: c.textMuted, marginTop: 40, fontSize: 14 },
});
