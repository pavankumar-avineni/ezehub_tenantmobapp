// C:\ezehub\src\components\StatusBadge.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LIGHT_THEME } from '../theme/colors';

const STATUS_MAP = {
  PAID: 'success',
  FREE: 'success',
  VACANT: 'success',
  LIVE: 'success',
  ACTIVE: 'success',
  VERIFIED: 'success',
  CHECKED_IN: 'success',
  PENDING: 'warning',
  DUE: 'warning',
  ACTION: 'warning',
  OTP_SENT: 'warning',
  SCHEDULED: 'info',
  ON_DUTY: 'info',
  OVERDUE: 'danger',
  URGENT: 'danger',
  INACTIVE: 'neutral',
  FULL: 'neutral',
  OCCUPIED: 'neutral',
};

export default function StatusBadge({ label, variant, theme = LIGHT_THEME }) {
  const normalized = (label || '').toUpperCase().replace(/\s+/g, '_');
  const resolvedVariant = variant || STATUS_MAP[normalized] || 'neutral';

  const palette = {
    success: { bg: theme.primarySoft, text: theme.primary, border: theme.primaryBorder },
    warning: { bg: theme.warningSoft, text: theme.warning, border: 'transparent' },
    danger: { bg: theme.dangerSoft, text: theme.danger, border: 'transparent' },
    info: { bg: theme.infoSoft, text: theme.info, border: 'transparent' },
    violet: { bg: theme.violetSoft, text: theme.violet, border: 'transparent' },
    neutral: { bg: theme.surfaceElevated, text: theme.textSecondary, border: 'transparent' },
  }[resolvedVariant];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: palette.border !== 'transparent' ? 1 : 0,
        },
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});