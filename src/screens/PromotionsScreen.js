// C:\ezehub\src\screens\PromotionsScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Share,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const CAMPAIGNS = [
  {
    id: 'p1',
    title: 'Refer a Friend & Earn ₹1,500',
    subtitle: 'Instant next-month rent credit when your friend checks into Block A or B.',
    stats: '48 Tenants Viewed • 6 Referrals Converted',
    status: 'LIVE',
    shareText: 'Hey! Stay at EzeHub PG (Porur / Guindy) and get ₹1,500 off your first month using my resident referral!',
  },
  {
    id: 'p2',
    title: 'Zero Security Deposit Weekend',
    subtitle: 'Book any vacant AC twin-sharing bed this week with ₹0 lock-in deposit.',
    stats: '10 Vacant Beds Targeted • Ends Sunday',
    status: 'LIVE',
    shareText: 'Limited-time EzeHub Executive PG offer: Zero security deposit on twin-sharing AC rooms this week!',
  },
  {
    id: 'p3',
    title: 'IT Park Corporate Tie-Up Pass',
    subtitle: '12% flat corporate discount for DLF & Olympia Tech Park employees.',
    stats: 'Starts 1st Next Month',
    status: 'SCHEDULED',
    shareText: 'Special corporate stay rates at EzeHub Executive PG near Guindy & Porur IT Parks.',
  },
];

export default function PromotionsScreen({ navigation }) {
  const { colors } = useTheme();
  const [sharedId, setSharedId] = useState(null);

  const handleShare = async (campaign) => {
    logAction?.('SHARE_PROMOTION', { id: campaign.id, title: campaign.title });
    setSharedId(campaign.id);
    try {
      await Share.share({ message: campaign.shareText });
    } catch (_) {
      // User dismissed share sheet
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>📣 Promotions</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {CAMPAIGNS.map((camp, idx) => (
          <RevealCard key={camp.id} isHero={idx === 0} delay={idx * 75}>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.banner, { backgroundColor: colors.heroStart }]}>
                <View style={styles.bannerTop}>
                  <Text style={styles.bannerTag}>✨ EZEHUB CAMPAIGN</Text>
                  <StatusBadge label={camp.status} theme={colors} />
                </View>
                <Text style={styles.bannerTitle}>{camp.title}</Text>
                <Text style={styles.bannerSub}>{camp.subtitle}</Text>
              </View>

              <View style={styles.cardBottom}>
                <Text style={[styles.statsText, { color: colors.textSecondary }]}>{camp.stats}</Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleShare(camp)}
                  style={[styles.shareBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={styles.shareBtnText}>
                    {sharedId === camp.id ? 'Shared ✓' : 'Share Offer ↗'}
                  </Text>
                </TouchableOpacity>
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
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  banner: { padding: 18 },
  bannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  bannerTag: { color: '#34D399', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  bannerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  bannerSub: { color: '#CBD5E1', fontSize: 12, marginTop: 5, lineHeight: 18 },
  cardBottom: {
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  statsText: { fontSize: 11, fontWeight: '600', flex: 1 },
  shareBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  shareBtnText: { color: '#090D16', fontSize: 12, fontWeight: '800' },
});