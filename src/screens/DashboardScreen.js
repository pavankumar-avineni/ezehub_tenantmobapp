// C:\ezehub\src\screens\DashboardScreen.js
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
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.78, 310);

const SIDEBAR_ITEMS = [
  { section: 'QUICK CONTROLS', items: [
    { route: 'BedMap', emoji: '🛏️', label: 'Bed Alignments & Map', badge: '10 Free' },
    { route: 'Discounts', emoji: '🏷️', label: 'Discounts & Waivers', badge: '3 Rules' },
    { route: 'FoodMenu', emoji: '🍛', label: 'Canteen Food Menu', badge: 'Today' },
    { route: 'Promotions', emoji: '📣', label: 'Promotions & Referrals', badge: 'Live' },
  ]},
  { section: 'PROPERTY & ACCESS', items: [
    { route: 'Buildings', emoji: '🏢', label: 'Buildings & Blocks' },
    { route: 'Settings', params: { initialSection: 'subscription' }, emoji: '💳', label: 'Subscription Plan' },
    { route: 'Settings', params: { initialSection: 'payments' }, emoji: '⚙️', label: 'Payment Settings' },
    { route: 'Settings', params: { initialSection: 'roles' }, emoji: '🛡️', label: 'Staff Roles & Access' },
  ]},
];

const QUICK_ACTIONS = [
  { route: 'AddResident', emoji: '➕', label: 'Add Tenant' },
  { route: 'BedMap', emoji: '🛏️', label: 'Bed Map' },
  { route: 'Discounts', emoji: '🏷️', label: 'Discounts' },
  { route: 'FoodMenu', emoji: '🍛', label: 'Food Menu' },
  { route: 'Visitors', emoji: '🪪', label: 'Visitor Pass' },
  { route: 'Promotions', emoji: '📣', label: 'Promotions' },
];

const BUILDINGS = [
  {
    id: 'block-a',
    tag: 'BLOCK A · PORUR',
    name: 'EzeHub Residency — Block A',
    location: 'Porur, Chennai',
    occupancy: '92% Full',
    beds: '33/36 Beds',
    floors: '3 Floors • 12 Rooms',
    accent: '#064E3B',
  },
  {
    id: 'block-b',
    tag: 'BLOCK B · GUINDY',
    name: 'EzeHub Executive PG — Block B',
    location: 'Guindy, Chennai',
    occupancy: '80% Full',
    beds: '29/36 Beds',
    floors: '3 Floors • 12 Rooms',
    accent: '#1E3A8A',
  },
];

const EXTRA_MODULES = [
  { route: 'BedMap', emoji: '🛏️', title: 'Bed Map & Alignments', desc: '10 beds vacant across 2 blocks', badge: 'Live' },
  { route: 'Discounts', emoji: '🏷️', title: 'Discounts & Waivers', desc: '3 active student & stay codes', badge: '3 Active' },
  { route: 'FoodMenu', emoji: '🍛', title: 'Canteen Food Menu', desc: 'Dinner: Chapati & Paneer Masala', badge: 'Today' },
  { route: 'Complaints', emoji: '🛠️', title: 'Complaints', desc: '4 open issues • 2 urgent', badge: 'Action' },
  { route: 'Staff', emoji: '🧑‍💼', title: 'Staff & Wardens', desc: '9 active staff on shift today', badge: 'On Duty' },
  { route: 'Finance', emoji: '📊', title: 'Finance & P&L', desc: 'Net surplus +₹1,68,000 this month', badge: 'Paid' },
];

export default function DashboardScreen({ navigation }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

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

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    logAction?.('DASHBOARD_REFRESH', { timestamp: Date.now() });
    setTimeout(() => setRefreshing(false), 600);
  }, []);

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
        {/* TOP HEADER WITH 3-ROW HAMBURGER MENU BUTTON */}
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
                <Text style={[styles.dateText, { color: colors.textSecondary }]}>EzeHub Operations</Text>
                <Text style={[styles.greetingText, { color: colors.textPrimary }]}>Welcome, Tharun</Text>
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
                <View style={styles.notifDot} />
              </TouchableOpacity>
            </View>
          </View>

          {/* PRIMARY FINANCIAL & OCCUPANCY HERO CARD */}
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
                <Text style={styles.heroAmount}>₹48,500</Text>
                <Text style={styles.heroSub}>
                  Collected: <Text style={{ color: colors.primary, fontWeight: '700' }}>₹2,14,000</Text> (82%)
                </Text>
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
                <Text style={styles.occValue}>86% · 62/72 Beds</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: '86%', backgroundColor: colors.primary }]} />
              </View>
            </View>
          </View>

          {/* 6 QUICK ACCESS TILES (INCLUDING DISCOUNTS & CANTEEN MENU) */}
          <View style={styles.quickGrid}>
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
          </View>
        </RevealCard>

        {/* YOUR PROPERTIES SECTION */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>YOUR PROPERTIES</Text>
          <TouchableOpacity onPress={() => handleNavigate('Buildings')}>
            <Text style={[styles.sectionLink, { color: colors.primary }]}>View All ›</Text>
          </TouchableOpacity>
        </View>

        {BUILDINGS.map((b, idx) => (
          <RevealCard key={b.id} delay={80 + idx * 75}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => handleNavigate('Buildings', { buildingId: b.id })}
              style={[styles.propertyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.propertyBanner, { backgroundColor: b.accent }]}>
                <View style={styles.bannerTopRow}>
                  <View style={styles.blockPill}>
                    <Text style={styles.blockPillText}>🏢 {b.tag}</Text>
                  </View>
                  <StatusBadge label={b.occupancy} variant="success" theme={colors} />
                </View>

                <Text style={styles.propertyName}>{b.name}</Text>
                <Text style={styles.propertyLoc}>📍 {b.location} • {b.floors}</Text>
              </View>

              <View style={styles.propertyFooter}>
                <Text style={[styles.propertyBeds, { color: colors.textSecondary }]}>{b.beds} Occupied</Text>
                <Text style={[styles.propertyManage, { color: colors.primary }]}>Manage Block →</Text>
              </View>
            </TouchableOpacity>
          </RevealCard>
        ))}

        {/* OPERATIONS & MODULES */}
        <View style={[styles.sectionHeader, { marginTop: 8 }]}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>OPERATIONS & MODULES</Text>
        </View>

        {EXTRA_MODULES.map((mod, idx) => (
          <RevealCard key={mod.route} delay={150 + idx * 50}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleNavigate(mod.route)}
              style={[styles.moduleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.moduleIconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={{ fontSize: 19 }}>{mod.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.moduleTitle, { color: colors.textPrimary }]}>{mod.title}</Text>
                <Text style={[styles.moduleDesc, { color: colors.textSecondary }]}>{mod.desc}</Text>
              </View>
              <StatusBadge label={mod.badge} theme={colors} />
            </TouchableOpacity>
          </RevealCard>
        ))}
      </ScrollView>

      {/* LEFT SLIDE-OUT SIDEBAR DRAWER */}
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
              {/* Drawer Brand Header */}
              <View style={[styles.drawerHeader, { borderBottomColor: colors.border }]}>
                <View style={styles.drawerBrandRow}>
                  <View style={[styles.drawerLogo, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                    <Text style={{ fontSize: 20 }}>🏢</Text>
                  </View>
                  <View>
                    <Text style={[styles.drawerTitle, { color: colors.textPrimary }]}>EzeHub PG</Text>
                    <Text style={[styles.drawerSub, { color: colors.textSecondary }]}>Owner Command Menu</Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => closeDrawer()}
                  style={[styles.closeDrawerBtn, { backgroundColor: colors.surfaceElevated }]}
                >
                  <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 14 }}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Drawer Navigation Items */}
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawerScroll}>
                {SIDEBAR_ITEMS.map((group) => (
                  <View key={group.section} style={{ marginBottom: 18 }}>
                    <Text style={[styles.drawerSection, { color: colors.textSecondary }]}>{group.section}</Text>
                    {group.items.map((item) => (
                      <TouchableOpacity
                        key={item.label}
                        activeOpacity={0.8}
                        onPress={() => closeDrawer(() => handleNavigate(item.route, item.params || {}))}
                        style={[styles.drawerRow, { backgroundColor: colors.background, borderColor: colors.border }]}
                      >
                        <Text style={{ fontSize: 18 }}>{item.emoji}</Text>
                        <Text style={[styles.drawerRowLabel, { color: colors.textPrimary }]}>{item.label}</Text>
                        {item.badge ? <StatusBadge label={item.badge} theme={colors} /> : null}
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
              </ScrollView>

              {/* Drawer Footer Theme Toggle */}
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
    backgroundColor: '#EF4444',
  },
  heroCard: {
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  heroAmount: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', marginTop: 4, letterSpacing: -0.5 },
  heroSub: { fontSize: 12, color: '#CBD5E1', marginTop: 4 },
  collectBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14 },
  collectBtnText: { color: '#090D16', fontSize: 12, fontWeight: '800' },
  heroDivider: { marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)' },
  occRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  occLabel: { color: '#CBD5E1', fontSize: 12, fontWeight: '500' },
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
  propertyLoc: { color: '#E2E8F0', fontSize: 12, marginTop: 3 },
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