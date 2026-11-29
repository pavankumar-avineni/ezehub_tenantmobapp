import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';

// Header with a back arrow, matching the custom headers on Buildings, Bed Map, etc.
// `onBack` decides where back goes (tab roots go Home, stack screens go to the previous screen).
export default function BackHeader({ title, onBack, right = null, applyTopInset = true }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, applyTopInset && { paddingTop: insets.top + 8 }]}>
      <TouchableOpacity
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
      </TouchableOpacity>
      <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>{title}</Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', marginHorizontal: 8 },
  right: { minWidth: 38, alignItems: 'flex-end' },
});
