import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { useSelector } from 'react-redux';
import { getGlucoseReadings, getMedications } from '../../services/firebase/firestoreService';
import { getGlucoseStatusLabel, getGlucoseStatusColor } from '../../utils/glucoseUtils';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 80;
const CHART_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FALLBACK_DATA = [100, 120, 95, 140, 110, 130, 108];

function tsToDate(ts) {
  if (!ts) return new Date(0);
  if (typeof ts.toDate === 'function') return ts.toDate();
  return new Date(ts);
}

function formatTime(ts) {
  const d = tsToDate(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(ts) {
  const d = tsToDate(ts);
  const now = new Date();
  const diffMs = now - d;
  const h = diffMs / 3600000;
  if (h < 24) return `Today, ${formatTime(ts)}`;
  if (h < 48) return `Yesterday, ${formatTime(ts)}`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function MedItem({ med }) {
  return (
    <View style={styles.medItem}>
      <View style={styles.medIcon}>
        <Ionicons name="medkit-outline" size={18} color={colors.primary} />
      </View>
      <View style={styles.medInfo}>
        <Text style={styles.medName}>{med.name}</Text>
        <Text style={styles.medSub}>{med.dosage}{med.frequency ? ` · ${med.frequency}` : ''}</Text>
      </View>
    </View>
  );
}

export default function PatientDetailScreen({ navigation, route }) {
  const { patient } = route.params;
  const { user } = useSelector(s => s.auth);

  const [readings, setReadings] = useState([]);
  const [medications, setMedications] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  useEffect(() => {
    Promise.all([
      getGlucoseReadings(patient.id, 7),
      getMedications(patient.id),
    ]).then(([g, m]) => {
      setReadings(g);
      setMedications(m);
    }).catch(() => {
      Alert.alert('Error', 'Failed to load patient data.');
    }).finally(() => setLoadingData(false));
  }, [patient.id]);

  const latestReading = readings[0] ?? patient.latestReading;
  const latestValue = latestReading?.value;
  const statusColor = latestValue != null ? getGlucoseStatusColor(latestValue) : colors.textSecondary;
  const statusLabel = latestValue != null ? getGlucoseStatusLabel(latestValue) : 'No data';

  const chartData = readings.length >= 2
    ? readings.slice(0, 7).reverse().map(r => r.value)
    : FALLBACK_DATA;

  const initials = (patient.name || '')
    .split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const avgGlucose = readings.length > 0
    ? Math.round(readings.reduce((s, r) => s + r.value, 0) / readings.length)
    : null;

  const inRange = readings.filter(r => r.value >= 70 && r.value <= 180).length;
  const inRangePct = readings.length > 0 ? Math.round((inRange / readings.length) * 100) : null;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Patient Detail</Text>
        <TouchableOpacity
          style={styles.msgHeaderBtn}
          onPress={() => navigation.navigate('ProviderChat', { patient })}
          hitSlop={12}
        >
          <Ionicons name="chatbubble-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Patient card */}
        <View style={styles.patientCard}>
          <View style={styles.patientAvatar}>
            <Text style={styles.patientAvatarText}>{initials}</Text>
          </View>
          <View style={styles.patientInfo}>
            <Text style={styles.patientName}>{patient.name}</Text>
            <Text style={styles.patientEmail}>{patient.email}</Text>
          </View>
        </View>

        {loadingData ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* Latest Glucose */}
            <View style={styles.glucoseCard}>
              <View style={styles.cardDecor} />
              <View style={styles.row}>
                <Text style={styles.cardLabel}>Latest Glucose</Text>
                <View style={[styles.badge, { backgroundColor: `${statusColor}22` }]}>
                  <Text style={[styles.badgeText, { color: statusColor }]}>{statusLabel}</Text>
                </View>
              </View>
              <View style={styles.valueRow}>
                <Text style={styles.glucoseBig}>{latestValue ?? '--'}</Text>
                <Text style={styles.glucoseUnit}>mg/dL</Text>
              </View>
              {latestReading?.timestamp && (
                <View style={styles.timeRow}>
                  <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.timeText}> {formatDate(latestReading.timestamp)}</Text>
                </View>
              )}

              {/* Stats row */}
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{avgGlucose ?? '--'}</Text>
                  <Text style={styles.statLbl}>Avg (mg/dL)</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{inRangePct != null ? `${inRangePct}%` : '--'}</Text>
                  <Text style={styles.statLbl}>In Range</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statVal}>{readings.length}</Text>
                  <Text style={styles.statLbl}>Readings</Text>
                </View>
              </View>
            </View>

            {/* 7-Day Chart */}
            {readings.length >= 2 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>7-Day Trend</Text>
                <LineChart
                  data={{
                    labels: CHART_LABELS,
                    datasets: [{ data: chartData, strokeWidth: 2.5 }],
                  }}
                  width={CHART_WIDTH}
                  height={160}
                  chartConfig={{
                    backgroundGradientFrom: '#fff',
                    backgroundGradientTo: '#fff',
                    color: (o = 1) => `rgba(75,0,130,${o})`,
                    fillShadowGradient: '#4B0082',
                    fillShadowGradientOpacity: 0.12,
                    propsForDots: { r: '5', strokeWidth: '2', stroke: '#4B0082', fill: '#fff' },
                    propsForLabels: { fontSize: 11, fontFamily: fonts.regular },
                  }}
                  bezier
                  withHorizontalLines={false}
                  withVerticalLines={false}
                  style={styles.chart}
                />
              </View>
            )}

            {/* Medications */}
            <Text style={styles.sectionTitle}>Medications</Text>
            <View style={styles.card}>
              {medications.length === 0 ? (
                <Text style={styles.emptyText}>No medications recorded.</Text>
              ) : (
                medications.map(med => <MedItem key={med.id} med={med} />)
              )}
            </View>
          </>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* Message FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('ProviderChat', { patient })}
      >
        <Ionicons name="chatbubble" size={22} color={colors.white} />
        <Text style={styles.fabText}>Message</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary },
  msgHeaderBtn: { padding: 4 },
  scroll: { paddingHorizontal: 24, paddingTop: 20 },
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  patientAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  patientAvatarText: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.white },
  patientInfo: { flex: 1 },
  patientName: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary },
  patientEmail: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  glucoseCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardDecor: {
    position: 'absolute',
    top: -24,
    right: -24,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primaryMuted,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardLabel: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: colors.textSecondary },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 100 },
  badgeText: { fontFamily: fonts.semiBold, fontSize: 12 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 8 },
  glucoseBig: { fontFamily: fonts.bold, fontSize: 52, color: colors.primary },
  glucoseUnit: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary },
  timeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  timeText: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 14,
    marginTop: 4,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, backgroundColor: colors.border },
  statVal: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.primary },
  statLbl: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary, marginBottom: 12 },
  chart: { marginLeft: -8, borderRadius: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary, marginBottom: 10 },
  medItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  medIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primaryMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  medInfo: { flex: 1 },
  medName: { fontFamily: fonts.semiBold, fontSize: fontSize.base, color: colors.textPrimary },
  medSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  emptyText: { fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center', paddingVertical: 16 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingHorizontal: 20,
    paddingVertical: 14,
    shadowColor: colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  fabText: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: colors.white },
});
