import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { addMedication as addMedicationAction } from '../../store/slices/medicationSlice';
import { addMedication } from '../../services/firebase/firestoreService';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

const FREQUENCIES = [
  { id: 'daily', label: 'Once Daily' },
  { id: 'twice_daily', label: 'Twice Daily' },
  { id: 'three_times', label: '3x Daily' },
  { id: 'weekly', label: 'Weekly' },
];

const TIME_SLOTS = [
  { id: 'morning', label: 'Morning', time: '08:00', icon: 'sunny-outline' },
  { id: 'noon', label: 'Noon', time: '12:00', icon: 'partly-sunny-outline' },
  { id: 'evening', label: 'Evening', time: '18:00', icon: 'moon-outline' },
  { id: 'bedtime', label: 'Bedtime', time: '22:00', icon: 'bed-outline' },
];

export default function AddMedicationScreen({ navigation }) {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('daily');
  const [selectedTimes, setSelectedTimes] = useState(['morning']);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const { user } = useSelector(s => s.auth);
  const dispatch = useDispatch();

  const toggleTime = (id) => {
    setSelectedTimes(prev =>
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Missing Field', 'Please enter the medication name.');
      return;
    }
    if (!dosage.trim()) {
      Alert.alert('Missing Field', 'Please enter the dosage.');
      return;
    }
    if (selectedTimes.length === 0) {
      Alert.alert('Missing Field', 'Please select at least one reminder time.');
      return;
    }

    setSaving(true);
    const times = TIME_SLOTS.filter(s => selectedTimes.includes(s.id)).map(s => s.time);
    const medication = {
      name: name.trim(),
      dosage: dosage.trim(),
      frequency,
      times,
      timeLabels: selectedTimes,
      notes: notes.trim(),
      lastTakenDate: null,
    };

    try {
      const ref = await addMedication(user.uid, medication);
      dispatch(addMedicationAction({ id: ref.id, ...medication }));
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', e?.message ?? 'Failed to save medication.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
            <Ionicons name="close" size={26} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Add Medication</Text>
          <View style={{ width: 26 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Name */}
          <Text style={styles.label}>Medication Name</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="medkit-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. Metformin"
              placeholderTextColor={colors.textSecondary}
              value={name}
              onChangeText={setName}
            />
          </View>

          {/* Dosage */}
          <Text style={styles.label}>Dosage</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="flask-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. 500mg"
              placeholderTextColor={colors.textSecondary}
              value={dosage}
              onChangeText={setDosage}
            />
          </View>

          {/* Frequency */}
          <Text style={styles.label}>Frequency</Text>
          <View style={styles.chipRow}>
            {FREQUENCIES.map(f => (
              <TouchableOpacity
                key={f.id}
                style={[styles.chip, frequency === f.id && styles.chipActive]}
                onPress={() => setFrequency(f.id)}
              >
                <Text style={[styles.chipText, frequency === f.id && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Reminder Times */}
          <Text style={styles.label}>Reminder Times</Text>
          <View style={styles.timeGrid}>
            {TIME_SLOTS.map(slot => {
              const active = selectedTimes.includes(slot.id);
              return (
                <TouchableOpacity
                  key={slot.id}
                  style={[styles.timeCard, active && styles.timeCardActive]}
                  onPress={() => toggleTime(slot.id)}
                >
                  <Ionicons
                    name={slot.icon}
                    size={22}
                    color={active ? colors.primary : colors.textSecondary}
                  />
                  <Text style={[styles.timeLabel, active && styles.timeLabelActive]}>{slot.label}</Text>
                  <Text style={[styles.timeValue, active && styles.timeValueActive]}>{slot.time}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Notes */}
          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="e.g. Take with food"
            placeholderTextColor={colors.textSecondary}
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={150}
          />

          <View style={{ height: 120 }} />
        </ScrollView>

        {/* Save */}
        <View style={styles.saveDock}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDim]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Add Medication'}</Text>
            {!saving && <Ionicons name="checkmark" size={20} color={colors.white} />}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  scroll: { paddingHorizontal: 24, paddingBottom: 40 },
  label: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.textPrimary, marginBottom: 10, marginTop: 20 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.background,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textPrimary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 100,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: colors.surface,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  chipText: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: colors.textSecondary },
  chipTextActive: { color: colors.primary },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  timeCard: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.background,
  },
  timeCardActive: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  timeLabel: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: colors.textSecondary },
  timeLabelActive: { color: colors.primary },
  timeValue: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.textSecondary },
  timeValueActive: { color: colors.primary },
  notesInput: {
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    minHeight: 72,
  },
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
