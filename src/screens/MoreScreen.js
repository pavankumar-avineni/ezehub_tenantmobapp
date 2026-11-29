// C:\ezehub\src\screens\MoreScreen.js
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const FEATURE_GROUPS = [
  {
    heading: 'BILLING & GROWTH',
    items: [
      { route: 'Settings', params: { initialSection: 'subscription' }, emoji: '💳', title: 'Subscription', desc: 'EzeHub Pro • 62/100 Beds Used', badge: 'Active' },
      { route: 'Settings', params: { initialSection: 'payments' }, emoji: '⚙️', title: 'Payment Settings', desc: 'UPI Auto-Collect & Late Fee Rules', badge: 'Live' },
      { route: 'Discounts', emoji: '🏷️', title: 'Discounts', desc: '3 active rent waivers & student codes', badge: '3 Rules' },
      { route: 'Promotions', emoji: '📣', title: 'Promotions', desc: 'Referral offers & WhatsApp campaigns', badge: 'Live' },
    ],
  },
  {
    heading: 'PROPERTY & ACCESS',
    items: [
      { route: 'FoodMenu', emoji: '🍛', title: 'Food Menu', desc: 'Weekly breakfast, lunch & dinner schedule', badge: 'Today' },
      { route: 'Settings', params: { initialSection: 'roles' }, emoji: '🛡️', title: 'Roles', desc: 'Owner, Warden & Security permissions', badge: '4 Roles' },
      { route: 'BedMap', emoji: '🗺️', title: 'Bed Map', desc: 'Live room-by-room bed availability', badge: '10 Free' },
    ],
  },
  {
    heading: 'OPERATIONS & RECORDS',
    items: [
      { route: 'Buildings', emoji: '🏢', title: 'Buildings & Blocks', desc: 'Manage properties, floors & amenities' },
      { route: 'Complaints', emoji: '🛠️', title: 'Complaints & Tickets', desc: '4 open tenant maintenance requests' },
      { route: 'Staff', emoji: '🧑‍💼', title: 'Staff & Wardens', desc: 'Attendance, shifts & payroll' },
      { route: 'Finance', emoji: '📊', title: 'Finance & P&L', desc: 'Expenses, rent ledger & net surplus' },
      { route: 'Inventory', emoji: '📦', title: 'Inventory', desc: 'Room assets, appliances & stock' },
      { route: 'PaymentProofs', emoji: '🧾', title: 'Payment Proofs', desc: 'Verify tenant UPI screenshots' },
      { route: 'Documents', emoji: '📁', title: 'KYC & Documents', desc: 'Tenant IDs & rental agreements' },
    ],
  },
];

export default function MoreScreen({ navigation }) {
  const { colors, isDark, toggleTheme } = useTheme();

  const openItem = (item) => {
    logAction?.('OPEN_MORE_ITEM', { route: item.route, params: item.params });
    navigation.navigate(item.route, item.params || {});
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        <RevealCard isHero>
          <View style={styles.topRow}>
            <View>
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
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { fontSize: 12, marginTop: 2 },
  themePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  groupBlock: { marginBottom: 18 },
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