import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { addReading } from '../../store/slices/glucoseSlice';
import { addGlucoseReading } from '../../services/firebase/firestoreService';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

const CONTEXTS = [
  { id: 'before_meal', label: 'Before Meal', icon: 'restaurant-outline' },
  { id: 'after_meal', label: 'After Meal', icon: 'cut-outline' },
  { id: 'bedtime', label: 'Bedtime', icon: 'moon-outline' },
  { id: 'exercise', label: 'Exercise', icon: 'barbell-outline' },
];

const MOODS = [
  { id: 'great', emoji: '😁', label: 'Great' },
  { id: 'good', emoji: '🙂', label: 'Good' },
  { id: 'okay', emoji: '😐', label: 'Okay' },
  { id: 'low', emoji: '😕', label: 'Low' },
];

export default function LogGlucoseScreen({ navigation }) {
  const [value, setValue] = useState(100);
  const [context, setContext] = useState('before_meal');
  const [mood, setMood] = useState(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const { user } = useSelector(s => s.auth);
  const dispatch = useDispatch();

  const increment = () => setValue(v => Math.min(v + 1, 600));
  const decrement = () => setValue(v => Math.max(v - 1, 20));

  const handleSave = async () => {
    setSaving(true);
    const reading = {
      value,
      context,
      mood,
      note: note.trim(),
      timestamp: new Date().toISOString(),
    };
    try {
      await addGlucoseReading(user.uid, reading);
      dispatch(addReading(reading));
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', e?.message ?? 'Failed to save reading. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const now = new Date();
  const dateStr = now.toLocaleDateString([], { month: 'short', day: 'numeric' });
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Ionicons name="close" size={26} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Log Glucose</Text>
        <TouchableOpacity>
          <Text style={styles.historyLink}>History</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Number Spinner */}
        <View style={styles.spinnerWrap}>
          <View style={styles.spinnerRow}>
            <Text style={styles.valueText}>{value}</Text>
            <View style={styles.cursor} />
            <View style={styles.arrows}>
              <TouchableOpacity onPress={increment} style={styles.arrowBtn}>
                <Ionicons name="caret-up-outline" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={decrement} style={styles.arrowBtn}>
                <Ionicons name="caret-down-outline" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.unit}>mg/dL</Text>
          </View>
          <Text style={styles.spinnerLabel}>Blood Sugar Level</Text>
        </View>

        {/* Context */}
        <Text style={styles.sectionLabel}>Context</Text>
        <View style={styles.contextGrid}>
          {CONTEXTS.map(ctx => (
            <TouchableOpacity
              key={ctx.id}
              style={[styles.ctxBtn, context === ctx.id && styles.ctxBtnActive]}
              onPress={() => setContext(ctx.id)}
            >
              <Ionicons
                name={ctx.icon}
                size={17}
                color={context === ctx.id ? colors.primary : colors.textSecondary}
              />
              <Text style={[styles.ctxText, context === ctx.id && styles.ctxTextActive]}>
                {ctx.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Mood */}
        <Text style={styles.sectionLabel}>How are you feeling?</Text>
        <View style={styles.moodRow}>
          {MOODS.map(m => (
            <TouchableOpacity
              key={m.id}
              style={[styles.moodBtn, mood === m.id && styles.moodBtnActive]}
              onPress={() => setMood(m.id)}
            >
              <Text style={styles.moodEmoji}>{m.emoji}</Text>
              <Text style={[styles.moodLabel, mood === m.id && styles.moodLabelActive]}>
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Note */}
        <TextInput
          style={styles.noteInput}
          placeholder="Add a note (optional)..."
          placeholderTextColor={colors.textSecondary}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={200}
        />

        {/* Timestamp */}
        <View style={styles.timestampRow}>
          <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.timestampText}>{dateStr}, {timeStr}</Text>
          <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Save Button */}
      <View style={styles.saveDock}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDim]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Log'}</Text>
          {!saving && <Ionicons name="checkmark" size={20} color={colors.white} />}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  title: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.primary },
  historyLink: { fontFamily: fonts.semiBold, fontSize: fontSize.base, color: colors.primary },
  scroll: { paddingHorizontal: 24, paddingBottom: 40 },
  spinnerWrap: { alignItems: 'center', paddingVertical: 28 },
  spinnerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  valueText: {
    fontFamily: fonts.bold,
    fontSize: 80,
    color: '#CFCFCF',
    letterSpacing: -2,
    minWidth: 140,
    textAlign: 'right',
  },
  cursor: { width: 2.5, height: 76, backgroundColor: colors.secondary, marginHorizontal: 2 },
  arrows: { gap: 2 },
  arrowBtn: { padding: 4 },
  unit: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary, marginLeft: 4 },
  spinnerLabel: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textSecondary,
    marginTop: 10,
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    marginBottom: 12,
    marginTop: 4,
  },
  contextGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  ctxBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 100,
    paddingVertical: 11,
    paddingHorizontal: 18,
    backgroundColor: colors.surface,
  },
  ctxBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  ctxText: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary },
  ctxTextActive: { color: colors.primary },
  moodRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  moodBtn: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 14 },
  moodBtnActive: { backgroundColor: colors.primaryMuted },
  moodEmoji: { fontSize: 30 },
  moodLabel: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary },
  moodLabelActive: { fontFamily: fonts.medium, color: colors.primary },
  noteInput: {
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    marginBottom: 16,
    minHeight: 56,
  },
  timestampRow: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center' },
  timestampText: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary },
  saveDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingVertical: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  saveBtnDim: { opacity: 0.6 },
  saveBtnText: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
});
