import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme } from '../theme/ThemeContext';

// Bottom-sheet form used for floors, rooms and beds.
export default function FormSheet({ visible, title, onClose, onSubmit, submitting, submitLabel = 'Save', children }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => !submitting && onClose()}>
      {/* Android resizes the window for the keyboard (adjustResize), so only iOS needs padding. */}
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => !submitting && onClose()} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.primaryBorder }]}>
          <View style={[styles.handle, { backgroundColor: colors.primaryBorder }]} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }}>
            {children}
          </ScrollView>
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onClose}
              disabled={submitting}
              style={[styles.btn, styles.cancelBtn, { borderColor: colors.border }]}
            >
              <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onSubmit}
              disabled={submitting}
              style={[styles.btn, { backgroundColor: colors.primary, opacity: submitting ? 0.7 : 1 }]}
            >
              {submitting ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <Text style={{ color: colors.onPrimary, fontWeight: '800' }}>{submitLabel}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetField({ label, value, onChangeText, error, required, keyboardType, placeholder, autoCapitalize, multiline }) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
      </Text>
      <TextInput
        value={String(value ?? '')}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType || 'default'}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        style={[
          styles.input,
          multiline && { minHeight: 70, textAlignVertical: 'top', paddingTop: 10 },
          { color: colors.textPrimary, backgroundColor: colors.inputBg, borderColor: error ? colors.danger : colors.inputBorder },
        ]}
      />
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

export function SheetChips({ label, options, value, onChange, error, required, renderLabel }) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {options.map((opt) => {
          const id = typeof opt === 'string' ? opt : opt.id;
          const active = value === id;
          return (
            <TouchableOpacity
              key={id}
              onPress={() => onChange(id)}
              style={[
                styles.chip,
                { backgroundColor: active ? colors.primary : colors.surfaceElevated, borderColor: active ? colors.primary : colors.border },
              ]}
            >
              <Text style={{ color: active ? colors.onPrimary : colors.textSecondary, fontSize: 12, fontWeight: '700' }}>
                {renderLabel ? renderLabel(opt) : typeof opt === 'string' ? opt.replace(/_/g, ' ') : opt.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10, 10, 10, 0.55)' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 20,
    paddingBottom: 28,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '800', marginBottom: 14 },
  field: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 5 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 46, fontSize: 14 },
  error: { fontSize: 11, fontWeight: '600', marginTop: 3 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 16, marginRight: 6, borderWidth: 1 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  btn: { flex: 1, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { borderWidth: 1 },
});
