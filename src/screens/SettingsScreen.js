// C:\ezehub\src\screens\SettingsScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const ROLES_DATA = [
  { role: 'Owner', count: '1 Assigned', perms: ['Full P&L & Payouts', 'Approve Discounts', 'Manage Roles'] },
  { role: 'Property Manager', count: '2 Assigned', perms: ['Collect Rent', 'Assign Beds', 'Manage Food Menu'] },
  { role: 'Warden', count: '3 Assigned', perms: ['Resolve Complaints', 'Check-In Visitors', 'Mark Attendance'] },
  { role: 'Security Guard', count: '3 Assigned', perms: ['Visitor Gate Pass', 'Verify Delivery OTP'] },
];

export default function SettingsScreen({ navigation, route }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const [section, setSection] = useState(route?.params?.initialSection || 'subscription');
  const [autoReminders, setAutoReminders] = useState(true);
  const [lateFeeEnabled, setLateFeeEnabled] = useState(true);

  useEffect(() => {
    if (route?.params?.initialSection) {
      setSection(route.params.initialSection);
    }
  }, [route?.params?.initialSection]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>⚙️ Settings & Access</Text>
        <View style={{ width: 38 }} />
      </View>

      {/* Segmented Tabs */}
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
              <Text style={{ color: active ? '#090D16' : colors.textPrimary, fontSize: 12, fontWeight: '800' }}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {section === 'subscription' && (
          <RevealCard isHero>
            <View style={[styles.heroCard, { backgroundColor: colors.heroStart }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.heroTag, { color: colors.primary }]}>CURRENT PLAN</Text>
                <StatusBadge label="ACTIVE" variant="success" theme={colors} />
              </View>
              <Text style={styles.heroPlan}>EzeHub PropTech Pro</Text>
              <Text style={styles.heroSub}>Up to 100 Beds • Unlimited Staff & WhatsApp Alerts</Text>

              <View style={styles.meterWrap}>
                <View style={styles.rowBetween}>
                  <Text style={{ color: '#CBD5E1', fontSize: 12 }}>Capacity Used</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>62 / 100 Beds</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: '62%', backgroundColor: colors.primary }]} />
                </View>
              </View>
            </View>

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
          </RevealCard>
        )}

        {section === 'payments' && (
          <RevealCard isHero>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>UPI Auto-Collection</Text>
                  <Text style={[styles.cardSub, { color: colors.textSecondary }]}>ezehub.pg@okicici • Instant settlement</Text>
                </View>
                <StatusBadge label="CONNECTED" variant="success" theme={colors} />
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Auto Rent Reminders</Text>
                  <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                    Send automated alerts on the 1st & 5th of every month
                  </Text>
                </View>
                <Switch
                  value={autoReminders}
                  onValueChange={(v) => {
                    setAutoReminders(v);
                    logAction?.('TOGGLE_AUTO_REMINDERS', { enabled: v });
                  }}
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Late Fee Rule (₹100/day)</Text>
                  <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
                    Applies automatically if rent is unpaid after the 7th
                  </Text>
                </View>
                <Switch
                  value={lateFeeEnabled}
                  onValueChange={(v) => {
                    setLateFeeEnabled(v);
                    logAction?.('TOGGLE_LATE_FEE', { enabled: v });
                  }}
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
              </View>
            </View>
          </RevealCard>
        )}

        {section === 'roles' &&
          ROLES_DATA.map((r, idx) => (
            <RevealCard key={r.role} delay={idx * 60}>
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>🛡️ {r.role}</Text>
                  <StatusBadge label={r.count} variant="info" theme={colors} />
                </View>
                <View style={styles.permWrap}>
                  {r.perms.map((p) => (
                    <View key={p} style={[styles.permChip, { backgroundColor: colors.surfaceElevated }]}>
                      <Text style={[styles.permText, { color: colors.textSecondary }]}>✓ {p}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </RevealCard>
          ))}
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
  tabsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 14 },
  tabPill: { flex: 1, paddingVertical: 9, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  heroCard: { borderRadius: 24, padding: 20, marginBottom: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTag: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  heroPlan: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', marginTop: 6 },
  heroSub: { color: '#CBD5E1', fontSize: 12, marginTop: 4 },
  meterWrap: { marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  track: { height: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.15)', marginTop: 8, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  cardSub: { fontSize: 12, marginTop: 3 },
  actionChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  permWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  permChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  permText: { fontSize: 11, fontWeight: '600' },
});