import { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, G } from 'react-native-svg';
import { useSelector } from 'react-redux';
import { logSOSEvent } from '../services/firebase/firestoreService';
import { colors } from '../theme/colors';
import { fonts, fontSize } from '../theme/typography';

const TOTAL = 5;
const SIZE = 200;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * RADIUS;

export default function EmergencySOSScreen({ navigation }) {
  const [countdown, setCountdown] = useState(TOTAL);
  const [triggered, setTriggered] = useState(false);
  const hasFiredRef = useRef(false);

  const { user } = useSelector(s => s.auth);
  const { readings } = useSelector(s => s.glucose);
  const latestReading = readings[0] ?? null;
  const latestValue = latestReading?.value ?? null;

  useEffect(() => {
    if (triggered) return;
    if (countdown <= 0) {
      setTriggered(true);
      if (!hasFiredRef.current && user?.uid) {
        hasFiredRef.current = true;
        logSOSEvent(user.uid, {
          latestGlucoseValue: latestValue,
          triggeredAt: new Date().toISOString(),
        }).catch(() => {});
      }
      return;
    }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, triggered]);

  const dashOffset = C * (countdown / TOTAL);

  const handleCancel = () => navigation.goBack();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoCircle}>
            <Ionicons name="water-outline" size={14} color={colors.primary} />
          </View>
          <Text style={styles.logoText}>MyGlucoPal</Text>
        </View>
        <Text style={styles.headerTitle}>Emergency SOS</Text>
        <Text style={styles.headerSub}>
          {triggered
            ? 'Alert sent to your emergency contacts.'
            : 'Contacting your emergency contacts and emergency services in...'}
        </Text>
      </View>

      {/* Countdown ring */}
      <View style={styles.ringWrap}>
        <Svg width={SIZE} height={SIZE}>
          <G rotation="-90" origin={`${SIZE / 2}, ${SIZE / 2}`}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke="#FDECEA" strokeWidth={STROKE} fill="none" />
            <Circle
              cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
              stroke={colors.danger}
              strokeWidth={STROKE}
              fill="none"
              strokeDasharray={`${dashOffset} ${C - dashOffset}`}
              strokeDashoffset={0}
              strokeLinecap="round"
            />
          </G>
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.ringCenter]}>
          {triggered ? (
            <Ionicons name="checkmark-circle" size={64} color={colors.danger} />
          ) : (
            <>
              <Text style={styles.countdownNum}>{countdown}</Text>
              <Text style={styles.countdownLabel}>SECONDS</Text>
            </>
          )}
        </View>
      </View>

      {/* Alert info */}
      <View style={styles.alertCard}>
        <Ionicons name="warning" size={20} color={colors.danger} />
        <View style={{ flex: 1 }}>
          <Text style={styles.alertTitle}>
            {triggered ? 'SOS Alert Sent' : 'Severe Hypoglycemia Detected'}
          </Text>
          <Text style={styles.alertSub}>
            {latestValue != null
              ? `Last reading: ${latestValue} mg/dL`
              : 'No recent readings on record'}
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
          <Ionicons name="close" size={20} color={colors.white} />
          <Text style={styles.cancelText}>Cancel Emergency Call</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleCancel}>
          <Text style={styles.falseAlarmText}>I'm okay, false alarm</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface, alignItems: 'center', paddingHorizontal: 24 },
  header: { alignItems: 'center', marginTop: 8, marginBottom: 32 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  logoCircle: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  logoText: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.primary },
  headerTitle: { fontFamily: fonts.bold, fontSize: fontSize.xxl, color: colors.textPrimary },
  headerSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  ringWrap: { width: SIZE, height: SIZE, marginBottom: 32 },
  ringCenter: { justifyContent: 'center', alignItems: 'center' },
  countdownNum: { fontFamily: fonts.bold, fontSize: 56, color: colors.danger },
  countdownLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.textSecondary, letterSpacing: 1 },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FDECEA',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    marginBottom: 32,
  },
  alertTitle: { fontFamily: fonts.semiBold, fontSize: fontSize.base, color: colors.danger },
  alertSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  actions: { width: '100%', gap: 16, alignItems: 'center' },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.danger,
    borderRadius: 100,
    paddingVertical: 18,
    width: '100%',
  },
  cancelText: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
  falseAlarmText: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary },
});
