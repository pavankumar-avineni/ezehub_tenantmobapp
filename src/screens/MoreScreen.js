// C:\ezehub\src\screens\MoreScreen.js
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';
import { goHome } from '../navigation/goBack';
import { useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuthStore } from '../stores/authStore';

const FEATURE_GROUPS = [
  {
    heading: 'BILLING & GROWTH',
    items: [
      { route: 'Settings', params: { initialSection: 'subscription' }, emoji: '💳', title: 'Subscription', desc: 'Plan, billable beds & renewal' },
      { route: 'Settings', params: { initialSection: 'payments' }, emoji: '⚙️', title: 'Payment Settings', desc: 'UPI, bank & online payment details' },
      { route: 'Discounts', emoji: '🏷️', title: 'Discounts', desc: 'Rent discounts & waivers' },
      { route: 'Promotions', emoji: '📣', title: 'Promotions', desc: 'Partner offers for residents' },
    ],
  },
  {
    heading: 'PROPERTY & ACCESS',
    items: [
      { route: 'FoodMenu', emoji: '🍛', title: 'Food Menu', desc: 'Weekly meals per building' },
      { route: 'Settings', params: { initialSection: 'roles' }, emoji: '🛡️', title: 'Roles', desc: 'Staff roles & permissions' },
      { route: 'BedMap', emoji: '🗺️', title: 'Bed Map', desc: 'Room-by-room bed availability' },
    ],
  },
  {
    heading: 'OPERATIONS & RECORDS',
    items: [
      { route: 'Buildings', emoji: '🏢', title: 'Buildings & Blocks', desc: 'Properties, floors & amenities' },
      { route: 'Complaints', emoji: '🛠️', title: 'Complaints & Tickets', desc: 'Resident complaints & tickets' },
      { route: 'Staff', emoji: '🧑‍💼', title: 'Staff & Wardens', desc: 'Attendance, shifts & payroll' },
      { route: 'Finance', emoji: '📊', title: 'Finance & P&L', desc: 'Expenses, rent ledger & net surplus' },
      { route: 'Inventory', emoji: '📦', title: 'Inventory', desc: 'Room assets, appliances & stock' },
      { route: 'PaymentProofs', emoji: '🧾', title: 'Payment Proofs', desc: 'Verify tenant UPI screenshots' },
      { route: 'Documents', emoji: '📁', title: 'KYC & Documents', desc: 'Tenant IDs & rental agreements' },
      { route: 'Maintenance', emoji: '🔧', title: 'Maintenance', desc: 'Scheduled repairs & upkeep' },
      { route: 'LoginOtps', emoji: '🔑', title: 'Resident Login OTPs', desc: 'Codes for residents signing in' },
    ],
  },
];

export default function MoreScreen({ navigation }) {
  const { colors, isDark, toggleTheme } = useTheme();

  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  const signOut = async () => {
    logAction?.('SIGN_OUT', {});
    // Revoke the refresh token on the server; sign out locally even if the call fails.
    try {
      if (refreshToken) await api.post('/auth/logout', { refreshToken });
    } catch (_) {
      // Offline or already expired: local sign-out still applies.
    }
    queryClient.clear();
    logout();
  };

  const confirmSignOut = () =>
    Alert.alert('Sign out', 'Do you want to sign out of EzeHub?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);

  const openItem = (item) => {
    logAction?.('OPEN_MORE_ITEM', { route: item.route, params: item.params });
    navigation.navigate(item.route, item.params || {});
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        <RevealCard isHero>
          <View style={styles.topRow}>
            <TouchableOpacity
              onPress={() => goHome(navigation)}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
            </TouchableOpacity>
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>More & Controls</Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Billing, property configuration & operations
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => toggleTheme(isDark ? 'light' : 'dark')}
              style={[styles.themePill, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={{ fontSize: 13 }}>{isDark ? '☀️ Light' : '🌙 Dark'}</Text>
            </TouchableOpacity>
          </View>
        </RevealCard>

        {FEATURE_GROUPS.map((group, gIdx) => (
          <View key={group.heading} style={styles.groupBlock}>
            <Text style={[styles.groupHeading, { color: colors.textSecondary }]}>{group.heading}</Text>
            {group.items.map((item, idx) => (
              <RevealCard key={`${group.heading}-${item.title}`} delay={gIdx * 70 + idx * 45}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => openItem(item)}
                  style={[styles.rowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={[styles.iconWrap, { backgroundColor: colors.surfaceElevated }]}>
                    <Text style={{ fontSize: 18 }}>{item.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                    <Text style={[styles.itemDesc, { color: colors.textSecondary }]} numberOfLines={1}>
                      {item.desc}
                    </Text>
                  </View>
                  {item.badge ? <StatusBadge label={item.badge} theme={colors} /> : null}
                  <Text style={[styles.chevron, { color: colors.textSecondary }]}>›</Text>
                </TouchableOpacity>
              </RevealCard>
            ))}
          </View>
        ))}

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={confirmSignOut}
          accessibilityRole="button"
          style={[styles.signOutBtn, { borderColor: colors.danger, backgroundColor: colors.dangerSoft }]}
        >
          <Text style={[styles.signOutText, { color: colors.danger }]}>Sign Out</Text>
        </TouchableOpacity>
        {user?.email ? (
          <Text style={[styles.signedInAs, { color: colors.textSecondary }]}>Signed in as {user.email}</Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { paddingHorizontal: 16, paddingBottom: 32 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 16,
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
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { fontSize: 12, marginTop: 2 },
  themePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  groupBlock: { marginBottom: 18 },
  signOutBtn: { borderWidth: 1, borderRadius: 16, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  signOutText: { fontSize: 15, fontWeight: '800' },
  signedInAs: { textAlign: 'center', fontSize: 12, marginTop: 10 },
  groupHeading: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7, marginBottom: 8, paddingLeft: 2 },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 8,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 14, fontWeight: '700' },
  itemDesc: { fontSize: 12, marginTop: 1 },
  chevron: { fontSize: 20, fontWeight: '600', marginLeft: 2 },
});