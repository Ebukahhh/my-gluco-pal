import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { fonts } from '../theme/typography';

const PRIMARY = '#50248F';
const INACTIVE = '#9CA3AF';
const LED_BLUE = '#67E8F9';

const ICONS = {
  Home:      { active: 'grid',          inactive: 'grid-outline' },
  Reminders: { active: 'notifications', inactive: 'notifications-outline' },
  Trends:    { active: 'trending-up',   inactive: 'trending-up-outline' },
  Profile:   { active: 'person',        inactive: 'person-outline' },
};

export default function CustomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const leftRoutes  = state.routes.slice(0, 2);
  const rightRoutes = state.routes.slice(2);

  const handlePalPress = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (_) {}
    navigation.getParent()?.navigate('Chat');
  };

  const renderTab = (route, realIndex) => {
    const isFocused = state.index === realIndex;
    const iconSet = ICONS[route.name];
    const color = isFocused ? PRIMARY : INACTIVE;

    const onPress = () => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate({ name: route.name, merge: true });
      }
    };

    return (
      <TouchableOpacity
        key={route.key}
        style={styles.tab}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <Ionicons name={isFocused ? iconSet.active : iconSet.inactive} size={24} color={color} />
        <Text style={[styles.label, { color }]}>{route.name}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.outer}>

      {/* ── Med-robot button ─────────────────────────────────── */}
      <View style={styles.palAbsolute}>

        {/* Antenna */}
        <View style={styles.antennaWrap}>
          <View style={styles.antennaBall} />
          <View style={styles.antennaStem} />
        </View>

        {/* Body */}
        <TouchableOpacity onPress={handlePalPress} style={styles.palButton} activeOpacity={0.85}>

          {/* Face panel */}
          <View style={styles.facePanel}>

            {/* Medical cross badge — top-right of panel */}
            <View style={styles.crossBadge}>
              <View style={styles.crossV} />
              <View style={styles.crossH} />
            </View>

            {/* LED eyes */}
            <View style={styles.eyeRow}>
              <View style={styles.eye}>
                <View style={styles.eyeGlow} />
              </View>
              <View style={styles.eye}>
                <View style={styles.eyeGlow} />
              </View>
            </View>

            {/* Mouth slot */}
            <View style={styles.mouth} />

          </View>
        </TouchableOpacity>
      </View>
      {/* ─────────────────────────────────────────────────────── */}

      {/* Tab bar row */}
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {leftRoutes.map((r, i) => renderTab(r, i))}
        <View style={styles.palGap} />
        {rightRoutes.map((r, i) => renderTab(r, i + 2))}
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  outer: { backgroundColor: 'transparent' },

  bar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 0.5,
    borderTopColor: '#E5E7EB',
    paddingTop: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
    alignItems: 'center',
  },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingBottom: 2 },
  label: { fontFamily: fonts.medium, fontSize: 11 },
  palGap: { flex: 1 },

  // ── Robot button wrapper (raises above bar) ──────────────
  palAbsolute: {
    position: 'absolute',
    width: '100%',
    top: -48,          // -30 button raise + 18 antenna clearance
    alignItems: 'center',
    zIndex: 10,
  },

  // ── Antenna ──────────────────────────────────────────────
  antennaWrap: { alignItems: 'center' },
  antennaBall: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: LED_BLUE,
    shadowColor: LED_BLUE,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  antennaStem: {
    width: 3,
    height: 8,
    backgroundColor: '#C4B5FD',   // soft purple stem
  },

  // ── Main circular body ───────────────────────────────────
  palButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: PRIMARY,
    shadowOpacity: 0.6,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },

  // ── Face panel (inset rectangle) ─────────────────────────
  facePanel: {
    width: 52,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },

  // ── Medical cross (top-right corner of panel) ────────────
  crossBadge: {
    position: 'absolute',
    top: 5,
    right: 6,
    width: 10,
    height: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  crossV: {
    position: 'absolute',
    width: 2.5,
    height: 9,
    borderRadius: 1,
    backgroundColor: '#FCA5A5',   // soft red cross
  },
  crossH: {
    position: 'absolute',
    width: 9,
    height: 2.5,
    borderRadius: 1,
    backgroundColor: '#FCA5A5',
  },

  // ── LED eyes ─────────────────────────────────────────────
  eyeRow: { flexDirection: 'row', gap: 8 },
  eye: {
    width: 14,
    height: 9,
    borderRadius: 3,
    backgroundColor: '#1E3A5F',   // dark screen background
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeGlow: {
    width: 8,
    height: 5,
    borderRadius: 2,
    backgroundColor: LED_BLUE,    // glowing cyan iris
    shadowColor: LED_BLUE,
    shadowOpacity: 1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },

  // ── Mouth ────────────────────────────────────────────────
  mouth: {
    width: 26,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
});
