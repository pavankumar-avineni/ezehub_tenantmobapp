import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Share,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { goBackSafe } from '../navigation/goBack';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';
import { apiErrorMessage, formatDate, humanize } from '../utils/format';

const statusOf = (p) => {
  const now = Date.now();
  if (!p.isActive) return 'INACTIVE';
  if (p.startDate && new Date(p.startDate).getTime() > now) return 'SCHEDULED';
  if (p.endDate && new Date(p.endDate).getTime() < now) return 'EXPIRED';
  return 'LIVE';
};

const shareMessage = (p) =>
  [
    p.offerText ? `${p.businessName}: ${p.offerText}` : p.businessName,
    p.description,
    p.address,
    p.contactPhone ? `Call ${p.contactPhone}` : null,
    p.website,
  ]
    .filter(Boolean)
    .join('\n');

export default function PromotionsScreen({ navigation }) {
  const { colors } = useTheme();
  const [sharedId, setSharedId] = useState(null);

  const listQ = useQuery({
    queryKey: ['promotions'],
    queryFn: async () => (await api.get('/tenant/promotions', { params: { limit: 100 } })).data,
  });
  const promotions = listQ.data?.data || [];

  const handleShare = async (promo) => {
    logAction?.('SHARE_PROMOTION', { id: promo.id });
    try {
      await Share.share({ message: shareMessage(promo) });
      setSharedId(promo.id);
    } catch (_) {
      // User dismissed the share sheet
    }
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
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>📣 Promotions</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={listQ.isRefetching} onRefresh={() => listQ.refetch()} tintColor={colors.primary} />}
      >
        {listQ.isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : listQ.isError ? (
          <Text style={[styles.message, { color: colors.danger }]}>{apiErrorMessage(listQ.error)}</Text>
        ) : promotions.length === 0 ? (
          <Text style={[styles.message, { color: colors.textSecondary }]}>No promotions yet.</Text>
        ) : (
          promotions.map((promo, idx) => {
            const status = statusOf(promo);
            const period = `${formatDate(promo.startDate)}${promo.endDate ? ` – ${formatDate(promo.endDate)}` : ' onwards'}`;
            return (
              <RevealCard key={promo.id} isHero={idx === 0} delay={idx * 75}>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={[styles.banner, { backgroundColor: colors.heroStart }]}>
                    <View style={styles.bannerTop}>
                      <Text style={styles.bannerTag}>✨ {humanize(promo.category).toUpperCase()}</Text>
                      <StatusBadge label={status} theme={colors} />
                    </View>
                    <Text style={styles.bannerTitle}>{promo.offerText || promo.businessName}</Text>
                    {promo.offerText ? <Text style={styles.bannerSub}>{promo.businessName}</Text> : null}
                    {promo.description ? <Text style={styles.bannerSub}>{promo.description}</Text> : null}
                  </View>

                  <View style={styles.cardBottom}>
                    <Text style={[styles.statsText, { color: colors.textSecondary }]}>
                      {[period, promo.contactPhone].filter(Boolean).join(' • ')}
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleShare(promo)}
                      style={[styles.shareBtn, { backgroundColor: colors.primary }]}
                    >
                      <Text style={styles.shareBtnText}>{sharedId === promo.id ? 'Shared ✓' : 'Share Offer ↗'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </RevealCard>
            );
          })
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
  message: { textAlign: 'center', marginTop: 24, fontSize: 13, paddingHorizontal: 24 },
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
  bannerTag: { color: '#D4AF37', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  bannerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  bannerSub: { color: '#D6D3D1', fontSize: 12, marginTop: 5, lineHeight: 18 },
  cardBottom: {
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  statsText: { fontSize: 11, fontWeight: '600', flex: 1 },
  shareBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  shareBtnText: { color: '#0A0A0A', fontSize: 12, fontWeight: '800' },
});
