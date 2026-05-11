import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { useSelector, useDispatch } from 'react-redux';
import { setReadings } from '../../store/slices/glucoseSlice';
import { setMedications } from '../../store/slices/medicationSlice';
import { getGlucoseReadings, getMedications } from '../../services/firebase/firestoreService';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';
import { getGlucoseStatusLabel, getGlucoseStatusColor } from '../../utils/glucoseUtils';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 80;
const TODAY = new Date().toISOString().slice(0, 10);

const MOCK_READINGS = [85, 120, 95, 140, 108, 130, 108];

function nowMinutes() {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}
function timeToMinutes(time24) {
  const [h, m] = time24.split(':').map(Number);
  return h * 60 + m;
}
function formatTime12(time24) {
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning,';
  if (h < 18) return 'Good Afternoon,';
  return 'Good Evening,';
}

function StatusBadge({ value }) {
  const label = getGlucoseStatusLabel(value);
  const color = getGlucoseStatusColor(value);
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22` }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

function UpNextItem({ iconName, iconBg, borderColor, title, subtitle, timeLabel, action }) {
  return (
    <View style={[styles.upNextItem, { borderLeftColor: borderColor }]}>
      <View style={[styles.upNextIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={iconName} size={20} color={borderColor} />
      </View>
      <View style={styles.upNextInfo}>
        <Text style={styles.upNextTitle}>{title}</Text>
        <Text style={styles.upNextSub}>{subtitle}</Text>
      </View>
      <View style={styles.upNextRight}>
        <Text style={styles.upNextTime}>{timeLabel}</Text>
        {action && <Text style={styles.upNextAction}>{action}</Text>}
      </View>
    </View>
  );
}

function PalWidget({ onPress }) {
  const floatY = useRef(new Animated.Value(0)).current;
  const blinkScale = useRef(new Animated.Value(1)).current;
  const timeoutRef = useRef(null);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, { toValue: -7, duration: 1600, useNativeDriver: true }),
        Animated.timing(floatY, { toValue: 0, duration: 1600, useNativeDriver: true }),
      ])
    ).start();

    const scheduleBlink = () => {
      timeoutRef.current = setTimeout(() => {
        Animated.sequence([
          Animated.timing(blinkScale, { toValue: 0.05, duration: 80, useNativeDriver: true }),
          Animated.timing(blinkScale, { toValue: 1, duration: 100, useNativeDriver: true }),
        ]).start(scheduleBlink);
      }, 2000 + Math.random() * 3000);
    };
    scheduleBlink();
    return () => clearTimeout(timeoutRef.current);
  }, []);

  return (
    <Animated.View style={[palStyles.wrapper, { transform: [{ translateY: floatY }] }]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={palStyles.touch}>
        <View style={palStyles.button}>
          <View style={palStyles.eyes}>
            <Animated.View style={[palStyles.eye, { transform: [{ scaleY: blinkScale }] }]} />
            <Animated.View style={[palStyles.eye, { transform: [{ scaleY: blinkScale }] }]} />
          </View>
          <View style={palStyles.mouth} />
        </View>
        <Text style={palStyles.label}>The Pal</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function DashboardScreen({ navigation }) {
  const { profile, user } = useSelector(s => s.auth);
  const { readings } = useSelector(s => s.glucose);
  const { medications } = useSelector(s => s.medication);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!user?.uid) return;
    getGlucoseReadings(user.uid, 50)
      .then(data => dispatch(setReadings(data)))
      .catch(() => {});
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid || medications.length > 0) return;
    getMedications(user.uid)
      .then(data => dispatch(setMedications(data)))
      .catch(() => {});
  }, [user?.uid]);

  const upNextMeds = medications
    .filter(m => m.lastTakenDate !== TODAY && timeToMinutes(m.times?.[0] ?? '08:00') >= nowMinutes())
    .slice(0, 2);

  const latestValue = readings[0]?.value ?? 108;
  const chartData =
    readings.length >= 7
      ? readings.slice(0, 7).reverse().map(r => r.value)
      : MOCK_READINGS;

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoCircle}>
            <Ionicons name="water-outline" size={16} color={colors.primary} />
          </View>
          <Text style={styles.logoText}>MyGlucoPal</Text>
        </View>
        <TouchableOpacity
          style={styles.sosBtn}
          onPress={() => navigation.navigate('EmergencySOS')}
        >
          <Ionicons name="warning-outline" size={14} color={colors.danger} />
          <Text style={styles.sosBtnText}>SOS</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Greeting */}
        <View style={styles.greeting}>
          <Text style={styles.greetingSub}>{getGreeting()}</Text>
          <Text style={styles.greetingName}>{profile?.name ?? 'Jessica'}</Text>
        </View>

        {/* Latest Glucose Card */}
        <View style={styles.card}>
          <View style={styles.cardDecor} />
          <View style={styles.row}>
            <Text style={styles.cardLabel}>Latest Glucose</Text>
            <StatusBadge value={latestValue} />
          </View>
          <View style={styles.valueRow}>
            <Text style={styles.glucoseBig}>{latestValue}</Text>
            <Text style={styles.glucoseUnit}>mg/dL</Text>
          </View>
          <View style={styles.row}>
            <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.timeText}> Today, {timeStr}</Text>
          </View>
        </View>

        {/* 7 Day Trend Card */}
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.cardTitle}>7 Day Trend</Text>
            <View style={styles.filterRow}>
              <Text style={styles.filterText}>Last 7 Days</Text>
              <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
            </View>
          </View>
          <LineChart
            data={{
              labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
              datasets: [{ data: chartData, strokeWidth: 2.5 }],
            }}
            width={CHART_WIDTH}
            height={160}
            chartConfig={{
              backgroundGradientFrom: '#fff',
              backgroundGradientTo: '#fff',
              color: (o = 1) => `rgba(75,0,130,${o})`,
              fillShadowGradient: '#4B0082',
              fillShadowGradientOpacity: 0.15,
              propsForDots: { r: '5', strokeWidth: '2', stroke: '#4B0082', fill: '#fff' },
              propsForLabels: { fontSize: 11, fontFamily: fonts.regular },
            }}
            bezier
            withHorizontalLines={false}
            withVerticalLines={false}
            style={styles.chart}
          />
        </View>

        {/* Up Next */}
        <Text style={styles.sectionTitle}>Up Next</Text>
        {upNextMeds.length > 0 ? upNextMeds.map(med => (
          <UpNextItem
            key={med.id}
            iconName="medkit-outline"
            iconBg={colors.primaryMuted}
            borderColor={colors.primary}
            title={med.name}
            subtitle={`${med.dosage}${med.notes ? ` • ${med.notes}` : ''}`}
            timeLabel={formatTime12(med.times?.[0] ?? '08:00')}
            action="Take"
          />
        )) : medications.length > 0 ? (
          <UpNextItem
            iconName="checkmark-circle-outline"
            iconBg="#E8F5E9"
            borderColor={colors.secondary}
            title="All medications taken"
            subtitle="Great job staying on track today!"
            timeLabel="Today"
          />
        ) : null}
        <UpNextItem
          iconName="calendar-outline"
          iconBg="#EBF5FB"
          borderColor="#3498DB"
          title="Dr. Smith"
          subtitle="Endocrinologist"
          timeLabel="Tomorrow"
          action="10:00 AM"
        />

        <View style={{ height: 96 }} />
      </ScrollView>

      {/* Pal Widget */}
      <PalWidget onPress={() => navigation.navigate('Chat')} />

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('LogGlucose')}>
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
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 12,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.primary },
  sosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF0F0',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  sosBtnText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.danger },
  scroll: { paddingHorizontal: 24 },
  greeting: { marginTop: 4, marginBottom: 20 },
  greetingSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary },
  greetingName: { fontFamily: fonts.bold, fontSize: fontSize.xxxl, color: colors.primary },
  card: {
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
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  cardLabel: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: colors.textSecondary },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 100 },
  badgeText: { fontFamily: fonts.semiBold, fontSize: 12 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 8 },
  glucoseBig: { fontFamily: fonts.bold, fontSize: 52, color: colors.primary },
  glucoseUnit: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary },
  timeText: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary },
  cardTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  filterText: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: colors.textSecondary },
  chart: { marginLeft: -8, marginTop: 4, borderRadius: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.textPrimary, marginBottom: 12 },
  upNextItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  upNextIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  upNextInfo: { flex: 1 },
  upNextTitle: { fontFamily: fonts.semiBold, fontSize: fontSize.base, color: colors.textPrimary },
  upNextSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  upNextRight: { alignItems: 'flex-end', gap: 4 },
  upNextTime: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: colors.textPrimary },
  upNextAction: { fontFamily: fonts.semiBold, fontSize: fontSize.sm, color: colors.primary },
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

const palStyles = StyleSheet.create({
  wrapper: { position: 'absolute', bottom: 20, left: 20, alignItems: 'center' },
  touch: { alignItems: 'center' },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    shadowColor: colors.primary,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  eyes: { flexDirection: 'row', gap: 10 },
  eye: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#fff',
  },
  mouth: {
    width: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.primary,
    marginTop: 4,
  },
});

