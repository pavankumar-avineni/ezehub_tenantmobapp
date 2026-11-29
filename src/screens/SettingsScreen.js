import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { goBackSafe } from '../navigation/goBack';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { apiErrorMessage, formatDate, formatINR, humanize } from '../utils/format';

const maskAccount = (value) => {
  const s = String(value || '');
  return s.length > 4 ? `•••• ${s.slice(-4)}` : s;
};

export default function SettingsScreen({ navigation, route }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const [section, setSection] = useState(route?.params?.initialSection || 'subscription');

  useEffect(() => {
    if (route?.params?.initialSection) setSection(route.params.initialSection);
  }, [route?.params?.initialSection]);

  const subscriptionQ = useQuery({
    queryKey: ['my-subscription'],
    queryFn: async () => (await api.get('/subscription/my')).data.data,
    enabled: section === 'subscription',
  });

  const paymentQ = useQuery({
    queryKey: ['payment-settings'],
    queryFn: async () => (await api.get('/tenant/settings/payment')).data.data,
    enabled: section === 'payments',
  });

  const rolesQ = useQuery({
    queryKey: ['roles'],
    queryFn: async () => (await api.get('/tenant/roles')).data.data,
    enabled: section === 'roles',
    retry: false,
  });

  const activeQ = { subscription: subscriptionQ, payments: paymentQ, roles: rolesQ }[section];

  const renderState = (q) => {
    if (q.isLoading) return <ActivityIndicator style={{ marginTop: 32 }} color={colors.primary} />;
    if (q.isError) return <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(q.error)}</Text>;
    return null;
  };

  const renderSubscription = () => {
    const state = renderState(subscriptionQ);
    if (state) return state;
    const { subscription: sub, pricing } = subscriptionQ.data || {};
    if (!sub) return <Text style={[styles.message, { color: colors.textSecondary }]}>No subscription found for this account.</Text>;
    const statusLabel = sub.isExpired ? 'EXPIRED' : sub.status;
    return (
      <RevealCard isHero>
        <View style={[styles.heroCard, { backgroundColor: colors.heroStart }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.heroTag, { color: colors.primary }]}>CURRENT PLAN</Text>
            <StatusBadge label={statusLabel} variant={sub.isExpired ? 'danger' : sub.isExpiringSoon ? 'warning' : 'success'} theme={colors} />
          </View>
          <Text style={styles.heroPlan}>{formatINR(sub.ratePerBed)} per bed</Text>
          <Text style={styles.heroSub}>
            {humanize(sub.billingCycle)} billing{sub.endDate ? ` • Renews ${formatDate(sub.endDate)}` : ''}
          </Text>

          <View style={styles.meterWrap}>
            <View style={styles.rowBetween}>
              <Text style={{ color: '#D6D3D1', fontSize: 12 }}>Billable beds</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>{pricing?.billableBeds ?? 0}</Text>
            </View>
            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <Text style={{ color: '#D6D3D1', fontSize: 12 }}>Days left</Text>
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>{sub.daysLeft}</Text>
            </View>
            {pricing?.estimatedNextInvoice ? (
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <Text style={{ color: '#D6D3D1', fontSize: 12 }}>Estimated next invoice</Text>
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                  {formatINR(pricing.estimatedNextInvoice.total)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {pricing?.enabledAddOns?.length ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Enabled add-ons</Text>
            <View style={styles.permWrap}>
              {pricing.enabledAddOns.map((code) => (
                <View key={code} style={[styles.permChip, { backgroundColor: colors.surfaceElevated }]}>
                  <Text style={[styles.permText, { color: colors.textSecondary }]}>✓ {humanize(code)}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </RevealCard>
    );
  };

  const renderPayments = () => {
    const state = renderState(paymentQ);
    if (state) return state;
    const p = paymentQ.data || {};
    const rows = [
      { title: 'UPI ID', value: p.paymentUpiId },
      { title: 'Bank', value: p.paymentBankName },
      { title: 'Account holder', value: p.paymentAccountHolder },
      { title: 'Account number', value: p.paymentAccountNumber ? maskAccount(p.paymentAccountNumber) : null },
      { title: 'IFSC', value: p.paymentIfscCode },
      { title: 'Payment instructions', value: p.paymentInstructions },
    ];
    const configured = rows.filter((r) => r.value);
    return (
      <RevealCard isHero>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Razorpay online payments</Text>
              <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                {p.razorpayConfigured ? `Key ${p.razorpayKeyId}` : 'Not configured'}
              </Text>
            </View>
            <StatusBadge label={p.razorpayConfigured ? 'CONNECTED' : 'NOT SET'} variant={p.razorpayConfigured ? 'success' : 'neutral'} theme={colors} />
          </View>
        </View>

        {configured.length === 0 ? (
          <Text style={[styles.message, { color: colors.textSecondary }]}>No UPI or bank details saved yet.</Text>
        ) : (
          configured.map((r) => (
            <View key={r.title} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardSub, { color: colors.textSecondary, marginTop: 0 }]}>{r.title}</Text>
              <Text style={[styles.cardTitle, { color: colors.textPrimary, marginTop: 3 }]}>{r.value}</Text>
            </View>
          ))
        )}
      </RevealCard>
    );
  };

  const renderRoles = () => {
    const state = renderState(rolesQ);
    if (state) return state;
    const roles = rolesQ.data || [];
    if (!roles.length) return <Text style={[styles.message, { color: colors.textSecondary }]}>No roles defined.</Text>;
    return roles.map((r, idx) => {
      const assigned = (r._count?.tenantUsers || 0) + (r._count?.staffMembers || 0);
      const perms = (r.permissions || []).map((rp) => rp.permission?.name).filter(Boolean);
      return (
        <RevealCard key={r.id} delay={idx * 60}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary, flex: 1 }]}>🛡️ {r.name}</Text>
              <StatusBadge label={`${assigned} Assigned`} variant="info" theme={colors} />
            </View>
            {r.description ? <Text style={[styles.cardSub, { color: colors.textSecondary }]}>{r.description}</Text> : null}
            {perms.length ? (
              <View style={styles.permWrap}>
                {perms.map((p) => (
                  <View key={p} style={[styles.permChip, { backgroundColor: colors.surfaceElevated }]}>
                    <Text style={[styles.permText, { color: colors.textSecondary }]}>✓ {p}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </RevealCard>
      );
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => goBackSafe(navigation)}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>⚙️ Settings & Access</Text>
        <View style={{ width: 38 }} />
      </View>

      <View style={styles.tabsRow}>
        {[
          { key: 'subscription', label: '💳 Subscription' },
          { key: 'payments', label: '💰 Payments' },
          { key: 'roles', label: '🛡️ Roles' },
        ].map((t) => {
          const active = section === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setSection(t.key)}
              style={[
                styles.tabPill,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? '#0A0A0A' : colors.textPrimary, fontSize: 12, fontWeight: '800' }}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={activeQ.isRefetching} onRefresh={() => activeQ.refetch()} tintColor={colors.primary} />}
      >
        {section === 'subscription' && renderSubscription()}
        {section === 'payments' && renderPayments()}
        {section === 'roles' && renderRoles()}

        {section === 'subscription' && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>App Appearance</Text>
                <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                  Switch between Daylight Fintech & Ops Console
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => toggleTheme(isDark ? 'light' : 'dark')}
                style={[styles.actionChip, { backgroundColor: colors.primarySoft }]}
              >
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 12 }}>
                  {isDark ? '☀️ Light' : '🌙 Dark'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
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
  message: { textAlign: 'center', marginTop: 24, marginBottom: 12, fontSize: 13, paddingHorizontal: 24 },
  tabsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 14 },
  tabPill: { flex: 1, paddingVertical: 9, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  heroCard: { borderRadius: 24, padding: 20, marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  heroPlan: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', marginTop: 6 },
  heroSub: { color: '#D6D3D1', fontSize: 12, marginTop: 4 },
  meterWrap: { marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  cardSub: { fontSize: 12, marginTop: 3 },
  actionChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  permWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  permChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  permText: { fontSize: 11, fontWeight: '600' },
});
