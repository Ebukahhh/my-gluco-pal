import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { logoutUser } from '../../services/firebase/authService';
import {
  getConnectedPatients, connectPatient, getGlucoseReadings,
} from '../../services/firebase/firestoreService';
import { getGlucoseStatusLabel, getGlucoseStatusColor } from '../../utils/glucoseUtils';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

function tsToDate(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  return new Date(ts);
}

function timeAgo(ts) {
  const date = tsToDate(ts);
  if (!date) return '';
  const diffMs = Date.now() - date.getTime();
  const h = diffMs / 3600000;
  if (h < 1) return 'Just now';
  if (h < 24) return `${Math.floor(h)}h ago`;
  if (h < 48) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function getInitials(name = '') {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function PatientCard({ patient, onPress }) {
  const reading = patient.latestReading;
  const statusColor = reading ? getGlucoseStatusColor(reading.value) : colors.textSecondary;
  const statusLabel = reading ? getGlucoseStatusLabel(reading.value) : null;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.cardAvatar}>
        <Text style={styles.cardAvatarText}>{getInitials(patient.name)}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{patient.name}</Text>
        {reading ? (
          <Text style={styles.cardSub}>
            {reading.value} mg/dL · {timeAgo(reading.timestamp)}
          </Text>
        ) : (
          <Text style={styles.cardSub}>No readings yet</Text>
        )}
      </View>
      {statusLabel && (
        <View style={[styles.badge, { backgroundColor: `${statusColor}20` }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} style={{ marginLeft: 4 }} />
    </TouchableOpacity>
  );
}

export default function ProviderDashboardScreen({ navigation }) {
  const { profile, user } = useSelector(s => s.auth);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addVisible, setAddVisible] = useState(false);
  const [patientIdInput, setPatientIdInput] = useState('');
  const [adding, setAdding] = useState(false);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const profiles = await getConnectedPatients(user.uid);
      const withReadings = await Promise.all(
        profiles.map(async (p) => {
          const readings = await getGlucoseReadings(p.id, 1);
          return { ...p, latestReading: readings[0] ?? null };
        })
      );
      setPatients(withReadings);
    } catch {
      Alert.alert('Error', 'Failed to load patients. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user.uid]);

  useEffect(() => { loadPatients(); }, [loadPatients]);

  const handleAddPatient = async () => {
    const id = patientIdInput.trim();
    if (!id) return;
    setAdding(true);
    try {
      const patient = await connectPatient(user.uid, id);
      const readings = await getGlucoseReadings(patient.id, 1);
      setPatients(prev => [...prev, { ...patient, latestReading: readings[0] ?? null }]);
      setAddVisible(false);
      setPatientIdInput('');
      Alert.alert('Patient Added', `${patient.name} has been connected to your account.`);
    } catch (e) {
      Alert.alert('Error', e.message || 'Could not add patient. Check the ID and try again.');
    } finally {
      setAdding(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoCircle}>
            <Ionicons name="medical" size={14} color={colors.primary} />
          </View>
          <Text style={styles.logoText}>MyGlucoPal</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn} hitSlop={12}>
          <Ionicons name="log-out-outline" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Provider Identity */}
      <View style={styles.identityCard}>
        <View style={styles.providerAvatar}>
          <Text style={styles.providerAvatarText}>{getInitials(profile?.name)}</Text>
        </View>
        <View style={styles.providerInfo}>
          <Text style={styles.providerName}>{profile?.name ?? 'Provider'}</Text>
          <Text style={styles.providerMeta}>
            {[profile?.specialization, profile?.institution].filter(Boolean).join(' · ') || 'Healthcare Provider'}
          </Text>
        </View>
      </View>

      {/* Patients section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          My Patients{patients.length > 0 ? ` (${patients.length})` : ''}
        </Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddVisible(true)}>
          <Ionicons name="add" size={18} color={colors.white} />
          <Text style={styles.addBtnText}>Add Patient</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      ) : patients.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={56} color={colors.border} />
          <Text style={styles.emptyTitle}>No patients yet</Text>
          <Text style={styles.emptySub}>
            Ask your patients to share their Patient ID from their Profile screen, then tap "Add Patient" above.
          </Text>
        </View>
      ) : (
        <FlatList
          data={patients}
          keyExtractor={p => p.id}
          renderItem={({ item }) => (
            <PatientCard
              patient={item}
              onPress={() => navigation.navigate('PatientDetail', { patient: item })}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add Patient Modal */}
      <Modal visible={addVisible} transparent animationType="slide" onRequestClose={() => setAddVisible(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={() => setAddVisible(false)}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Add Patient</Text>
            <Text style={styles.modalSub}>
              Ask your patient to go to Profile → Patient ID and share the ID with you.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Paste Patient ID here"
              placeholderTextColor={colors.textSecondary}
              value={patientIdInput}
              onChangeText={setPatientIdInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[styles.modalBtn, (!patientIdInput.trim() || adding) && styles.modalBtnDim]}
              onPress={handleAddPatient}
              disabled={!patientIdInput.trim() || adding}
            >
              <Text style={styles.modalBtnText}>{adding ? 'Adding...' : 'Add Patient'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCancel} onPress={() => setAddVisible(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 12,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.primary },
  logoutBtn: { padding: 4 },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    marginHorizontal: 24,
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  providerAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  providerAvatarText: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.white },
  providerInfo: { flex: 1 },
  providerName: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary },
  providerMeta: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  sectionTitle: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.textPrimary },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  addBtnText: { fontFamily: fonts.semiBold, fontSize: fontSize.sm, color: colors.white },
  list: { paddingHorizontal: 24, paddingBottom: 32 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardAvatarText: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: colors.primary },
  cardInfo: { flex: 1 },
  cardName: { fontFamily: fonts.semiBold, fontSize: fontSize.base, color: colors.textPrimary },
  cardSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100 },
  badgeText: { fontFamily: fonts.semiBold, fontSize: 12 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.textPrimary, marginTop: 16 },
  emptySub: { fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    paddingBottom: 40,
  },
  modalTitle: { fontFamily: fonts.bold, fontSize: fontSize.xl, color: colors.textPrimary, marginBottom: 8 },
  modalSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: 20, lineHeight: 20 },
  modalInput: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    marginBottom: 16,
  },
  modalBtn: {
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  modalBtnDim: { opacity: 0.5 },
  modalBtnText: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
  modalCancel: { alignItems: 'center', paddingVertical: 8 },
  modalCancelText: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary },
});
