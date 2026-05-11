import { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-chart-kit';
import Svg, { Circle, G } from 'react-native-svg';
import { useSelector, useDispatch } from 'react-redux';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getGlucoseReadings } from '../../services/firebase/firestoreService';
import { setReadings } from '../../store/slices/glucoseSlice';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 80;

function toDate(timestamp) {
  if (!timestamp) return new Date(0);
  if (typeof timestamp.toDate === 'function') return timestamp.toDate();
  return new Date(timestamp);
}

function localDateStr(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function DonutChart({ data, size = 150, strokeWidth = 22, centerLabel, centerSub }) {
  const radius = (size - strokeWidth) / 2;
  const C = 2 * Math.PI * radius;
  let cum = 0;
  const hasSegments = data.some(s => s.percent > 0);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke="#F0F0F0" strokeWidth={strokeWidth} fill="none"
          />
          {hasSegments && data.map((seg, i) => {
            const dash = (seg.percent / 100) * C;
            const offset = -(cum / 100) * C;
            cum += seg.percent;
            return (
              <Circle
                key={i}
                cx={size / 2} cy={size / 2} r={radius}
                stroke={seg.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </G>
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.donutCenter]}>
        <Text style={styles.donutPct}>{centerLabel}</Text>
        <Text style={styles.donutLabel}>{centerSub}</Text>
      </View>
    </View>
  );
}

function InsightCard({ item }) {
  return (
    <TouchableOpacity style={styles.insightCard}>
      <View style={[styles.insightIcon, { backgroundColor: item.iconBg }]}>
        <Ionicons name={item.icon} size={22} color={item.color} />
      </View>
      <View style={styles.insightInfo}>
        <Text style={styles.insightTitle}>{item.title}</Text>
        <Text style={styles.insightDesc}>{item.desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

export default function AnalyticsScreen() {
  const dispatch = useDispatch();
  const { user, profile } = useSelector(s => s.auth);
  const { readings } = useSelector(s => s.glucose);

  useEffect(() => {
    if (!user?.uid || readings.length > 0) return;
    getGlucoseReadings(user.uid, 100)
      .then(data => dispatch(setReadings(data)))
      .catch(() => {});
  }, [user?.uid]);

  // ── Weekly bar chart (last 7 days) ──────────────────────────────
  const now = new Date();
  const days7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    return d;
  });
  const dayLabels = days7.map(d => ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()]);
  const weeklyAvg = days7.map(d => {
    const key = localDateStr(d);
    const dayReadings = readings.filter(r => localDateStr(toDate(r.timestamp)) === key);
    if (!dayReadings.length) return 0;
    return Math.round(dayReadings.reduce((s, r) => s + r.value, 0) / dayReadings.length);
  });

  // ── Time in range (last 30 readings) ────────────────────────────
  const sample = readings.slice(0, 30);
  const n = sample.length;
  let inRangePct = 0, highPct = 0, lowPct = 0;
  if (n > 0) {
    const inRange = sample.filter(r => r.value >= 70 && r.value <= 180).length;
    const high = sample.filter(r => r.value > 180).length;
    inRangePct = Math.round((inRange / n) * 100);
    highPct = Math.round((high / n) * 100);
    lowPct = Math.max(0, 100 - inRangePct - highPct);
  }
  const timeInRangeData = [
    { percent: inRangePct, color: colors.glucoseNormal, label: 'Target' },
    { percent: highPct, color: colors.glucoseHigh, label: 'High' },
    { percent: lowPct, color: colors.glucoseLow, label: 'Low' },
  ];

  // ── Overall stats ────────────────────────────────────────────────
  const hasData = readings.length > 0;
  const avgGlucose = hasData
    ? Math.round(readings.reduce((s, r) => s + r.value, 0) / readings.length)
    : 0;
  const variation = readings.length > 1
    ? Math.round(Math.sqrt(readings.reduce((s, r) => s + Math.pow(r.value - avgGlucose, 2), 0) / readings.length))
    : 0;

  // ── Dynamic insights ─────────────────────────────────────────────
  const afterMealReadings = readings.filter(r => r.context === 'after_meal');
  const highAfterMeal = afterMealReadings.filter(r => r.value > 180).length;
  const INSIGHTS = [
    {
      id: 1,
      icon: 'trending-up-outline',
      iconBg: '#EBF5FB',
      color: '#3498DB',
      title: 'Average Glucose',
      desc: hasData ? `Your ${readings.length}-reading average is ${avgGlucose} mg/dL` : 'Log readings to see your average',
    },
    {
      id: 2,
      icon: 'restaurant-outline',
      iconBg: '#FDEDEC',
      color: colors.secondary,
      title: 'Post-Meal Spikes',
      desc: highAfterMeal > 0
        ? `${highAfterMeal} high reading${highAfterMeal > 1 ? 's' : ''} detected after meals`
        : afterMealReadings.length > 0 ? 'No post-meal spikes detected. Great job!' : 'Log after-meal readings to track spikes',
    },
  ];

  // ── PDF Export ───────────────────────────────────────────────────
  const handleExportPDF = async () => {
    try {
      const patientName = profile?.name || 'Patient';
      const dateStr = new Date().toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });

      const rowsHtml = readings.slice(0, 20).map(r => {
        const d = toDate(r.timestamp);
        return `
          <tr>
            <td>${d.toLocaleDateString()}</td>
            <td>${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
            <td><b>${r.value} mg/dL</b></td>
            <td>${(r.context || '').replace(/_/g, ' ')}</td>
            <td>${r.mood || '-'}</td>
          </tr>`;
      }).join('');

      const html = `
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #1B1B1B; }
            h1 { color: #2D6A4F; margin-bottom: 4px; }
            .subtitle { color: #6B6B6B; font-size: 14px; margin-bottom: 24px; }
            .stats { display: flex; gap: 32px; margin-bottom: 24px; }
            .stat-label { font-size: 11px; color: #6B6B6B; text-transform: uppercase; letter-spacing: 0.5px; }
            .stat-value { font-size: 28px; font-weight: bold; color: #2D6A4F; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th { background: #2D6A4F; color: white; padding: 10px 12px; text-align: left; font-size: 13px; }
            td { padding: 10px 12px; border-bottom: 1px solid #E0E0E0; font-size: 13px; }
            tr:nth-child(even) td { background: #F8FAF9; }
            .footer { margin-top: 32px; font-size: 12px; color: #6B6B6B; }
          </style>
        </head>
        <body>
          <h1>MyGlucoPal Glucose Report</h1>
          <p class="subtitle">Patient: ${patientName} &middot; Generated: ${dateStr}</p>
          <div class="stats">
            <div>
              <div class="stat-label">Avg Glucose</div>
              <div class="stat-value">${avgGlucose} <span style="font-size:14px;color:#6B6B6B;">mg/dL</span></div>
            </div>
            <div>
              <div class="stat-label">Time in Range</div>
              <div class="stat-value">${inRangePct}<span style="font-size:14px;color:#6B6B6B;">%</span></div>
            </div>
            <div>
              <div class="stat-label">Total Readings</div>
              <div class="stat-value">${readings.length}</div>
            </div>
          </div>
          <h2 style="color:#2D6A4F; font-size:16px;">Recent Readings (last 20)</h2>
          <table>
            <tr><th>Date</th><th>Time</th><th>Value</th><th>Context</th><th>Mood</th></tr>
            ${rowsHtml || '<tr><td colspan="5" style="text-align:center;color:#6B6B6B;padding:20px;">No readings recorded yet</td></tr>'}
          </table>
          <p class="footer">Generated by MyGlucoPal &middot; For medical decisions, always consult your healthcare provider.</p>
        </body>
        </html>`;

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share Glucose Report' });
    } catch {
      Alert.alert('Export Error', 'Could not generate the PDF. Please try again.');
    }
  };

  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 6);
  const rangeStr = `${weekAgo.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${today.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Analytics</Text>
          <Text style={styles.headerSub}>Last 7 Days • {rangeStr}</Text>
        </View>
        <TouchableOpacity>
          <Ionicons name="calendar-outline" size={26} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Time in Range */}
        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardTitle}>Time in Range</Text>
            {hasData && (
              <View style={styles.growBadge}>
                <Text style={styles.growBadgeText}>{inRangePct}% target</Text>
              </View>
            )}
          </View>
          <View style={styles.donutRow}>
            <DonutChart
              data={timeInRangeData}
              size={150}
              strokeWidth={22}
              centerLabel={hasData ? `${inRangePct}%` : '--'}
              centerSub="IN RANGE"
            />
            <View style={styles.legend}>
              {timeInRangeData.map(item => (
                <View key={item.label} style={styles.legendRow}>
                  <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                  <Text style={styles.legendLabel}>{item.label}</Text>
                  <Text style={styles.legendPct}>{hasData ? `${item.percent}%` : '--'}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Glucose Trends */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Glucose Trends</Text>
          <View style={styles.statsRow}>
            <View>
              <Text style={styles.statsLabel}>AVG GLUCOSE</Text>
              <View style={styles.statsValueRow}>
                <Text style={styles.statsValue}>{hasData ? avgGlucose : '--'}</Text>
                <Text style={styles.statsUnit}> mg/dL</Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.statsLabel}>VARIATION</Text>
              <View style={styles.statsValueRow}>
                <Text style={styles.statsValue}>{hasData ? variation : '--'}</Text>
                <Text style={styles.statsUnit}> mg/dL (SD)</Text>
              </View>
            </View>
          </View>
          <BarChart
            data={{
              labels: dayLabels,
              datasets: [{ data: weeklyAvg.map(v => v || 0) }],
            }}
            width={CHART_WIDTH}
            height={160}
            yAxisLabel=""
            yAxisSuffix=""
            chartConfig={{
              backgroundGradientFrom: '#fff',
              backgroundGradientTo: '#fff',
              color: (o = 1) => `rgba(45,106,79,${o})`,
              barPercentage: 0.55,
              fillShadowGradient: colors.primary,
              fillShadowGradientOpacity: 1,
              propsForLabels: { fontSize: 11, fontFamily: fonts.regular },
            }}
            withInnerLines={false}
            fromZero
            showValuesOnTopOfBars={false}
            style={styles.barChart}
          />
        </View>

        {/* Insights */}
        <Text style={styles.sectionTitle}>Insights</Text>
        {INSIGHTS.map(item => <InsightCard key={item.id} item={item} />)}

        {/* Export PDF */}
        <TouchableOpacity style={styles.exportBtn} onPress={handleExportPDF}>
          <Ionicons name="document-text-outline" size={20} color={colors.white} />
          <Text style={styles.exportBtnText}>Export Report PDF</Text>
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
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
  headerTitle: { fontFamily: fonts.bold, fontSize: fontSize.xxl, color: colors.primary },
  headerSub: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 4 },
  scroll: { paddingHorizontal: 24 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary, marginBottom: 12 },
  growBadge: { backgroundColor: '#E8F5E9', borderRadius: 100, paddingHorizontal: 10, paddingVertical: 4 },
  growBadgeText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.glucoseNormal },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: 24 },
  donutCenter: { justifyContent: 'center', alignItems: 'center' },
  donutPct: { fontFamily: fonts.bold, fontSize: 26, color: colors.textPrimary },
  donutLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary, letterSpacing: 0.5 },
  legend: { flex: 1, gap: 14 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendLabel: { flex: 1, fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textPrimary },
  legendPct: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.textPrimary },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  statsLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary, letterSpacing: 0.5 },
  statsValueRow: { flexDirection: 'row', alignItems: 'baseline' },
  statsValue: { fontFamily: fonts.bold, fontSize: fontSize.xxl, color: colors.primary },
  statsUnit: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary },
  barChart: { marginLeft: -8, borderRadius: 12, marginTop: 4 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.textPrimary, marginBottom: 12 },
  insightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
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
  insightIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  insightInfo: { flex: 1 },
  insightTitle: { fontFamily: fonts.semiBold, fontSize: fontSize.base, color: colors.textPrimary },
  insightDesc: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  exportBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingVertical: 18,
    marginTop: 8,
  },
  exportBtnText: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
});
