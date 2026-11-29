import { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Linking, TouchableOpacity, Alert, ActivityIndicator, Image } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiErrorMessage } from '../utils/format';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import { DetailField, SectionTitle } from '../components/DetailCard';
import { StatusBadge } from '../components/StatusBadge';

export default function ResidentDetailScreen({ route, navigation }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const queryClient = useQueryClient();
  const { id } = route.params;

  const { data, isLoading } = useQuery({
    queryKey: ['resident-detail', id],
    queryFn: async () => (await api.get(`/tenant/residents/${id}`)).data.data,
  });

  // Bed occupancy changes with check-out and delete, so refresh everything that shows beds.
  const refreshAfterChange = () =>
    ['residents', 'resident-detail', 'beds', 'bed-map', 'building-stats', 'tenant-dashboard', 'rooms'].forEach((key) =>
      queryClient.invalidateQueries({ queryKey: [key] })
    );

  const checkoutMutation = useMutation({
    mutationFn: async () => (await api.post(`/tenant/residents/${id}/checkout`, {})).data,
    onSuccess: () => {
      refreshAfterChange();
      Alert.alert('Checked out', 'The resident was checked out and their bed is now vacant.');
    },
    onError: (err) => Alert.alert('Could not check out', apiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => (await api.delete(`/tenant/residents/${id}`)).data,
    onSuccess: () => {
      refreshAfterChange();
      Alert.alert('Resident deleted', 'The resident was removed.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    },
    onError: (err) => Alert.alert('Could not delete', apiErrorMessage(err)),
  });

  const busy = checkoutMutation.isPending || deleteMutation.isPending;

  const confirmCheckout = () =>
    Alert.alert(
      'Check out resident',
      `Check out ${data.firstName} ${data.lastName} today? Their bed will be marked vacant.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Check Out', onPress: () => checkoutMutation.mutate() },
      ]
    );

  const confirmDelete = () =>
    Alert.alert(
      'Delete resident',
      `Delete ${data.firstName} ${data.lastName}?${data.status === 'ACTIVE' ? ' They will be checked out and their bed freed first.' : ''} This removes them from your lists.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
      ]
    );

  if (isLoading) return <View style={styles.center}><Text style={styles.loadingText}>Loading...</Text></View>;
  if (!data) return <View style={styles.center}><Text>Not found</Text></View>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      {/* Header */}
      <View style={styles.header}>
        {data.profilePhoto ? (
          <Image source={{ uri: data.profilePhoto }} style={styles.avatarImage} />
        ) : (
          <View style={styles.avatar}><Text style={styles.avatarText}>{data.firstName?.[0]}{data.lastName?.[0]}</Text></View>
        )}
        <Text style={styles.name}>{data.firstName} {data.lastName}</Text>
        <StatusBadge status={data.status} />
      </View>

      {/* Personal */}
      <View style={styles.section}>
        <SectionTitle title="Personal Information" />
        <View style={styles.grid}>
          <DetailField label="Phone" value={data.phone} />
          <DetailField label="Email" value={data.email} />
          <DetailField label="Gender" value={data.gender} />
          <DetailField label="Date of Birth" value={data.dateOfBirth ? new Date(data.dateOfBirth).toLocaleDateString('en-IN') : null} />
          <DetailField label="Blood Group" value={data.bloodGroup?.replace('_', ' ')} />
          <DetailField label="Food Preference" value={data.foodPreference?.replace('_', ' ')} />
        </View>
      </View>

      {/* Location */}
      <View style={styles.section}>
        <SectionTitle title="Location" />
        <View style={styles.grid}>
          <DetailField label="Building" value={data.bed?.room?.floor?.building?.name} />
          <DetailField label="Floor" value={data.bed?.room?.floor?.name} />
          <DetailField label="Room" value={data.bed?.room?.name} />
          <DetailField label="Bed" value={data.bed?.label} />
        </View>
      </View>

      {/* Occupation */}
      <View style={styles.section}>
        <SectionTitle title="Occupation" />
        <View style={styles.grid}>
          <DetailField label="Occupation" value={data.occupation} />
          <DetailField label="Company" value={data.company} />
          <DetailField label="College" value={data.college} />
        </View>
      </View>

      {/* ID Proof */}
      <View style={styles.section}>
        <SectionTitle title="ID Proof" />
        <View style={styles.grid}>
          <DetailField label="Type" value={data.idProofType} />
          <DetailField label="Number" value={data.idProofNumber} />
        </View>
      </View>

      {/* Emergency */}
      <View style={styles.section}>
        <SectionTitle title="Emergency Contact" />
        <View style={styles.grid}>
          <DetailField label="Name" value={data.emergencyContact?.name} />
          <DetailField label="Phone" value={data.emergencyContact?.phone} />
          <DetailField label="Relation" value={data.emergencyContact?.relation} />
        </View>
      </View>

      {/* Payment */}
      <View style={styles.section}>
        <SectionTitle title="Payment" />
        <View style={styles.grid}>
          <DetailField label="Deposit" value={`₹${Number(data.depositAmount || 0).toLocaleString('en-IN')}`} />
          <DetailField label="Advance Rent" value={`₹${Number(data.advanceRent || 0).toLocaleString('en-IN')}`} />
          <DetailField label="Check-in Date" value={data.checkInDate ? new Date(data.checkInDate).toLocaleDateString('en-IN') : null} />
        </View>
      </View>

      {/* Documents */}
      {data.documents?.length > 0 && (
        <View style={styles.section}>
          <SectionTitle title="Documents" />
          {data.documents.map((doc) => (
            <TouchableOpacity key={doc.id} style={styles.docRow} onPress={() => Linking.openURL(doc.url)}>
              <Ionicons name="document-outline" size={16} color={colors.primary} />
              <Text style={styles.docName}>{doc.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {data.notes && (
        <View style={styles.section}>
          <SectionTitle title="Notes" />
          <Text style={styles.notes}>{data.notes}</Text>
        </View>
      )}

      {/* Call button */}
      <TouchableOpacity style={styles.callButton} onPress={() => Linking.openURL(`tel:${data.phone}`)}>
        <Ionicons name="call-outline" size={18} color="#fff" />
        <Text style={styles.callText}>Call Resident</Text>
      </TouchableOpacity>

      {/* Manage resident */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[styles.actionBtn, { borderColor: colors.primary }]}
          onPress={() => navigation.navigate('AddResident', { residentId: id })}
          disabled={busy}
        >
          <Ionicons name="create-outline" size={17} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]}>Edit</Text>
        </TouchableOpacity>
        {data.status === 'ACTIVE' ? (
          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: colors.warning }]}
            onPress={confirmCheckout}
            disabled={busy}
          >
            {checkoutMutation.isPending ? (
              <ActivityIndicator color={colors.warning} />
            ) : (
              <Ionicons name="exit-outline" size={17} color={colors.warning} />
            )}
            <Text style={[styles.actionText, { color: colors.warning }]}>Check Out</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          style={[styles.actionBtn, { borderColor: colors.danger }]}
          onPress={confirmDelete}
          disabled={busy}
        >
          {deleteMutation.isPending ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <Ionicons name="trash-outline" size={17} color={colors.danger} />
          )}
          <Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const createStyles = (c) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: c.textSecondary },
  header: { alignItems: 'center', paddingVertical: 20 },
  avatar: { width: 64, height: 64, borderRadius: 20, backgroundColor: c.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 10, shadowColor: c.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  avatarText: { color: '#0A0A0A', fontSize: 22, fontWeight: '700' },
  name: { fontSize: 20, fontWeight: '700', color: c.textPrimary, marginBottom: 6 },
  section: { backgroundColor: c.surface, borderRadius: 14, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  docName: { fontSize: 13, color: c.primary, fontWeight: '500' },
  notes: { fontSize: 13, color: c.textSecondary, lineHeight: 20 },
  callButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.success, borderRadius: 14, padding: 16, marginBottom: 30, shadowColor: c.success, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  callText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  avatarImage: { width: 64, height: 64, borderRadius: 20, marginBottom: 10, borderWidth: 2, borderColor: c.primary },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: -14, marginBottom: 30 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 13,
    backgroundColor: c.surface,
  },
  actionText: { fontSize: 14, fontWeight: '700' },
});
