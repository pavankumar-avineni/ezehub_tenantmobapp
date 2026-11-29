import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Animated,
  Dimensions,
  Pressable,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueries } from '@tanstack/react-query';
import api from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';
import { formatINR, toNumber } from '../utils/format';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.78, 310);

// Navigation entries only. Counts shown next to them come from the backend.
const SIDEBAR_ITEMS = [
  { section: 'QUICK CONTROLS', items: [
    { route: 'BedMap', emoji: '🛏️', label: 'Bed Alignments & Map', badgeKey: 'availableBeds' },
    { route: 'Discounts', emoji: '🏷️', label: 'Discounts & Waivers' },
    { route: 'FoodMenu', emoji: '🍛', label: 'Canteen Food Menu' },
    { route: 'Promotions', emoji: '📣', label: 'Promotions & Referrals' },
  ]},
  { section: 'PROPERTY & ACCESS', items: [
    { route: 'Buildings', emoji: '🏢', label: 'Buildings & Blocks' },
    { route: 'Settings', params: { initialSection: 'subscription' }, emoji: '💳', label: 'Subscription Plan' },
    { route: 'Settings', params: { initialSection: 'payments' }, emoji: '⚙️', label: 'Payment Settings' },
    { route: 'Settings', params: { initialSection: 'roles' }, emoji: '🛡️', label: 'Staff Roles & Access' },
  ]},
];

const QUICK_ACTIONS = [
  { route: 'BedMap', emoji: '🛏️', label: 'Bed Map' },
  { route: 'Discounts', emoji: '🏷️', label: 'Discounts' },
  { route: 'FoodMenu', emoji: '🍛', label: 'Food Menu' },
  { route: 'Visitors', emoji: '🪪', label: 'Visitor Pass' },
  { route: 'Promotions', emoji: '📣', label: 'Promotions' },
];

// Banner colours rotate per building. Styling only.
// Black / charcoal banners with gold detailing, alternating per building.
const BANNER_ACCENTS = ['#0A0A0A', '#1C1A17', '#141414', '#211E19'];

const unwrap = (res) => res.data?.data;

export default function DashboardScreen({ navigation }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const user = useAuthStore((s) => s.user);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const dashboardQ = useQuery({
    queryKey: ['tenant-dashboard'],
    queryFn: async () => unwrap(await api.get('/tenant/dashboard')),
  });

  const buildingsQ = useQuery({
    queryKey: ['buildings-list'],
    queryFn: async () => (await api.get('/tenant/buildings', { params: { limit: 100 } })).data,
  });
  const buildings = buildingsQ.data?.data || [];

  const statsQs = useQueries({
    queries: buildings.map((b) => ({
      queryKey: ['building-stats', b.id],
      queryFn: async () => unwrap(await api.get(`/tenant/buildings/${b.id}/stats`)),
    })),
  });

  const notificationsQ = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => unwrap(await api.get('/tenant/notifications', { params: { limit: 1 } })),
  });

  // Needs the REPORTS add-on and reports:read. When unavailable the collected line is hidden.
  const collectionQ = useQuery({
    queryKey: ['rent-collection', month, year],
    queryFn: async () => unwrap(await api.get('/tenant/reports/rent-collection', { params: { month, year } })),
    retry: false,
  });

  const dashboard = dashboardQ.data;
  const statsByBuilding = {};
  buildings.forEach((b, i) => {
    if (statsQs[i]?.data) statsByBuilding[b.id] = statsQs[i].data;
  });
  const statsLoaded = buildings.length > 0 && statsQs.every((q) => q.isSuccess);
  const bedTotals = Object.values(statsByBuilding).reduce(
    (acc, s) => ({
      total: acc.total + toNumber(s.stats?.totalBeds),
      occupied: acc.occupied + toNumber(s.stats?.occupiedBeds),
      available: acc.available + toNumber(s.stats?.availableBeds),
    }),
    { total: 0, occupied: 0, available: 0 }
  );
  const occupancyPct = dashboard ? Math.round(toNumber(dashboard.occupancyRate)) : null;
  const unreadCount = toNumber(notificationsQ.data?.unreadCount);
  const collection = collectionQ.isSuccess ? collectionQ.data : null;

  const badgeValues = {
    availableBeds: statsLoaded ? `${bedTotals.available} Free` : null,
  };

  const openDrawer = () => {
    setDrawerOpen(true);
    logAction?.('OPEN_SIDEBAR_DRAWER', {});
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeDrawer = (callback) => {
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setDrawerOpen(false);
      if (typeof callback === 'function') callback();
    });
  };

  const refreshing = dashboardQ.isRefetching || buildingsQ.isRefetching;
  const onRefresh = useCallback(() => {
    logAction?.('DASHBOARD_REFRESH', { timestamp: Date.now() });
    dashboardQ.refetch();
    buildingsQ.refetch();
    notificationsQ.refetch();
    collectionQ.refetch();
    statsQs.forEach((q) => q.refetch());
  }, [dashboardQ, buildingsQ, notificationsQ, collectionQ, statsQs]);

  const handleNavigate = (screen, params = {}) => {
    logAction?.('NAVIGATE_FROM_DASHBOARD', { target: screen, params });
    navigation.navigate(screen, params);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        <RevealCard isHero delay={0}>
          <View style={styles.headerRow}>
            <View style={styles.brandRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={openDrawer}
                accessibilityLabel="Open Navigation Menu"
                style={[styles.hamburgerBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.barLine, { backgroundColor: colors.textPrimary }]} />
                <View style={[styles.barLine, { backgroundColor: colors.primary, width: 14 }]} />
                <View style={[styles.barLine, { backgroundColor: colors.textPrimary }]} />
              </TouchableOpacity>

              <View>
                <Text style={[styles.dateText, { color: colors.textSecondary }]}>{user?.tenant?.name || ''}</Text>
                <Text style={[styles.greetingText, { color: colors.textPrimary }]}>
                  {user?.firstName ? `Welcome, ${user.firstName}` : 'Welcome'}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => toggleTheme(isDark ? 'light' : 'dark')}
                style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={{ fontSize: 15 }}>{isDark ? '☀️' : '🌙'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleNavigate('Notifications')}
                style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={{ fontSize: 15 }}>🔔</Text>
                {unreadCount > 0 ? <View style={styles.notifDot} /> : null}
              </TouchableOpacity>
            </View>
          </View>

          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: colors.heroStart,
                borderColor: isDark ? colors.border : 'transparent',
              },
            ]}
          >
            <View style={styles.heroTopRow}>
              <View>
                <Text style={[styles.heroLabel, { color: colors.primary }]}>💰 PENDING RENT DUE</Text>
                <Text style={styles.heroAmount}>{dashboard ? formatINR(dashboard.pendingRent) : '—'}</Text>
                {collection ? (
                  <Text style={styles.heroSub}>
                    Collected this month:{' '}
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>{formatINR(collection.totalCollected)}</Text>
                    {' '}({Math.round(toNumber(collection.collectionRate))}%)
                  </Text>
                ) : null}
                {dashboardQ.isError ? (
                  <Text style={styles.heroSub}>Could not load dashboard. Pull to retry.</Text>
                ) : null}
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleNavigate('Rent')}
                style={[styles.collectBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.collectBtnText}>Collect →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.heroDivider}>
              <View style={styles.occRow}>
                <Text style={styles.occLabel}>🛏️ Live Bed Occupancy</Text>
                <Text style={styles.occValue}>
                  {occupancyPct === null ? '—' : `${occupancyPct}%`}
                  {statsLoaded ? ` · ${bedTotals.occupied}/${bedTotals.total} Beds` : ''}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(occupancyPct || 0, 100)}%`, backgroundColor: colors.primary },
                  ]}
                />
              </View>
            </View>
          </View>

        </RevealCard>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>YOUR PROPERTIES</Text>
          <TouchableOpacity onPress={() => handleNavigate('Buildings')}>
            <Text style={[styles.sectionLink, { color: colors.primary }]}>View All ›</Text>
          </TouchableOpacity>
        </View>

        {buildingsQ.isLoading ? (
          <Text style={[styles.moduleDesc, { color: colors.textSecondary, marginBottom: 12 }]}>Loading buildings...</Text>
        ) : buildingsQ.isError ? (
          <Text style={[styles.moduleDesc, { color: colors.danger, marginBottom: 12 }]}>Could not load buildings.</Text>
        ) : buildings.length === 0 ? (
          <Text style={[styles.moduleDesc, { color: colors.textSecondary, marginBottom: 12 }]}>No buildings added yet.</Text>
        ) : null}

        {buildings.map((b, idx) => {
          const s = statsByBuilding[b.id]?.stats;
          const floorsCount = statsByBuilding[b.id]?._count?.floors ?? b._count?.floors;
          const place = [b.city, b.state].filter(Boolean).join(', ') || b.address;
          const layout = [
            floorsCount !== undefined ? `${floorsCount} Floors` : null,
            s ? `${s.totalRooms} Rooms` : null,
          ].filter(Boolean).join(' • ');
          return (
            <RevealCard key={b.id} delay={80 + idx * 75}>
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => handleNavigate('Buildings', { buildingId: b.id })}
                style={[styles.propertyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.propertyBanner, { backgroundColor: BANNER_ACCENTS[idx % BANNER_ACCENTS.length] }]}>
                  <View style={styles.bannerTopRow}>
                    <View style={styles.blockPill}>
                      <Text style={styles.blockPillText}>🏢 {b.code}</Text>
                    </View>
                    {s ? <StatusBadge label={`${Math.round(toNumber(s.occupancyRate))}% Full`} variant="success" theme={colors} /> : null}
                  </View>

                  <Text style={styles.propertyName}>{b.name}</Text>
                  <Text style={styles.propertyLoc}>📍 {place}{layout ? ` • ${layout}` : ''}</Text>
                </View>

                <View style={styles.propertyFooter}>
                  <Text style={[styles.propertyBeds, { color: colors.textSecondary }]}>
                    {s ? `${s.occupiedBeds}/${s.totalBeds} Beds Occupied` : ''}
                  </Text>
                  <Text style={[styles.propertyManage, { color: colors.primary }]}>Manage Block →</Text>
                </View>
              </TouchableOpacity>
            </RevealCard>
          );
        })}

        <RevealCard delay={120}>
          <View style={[styles.quickGrid, { marginTop: 4 }]}>
            {QUICK_ACTIONS.map((qa) => (
              <TouchableOpacity
                key={qa.route}
                activeOpacity={0.85}
                onPress={() => handleNavigate(qa.route)}
                style={[styles.quickCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={styles.quickEmoji}>{qa.emoji}</Text>
                <Text style={[styles.quickLabel, { color: colors.textPrimary }]}>{qa.label}</Text>
              </TouchableOpacity>
            ))}
            {/* Empty cells keep a short last row aligned to the left */}
            {Array.from({ length: (3 - (QUICK_ACTIONS.length % 3)) % 3 }).map((_, i) => (
              <View key={`spacer-${i}`} style={[styles.quickCard, { borderWidth: 0 }]} />
            ))}
          </View>
        </RevealCard>
      </ScrollView>

      <Modal visible={drawerOpen} transparent animationType="none" onRequestClose={() => closeDrawer()}>
        <View style={styles.drawerOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => closeDrawer()} />

          <Animated.View
            style={[
              styles.drawerPanel,
              {
                width: DRAWER_WIDTH,
                backgroundColor: colors.surface,
                borderRightColor: colors.border,
                transform: [{ translateX: slideAnim }],
              },
            ]}
          >
            <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
              <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
                <View style={styles.drawerBrandRow}>
                  <View style={[styles.drawerLogo, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                    <Text style={{ fontSize: 20 }}>🏢</Text>
                  </View>
                  <View>
                    <Text style={[styles.drawerTitle, { color: colors.textPrimary }]}>{user?.tenant?.name || ''}</Text>
                    <Text style={[styles.drawerSub, { color: colors.textSecondary }]}>{user?.role?.name || ''}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => closeDrawer()}
                  style={[styles.closeDrawerBtn, { backgroundColor: colors.surfaceElevated }]}
                >
                  <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 14 }}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawerScroll}>
                {SIDEBAR_ITEMS.map((group) => (
                  <View key={group.section} style={{ marginBottom: 18 }}>
                    <Text style={[styles.drawerSection, { color: colors.textSecondary }]}>{group.section}</Text>
                    {group.items.map((item) => {
                      const badge = item.badgeKey ? badgeValues[item.badgeKey] : null;
                      return (
                        <TouchableOpacity
                          key={item.label}
                          activeOpacity={0.8}
                          onPress={() => closeDrawer(() => handleNavigate(item.route, item.params || {}))}
                          style={[styles.drawerRow, { backgroundColor: colors.background, borderColor: colors.border }]}
                        >
                          <Text style={{ fontSize: 18 }}>{item.emoji}</Text>
                          <Text style={[styles.drawerRowLabel, { color: colors.textPrimary }]}>{item.label}</Text>
                          {badge ? <StatusBadge label={badge} theme={colors} /> : null}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>

              <View style={[styles.drawerFooter, { borderTopColor: colors.border }]}>
                <TouchableOpacity
                  onPress={() => toggleTheme(isDark ? 'light' : 'dark')}
                  style={[styles.drawerThemeBtn, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}
                >
                  <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 13 }}>
                    {isDark ? '☀️ Switch to Daylight Light' : '🌙 Switch to Ops Console Dark'}
                  </Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 28 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 16,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hamburgerBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 11,
    gap: 4,
  },
  barLine: {
    height: 2.3,
    width: 18,
    borderRadius: 2,
  },
  dateText: { fontSize: 11, fontWeight: '600' },
  greetingText: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D4AF37',
  },
  heroCard: {
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    marginBottom: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  heroAmount: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', marginTop: 4, letterSpacing: -0.5 },
  heroSub: { fontSize: 12, color: '#D6D3D1', marginTop: 4 },
  collectBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14 },
  collectBtnText: { color: '#0A0A0A', fontSize: 12, fontWeight: '800' },
  heroDivider: { marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  occRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  occLabel: { color: '#D6D3D1', fontSize: 12, fontWeight: '500' },
  occValue: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  progressTrack: { height: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: 18,
  },
  quickCard: {
    width: '31.5%',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: 'center',
    gap: 5,
  },
  quickEmoji: { fontSize: 20 },
  quickLabel: { fontSize: 11, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  sectionLink: { fontSize: 12, fontWeight: '700' },
  propertyCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  propertyBanner: {
    padding: 16,
  },
  bannerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  blockPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  blockPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  propertyName: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  propertyLoc: { color: '#D6D3D1', fontSize: 12, marginTop: 3 },
  propertyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  propertyBeds: { fontSize: 12, fontWeight: '600' },
  propertyManage: { fontSize: 12, fontWeight: '800' },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  moduleIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTitle: { fontSize: 14, fontWeight: '700' },
  moduleDesc: { fontSize: 12, marginTop: 2 },
  drawerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.62)',
    flexDirection: 'row',
  },
  drawerPanel: {
    height: '100%',
    borderRightWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 14,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  drawerBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  drawerLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerTitle: { fontSize: 16, fontWeight: '800' },
  drawerSub: { fontSize: 11, fontWeight: '600' },
  closeDrawerBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerScroll: { padding: 14 },
  drawerSection: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7, marginBottom: 8, paddingLeft: 2 },
  drawerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 7,
  },
  drawerRowLabel: { flex: 1, fontSize: 13, fontWeight: '700' },
  drawerFooter: { padding: 14, borderTopWidth: 1 },
  drawerThemeBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
});
