import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Dimensions, ScrollView, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

const { width } = Dimensions.get('window');

// ── Slide definitions ────────────────────────────────────────────────────────

const SLIDES = [
  {
    key: 'glucose',
    headline: 'Track your glucose,\nanytime, anywhere',
    sub: 'Log readings in seconds and watch your trends come to life.',
  },
  {
    key: 'pal',
    headline: 'Meet The Pal,\nyour AI health buddy',
    sub: 'Ask anything about your diet, meds, or readings — 24/7.',
  },
  {
    key: 'provider',
    headline: 'Stay connected\nwith your doctor',
    sub: 'Share your data and message your provider directly in the app.',
  },
];

// ── Preview cards ────────────────────────────────────────────────────────────

function GlucoseCard() {
  const bars = [60, 80, 55, 90, 70, 95, 75];
  return (
    <View style={card.wrap}>
      <View style={card.row}>
        <View>
          <Text style={card.time}>10:45 AM · Before Lunch</Text>
          <Text style={card.title}>Glucose Level</Text>
          <View style={card.valueRow}>
            <Text style={card.big}>105</Text>
            <Text style={card.unit}> mg/dL</Text>
          </View>
        </View>
        <View style={card.badge}>
          <Ionicons name="checkmark" size={20} color={colors.success} />
        </View>
      </View>
      <View style={card.chartRow}>
        {bars.map((h, i) => (
          <View key={i} style={[card.bar, { height: h * 0.5, opacity: i === 5 ? 1 : 0.35 }]} />
        ))}
      </View>
      <Text style={card.chartLabel}>7-day trend</Text>
    </View>
  );
}

function PalCard() {
  return (
    <View style={card.wrap}>
      <View style={card.palHeader}>
        <View style={card.palAvatar}>
          <Ionicons name="sparkles" size={16} color={colors.white} />
        </View>
        <View>
          <Text style={card.palName}>The Pal</Text>
          <Text style={card.palSub}>AI Health Assistant</Text>
        </View>
        <View style={card.onlineDot} />
      </View>
      <View style={card.bubbleBot}>
        <Text style={card.bubbleBotText}>Your glucose looks great today! 🎉 Remember to log after dinner.</Text>
      </View>
      <View style={card.bubbleUser}>
        <Text style={card.bubbleUserText}>What should I eat before a workout?</Text>
      </View>
    </View>
  );
}

function ProviderCard() {
  return (
    <View style={card.wrap}>
      <View style={card.provRow}>
        <View style={card.provAvatar}>
          <Text style={card.provInitials}>DS</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={card.provName}>Dr. Samuel Asante</Text>
          <Text style={card.provSpec}>Endocrinologist</Text>
        </View>
        <View style={card.connBadge}>
          <Ionicons name="checkmark-circle" size={14} color={colors.success} />
          <Text style={card.connText}>Connected</Text>
        </View>
      </View>
      <View style={card.msgPreview}>
        <Text style={card.msgLabel}>Latest message</Text>
        <Text style={card.msgText}>"Your readings this week look stable. Keep it up!"</Text>
        <Text style={card.msgTime}>Today, 9:30 AM</Text>
      </View>
    </View>
  );
}

const CARD_COMPONENTS = [GlucoseCard, PalCard, ProviderCard];

// ── Main screen ──────────────────────────────────────────────────────────────

export default function OnboardingScreen({ navigation }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef(null);
  const dotScales = useRef(SLIDES.map((_, i) => new Animated.Value(i === 0 ? 1 : 0.7))).current;
  const dotWidths = useRef(SLIDES.map((_, i) => new Animated.Value(i === 0 ? 20 : 8))).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const goToSlide = (index) => {
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
  };

  const animateDots = (index) => {
    SLIDES.forEach((_, i) => {
      Animated.spring(dotScales[i], {
        toValue: i === index ? 1 : 0.7,
        useNativeDriver: false,
      }).start();
      Animated.spring(dotWidths[i], {
        toValue: i === index ? 20 : 8,
        useNativeDriver: false,
      }).start();
    });
  };

  // Auto-advance every 3.5 s
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex(prev => {
        const next = (prev + 1) % SLIDES.length;
        goToSlide(next);
        animateDots(next);
        return next;
      });
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const handleScroll = (e) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    if (index !== activeIndex) {
      setActiveIndex(index);
      animateDots(index);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Logo */}
      <View style={styles.header}>
        <View style={styles.logoIcon}>
          <View style={styles.logoInner} />
        </View>
        <Text style={styles.logoText}>MyGlucoPal</Text>
      </View>

      {/* Headline */}
      <Animated.Text style={[styles.headline, { opacity: fadeAnim }]}>
        {SLIDES[activeIndex].headline}
      </Animated.Text>
      <Text style={styles.sub}>{SLIDES[activeIndex].sub}</Text>

      {/* Slide cards */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        style={styles.slider}
        contentContainerStyle={styles.sliderContent}
        scrollEventThrottle={16}
      >
        {SLIDES.map((slide, i) => {
          const CardComponent = CARD_COMPONENTS[i];
          return (
            <View key={slide.key} style={styles.slide}>
              <CardComponent />
            </View>
          );
        })}
      </ScrollView>

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <TouchableOpacity key={i} onPress={() => { goToSlide(i); setActiveIndex(i); animateDots(i); }}>
            <Animated.View
              style={[
                styles.dot,
                {
                  width: dotWidths[i],
                  backgroundColor: i === activeIndex ? colors.primary : colors.border,
                },
              ]}
            />
          </TouchableOpacity>
        ))}
      </View>

      {/* CTA */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.createBtn} onPress={() => navigation.navigate('Register')}>
          <Text style={styles.createBtnText}>Create account</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.signInText}>
            Already joined?{'  '}
            <Text style={styles.signInLink}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 10,
  },
  logoIcon: {
    width: 36, height: 36, borderRadius: 18,
    borderWidth: 2, borderColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  logoInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  logoText: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.primary },
  headline: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.primary,
    textAlign: 'center',
    lineHeight: 34,
    marginTop: 28,
    paddingHorizontal: 24,
  },
  sub: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 40,
    lineHeight: 22,
  },
  slider: { marginTop: 24 },
  sliderContent: {},
  slide: { width, paddingHorizontal: 28, justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 20, marginBottom: 28 },
  dot: { height: 8, borderRadius: 4 },
  footer: { paddingHorizontal: 24, paddingBottom: 16, gap: 16 },
  createBtn: {
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  createBtnText: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
  signInText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  signInLink: { fontFamily: fonts.semiBold, color: colors.secondary },
});

// ── Card styles (shared across preview cards) ────────────────────────────────

const card = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    gap: 12,
  },

  // Glucose card
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  time: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: colors.textSecondary },
  title: { fontFamily: fonts.semiBold, fontSize: fontSize.md, color: colors.textPrimary, marginTop: 2 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 4 },
  big: { fontFamily: fonts.bold, fontSize: fontSize.xxxl, color: colors.primary },
  unit: { fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textSecondary },
  badge: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
  },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 48 },
  bar: { flex: 1, borderRadius: 3, backgroundColor: colors.primary },
  chartLabel: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: colors.textSecondary },

  // Pal card
  palHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  palAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  palName: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: colors.textPrimary },
  palSub: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: colors.textSecondary },
  onlineDot: {
    width: 9, height: 9, borderRadius: 5,
    backgroundColor: colors.success,
    marginLeft: 'auto',
  },
  bubbleBot: {
    backgroundColor: colors.background,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    padding: 12,
    alignSelf: 'flex-start',
    maxWidth: '85%',
  },
  bubbleBotText: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textPrimary, lineHeight: 20 },
  bubbleUser: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    borderBottomRightRadius: 4,
    padding: 12,
    alignSelf: 'flex-end',
    maxWidth: '80%',
  },
  bubbleUserText: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.white, lineHeight: 20 },

  // Provider card
  provRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  provAvatar: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  provInitials: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
  provName: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.textPrimary },
  provSpec: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  connBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  connText: { fontFamily: fonts.semiBold, fontSize: fontSize.xs, color: colors.success },
  msgPreview: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  msgLabel: { fontFamily: fonts.semiBold, fontSize: fontSize.xs, color: colors.textSecondary },
  msgText: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textPrimary, lineHeight: 20, fontStyle: 'italic' },
  msgTime: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: colors.textSecondary },
});
