import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { setMedications, removeMedication } from '../../store/slices/medicationSlice';
import { getMedications, markMedicationTaken, deleteMedication } from '../../services/firebase/firestoreService';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

const TODAY = new Date().toISOString().slice(0, 10);

function toAmPm(time24) {
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return { hour: String(hour), min: m === 0 ? '00' : String(m), period };
}

function nowMinutes() {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}

function timeToMinutes(time24) {
  const [h, m] = time24.split(':').map(Number);
  return h * 60 + m;
}

function MedCard({ med, onTake, onDelete }) {
  const takenToday = med.lastTakenDate === TODAY;
  const firstTime = med.times?.[0] ?? '08:00';
  const { hour, min, period } = toAmPm(firstTime);
  const missed = !takenToday && timeToMinutes(firstTime) < nowMinutes();

  return (
    <View style={[styles.medCard, missed && !takenToday && styles.medCardMissed, takenToday && styles.medCardDone]}>
      <View style={styles.timeBlock}>
        <Text style={styles.timePeriod}>{period}</Text>
        <Text style={[styles.timeValue, takenToday && styles.timeValueDone]}>{hour}:{min}</Text>
      </View>

      <View style={styles.medInfo}>
        <Text style={[styles.medName, takenToday && styles.medNameDone]}>{med.name}</Text>
        <Text style={styles.medSub}>
          {med.dosage}{med.notes ? ` • ${med.notes}` : ''}
        </Text>
      </View>

      {takenToday ? (
        <Ionicons name="checkmark-circle" size={28} color={colors.primary} />
      ) : (
        <View style={styles.actions}>
          <TouchableOpacity style={styles.takeBtn} onPress={() => onTake(med)}>
            <Text style={styles.takeBtnText}>Take</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete(med)} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function RemindersScreen({ navigation }) {
  const { user } = useSelector(s => s.auth);
  const { medications } = useSelector(s => s.medication);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;
    getMedications(user.uid)
      .then(data => dispatch(setMedications(data)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.uid]);

  const handleTake = async (med) => {
    try {
      await markMedicationTaken(med.id, TODAY);
      dispatch(setMedications(
        medications.map(m => m.id === med.id ? { ...m, lastTakenDate: TODAY } : m)
      ));
    } catch {
      Alert.alert('Error', 'Could not mark as taken. Try again.');
    }
  };

  const handleDelete = (med) => {
    Alert.alert('Delete Medication', `Remove ${med.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteMedication(med.id);
            dispatch(removeMedication(med.id));
          } catch {
            Alert.alert('Error', 'Could not delete medication.');
          }
        },
      },
    ]);
  };

  const missed = medications.filter(m =>
    m.lastTakenDate !== TODAY && timeToMinutes(m.times?.[0] ?? '08:00') < nowMinutes()
  );
  const upNext = medications.filter(m =>
    m.lastTakenDate !== TODAY && timeToMinutes(m.times?.[0] ?? '08:00') >= nowMinutes()
  );
  const completed = medications.filter(m => m.lastTakenDate === TODAY);
  const doneCount = completed.length;
  const totalCount = medications.length;

  const today = new Date();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerDate}>
            TODAY, {today.toLocaleDateString([], { month: 'short', day: 'numeric' }).toUpperCase()}
          </Text>
          <Text style={styles.headerTitle}>Reminders</Text>
        </View>
        {totalCount > 0 && (
          <View style={styles.doneBadge}>
            <Text style={styles.doneBadgeText}>{doneCount}/{totalCount} Done</Text>
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {loading && (
          <Text style={styles.emptyText}>Loading medications...</Text>
        )}

        {!loading && medications.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="medkit-outline" size={52} color={colors.border} />
            <Text style={styles.emptyTitle}>No medications yet</Text>
            <Text style={styles.emptyText}>Tap + to add your first medication reminder</Text>
          </View>
        )}

        {missed.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Missed</Text>
            {missed.map(med => (
              <MedCard key={med.id} med={med} onTake={handleTake} onDelete={handleDelete} />
            ))}
          </>
        )}

        {upNext.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Up Next</Text>
            {upNext.map(med => (
              <MedCard key={med.id} med={med} onTake={handleTake} onDelete={handleDelete} />
            ))}
          </>
        )}

        {completed.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Completed Today</Text>
            {completed.map(med => (
              <MedCard key={med.id} med={med} onTake={handleTake} onDelete={handleDelete} />
            ))}
          </>
        )}

        <View style={{ height: 96 }} />
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddMedication')}
      >
        <Ionicons name="add" size={30} color={colors.white} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerDate: { fontFamily: fonts.medium, fontSize: fontSize.xs, color: colors.textSecondary, letterSpacing: 0.8 },
  headerTitle: { fontFamily: fonts.bold, fontSize: fontSize.xxl, color: colors.textPrimary, marginTop: 2 },
  doneBadge: { backgroundColor: colors.primaryMuted, borderRadius: 100, paddingHorizontal: 14, paddingVertical: 6 },
  doneBadgeText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
  scroll: { paddingHorizontal: 24 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary, marginBottom: 10, marginTop: 4 },
  medCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  medCardMissed: { borderLeftWidth: 4, borderLeftColor: colors.danger, backgroundColor: '#FFF5F5' },
  medCardDone: { opacity: 0.7 },
  timeBlock: { alignItems: 'center', minWidth: 44 },
  timePeriod: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary },
  timeValue: { fontFamily: fonts.bold, fontSize: fontSize.xl, color: colors.primary, lineHeight: 28 },
  timeValueDone: { color: colors.textSecondary },
  medInfo: { flex: 1 },
  medName: { fontFamily: fonts.semiBold, fontSize: fontSize.base, color: colors.textPrimary },
  medNameDone: { color: colors.textSecondary, textDecorationLine: 'line-through' },
  medSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  takeBtn: {
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  takeBtnText: { fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  emptyState: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.textSecondary },
  emptyText: { fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center' },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
