// C:\ezehub\src\components\DetailCard.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LIGHT_THEME } from '../theme/colors';

export default function DetailCard({
  title,
  subtitle,
  emoji,
  rightElement,
  children,
  onPress,
  theme = LIGHT_THEME,
  style,
}) {
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
        style,
      ]}
    >
      {(title || subtitle || rightElement) && (
        <View style={styles.headerRow}>
          <View style={styles.titleBlock}>
            {emoji ? (
              <View
                style={[
                  styles.emojiBox,
                  { backgroundColor: theme.surfaceElevated },
                ]}
              >
                <Text style={styles.emoji}>{emoji}</Text>
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              {title ? (
                <Text
                  style={[styles.title, { color: theme.textPrimary }]}
                  numberOfLines={1}
                >
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text
                  style={[styles.subtitle, { color: theme.textSecondary }]}
                  numberOfLines={2}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </View>
          {rightElement ? <View>{rightElement}</View> : null}
        </View>
      )}
      {children}
    </Container>
  );
}

// Section heading used inside detail screens (e.g. Resident Profile).
export function SectionTitle({ title, theme = LIGHT_THEME }) {
  return <Text style={[styles.sectionTitle, { color: theme.info }]}>{title}</Text>;
}

// Label/value pair laid out two per row. Renders nothing when the backend sent no value.
export function DetailField({ label, value, theme = LIGHT_THEME }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.fieldValue, { color: theme.textPrimary }]}>{String(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  field: { width: '46%' },
  fieldLabel: { fontSize: 11, marginBottom: 2 },
  fieldValue: { fontSize: 14, fontWeight: '600' },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  emojiBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 18,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
});