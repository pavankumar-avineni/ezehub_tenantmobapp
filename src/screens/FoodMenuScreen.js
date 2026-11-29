// C:\ezehub\src\screens\FoodMenuScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import RevealCard from '../components/RevealCard';
import StatusBadge from '../components/StatusBadge';
import { logAction } from '../utils/logger';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const INITIAL_MENU = {
  Mon: {
    breakfast: 'Idli, Medu Vada, Sambar & Coconut Chutney',
    lunch: 'Steamed Rice, Dal Tadka, Aloo Gobi & Curd',
    dinner: 'Chapati, Paneer Butter Masala & Jeera Rice',
  },
  Tue: {
    breakfast: 'Masala Dosa, Kara Chutney & Filter Coffee',
    lunch: 'Sambar Rice, Potato Fry, Papad & Buttermilk',
    dinner: 'Phulka, Egg Curry / Malai Kofta & Salad',
  },
  Wed: {
    breakfast: 'Pongal, Vadai, Sambar & Ginger Chutney',
    lunch: 'Veg Pulao, Raita, Gobi Manchurian & Dal',
    dinner: 'Chapati, Chicken Masala / Kadai Paneer',
  },
  Thu: {
    breakfast: 'Poori Masala & Semiya Kesari',
    lunch: 'Steamed Rice, Mor Kuzhambu, Beans Poriyal',
    dinner: 'Parotta, Veg Salna & Curd Rice',
  },
  Fri: {
    breakfast: 'Rava Upma, Coconut Chutney & Boiled Egg',
    lunch: 'Bisi Bele Bath, Boondi Raita & Chips',
    dinner: 'Chapati, Chana Masala & Tomato Rice',
  },
  Sat: {
    breakfast: 'Chole Bhature & Sweet Lassi',
    lunch: 'Lemon Rice, Curd Rice & Aviyal',
    dinner: 'Ghee Roast Dosa, Sambar & Chutney',
  },
  Sun: {
    breakfast: 'Aloo Paratha, Curd & Pickle',
    lunch: 'Chicken Biryani / Paneer Biryani, Raita & Bread Halwa',
    dinner: 'Light Khichdi, Papad & Pickle',
  },
};

export default function FoodMenuScreen({ navigation }) {
  const { colors } = useTheme();
  const [selectedDay, setSelectedDay] = useState('Wed');
  const [menu, setMenu] = useState(INITIAL_MENU);
  const [editingMeal, setEditingMeal] = useState(null);
  const [draftText, setDraftText] = useState('');

  const openEditor = (mealKey) => {
    setEditingMeal(mealKey);
    setDraftText(menu[selectedDay][mealKey]);
  };

  const saveMeal = () => {
    if (!editingMeal || !draftText.trim()) return;
    setMenu((prev) => ({
      ...prev,
      [selectedDay]: {
        ...prev[selectedDay],
        [editingMeal]: draftText.trim(),
      },
    }));
    logAction?.('UPDATE_FOOD_MENU', { day: selectedDay, meal: editingMeal, dish: draftText.trim() });
    setEditingMeal(null);
  };

  const dayMenu = menu[selectedDay];
  const meals = [
    { key: 'breakfast', emoji: '🌅', label: 'Breakfast', time: '7:30 AM – 9:30 AM', dish: dayMenu.breakfast },
    { key: 'lunch', emoji: '☀️', label: 'Lunch', time: '12:30 PM – 2:30 PM', dish: dayMenu.lunch },
    { key: 'dinner', emoji: '🌙', label: 'Dinner', time: '7:30 PM – 9:30 PM', dish: dayMenu.dinner },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.backText, { color: colors.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>🍛 Weekly Food Menu</Text>
        <View style={{ width: 38 }} />
      </View>

      {/* Day Pills */}
      <View style={styles.dayStrip}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayScroll}>
          {DAYS.map((day) => {
            const active = day === selectedDay;
            return (
              <TouchableOpacity
                key={day}
                onPress={() => setSelectedDay(day)}
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.dayText, { color: active ? '#090D16' : colors.textPrimary }]}>{day}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {meals.map((meal, idx) => (
          <RevealCard key={`${selectedDay}-${meal.key}`} delay={idx * 65}>
            <View style={[styles.mealCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.mealTop}>
                <View style={styles.mealTitleRow}>
                  <Text style={{ fontSize: 22 }}>{meal.emoji}</Text>
                  <View>
                    <Text style={[styles.mealLabel, { color: colors.textPrimary }]}>{meal.label}</Text>
                    <Text style={[styles.mealTime, { color: colors.textSecondary }]}>{meal.time}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => openEditor(meal.key)}
                  style={[styles.editChip, { backgroundColor: colors.surfaceElevated }]}
                >
                  <Text style={[styles.editText, { color: colors.primary }]}>Edit</Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.dishText, { color: colors.textPrimary }]}>{meal.dish}</Text>
              <View style={{ marginTop: 10 }}>
                <StatusBadge label="PUBLISHED TO TENANTS" variant="success" theme={colors} />
              </View>
            </View>
          </RevealCard>
        ))}
      </ScrollView>

      {/* Edit Dish Modal */}
      <Modal visible={Boolean(editingMeal)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Update {selectedDay} {editingMeal}
            </Text>
            <TextInput
              value={draftText}
              onChangeText={setDraftText}
              multiline
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setEditingMeal(null)}
                style={[styles.btn, { borderWidth: 1, borderColor: colors.border }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={saveMeal} style={[styles.btn, { backgroundColor: colors.primary }]}>
                <Text style={{ color: '#090D16', fontWeight: '800' }}>Save Menu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  dayStrip: { paddingBottom: 12 },
  dayScroll: { paddingHorizontal: 16, gap: 8 },
  dayPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  dayText: { fontSize: 13, fontWeight: '800' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  mealCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  mealTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mealTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mealLabel: { fontSize: 15, fontWeight: '800' },
  mealTime: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  editChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  editText: { fontSize: 12, fontWeight: '800' },
  dishText: { fontSize: 14, fontWeight: '600', marginTop: 12, lineHeight: 20 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800', textTransform: 'capitalize' },
  input: {
    minHeight: 80,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});