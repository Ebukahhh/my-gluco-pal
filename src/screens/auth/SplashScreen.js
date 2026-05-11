import { useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { fonts, fontSize } from '../../theme/typography';

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    const timer = setTimeout(() => navigation.replace('Onboarding'), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <LinearGradient colors={['#7B2FBE', '#4B0082', '#2D0057']} style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={styles.logoWrap}>
        <View style={styles.logoOuter}>
          <View style={styles.logoInner} />
        </View>
        <Text style={styles.appName}>MyGlucoPal</Text>
      </View>
      <Text style={styles.tagline}>The path to living well{'\n'}with diabetes</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: 24 },
  logoOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.85)',
    borderTopColor: 'transparent',
    transform: [{ rotate: '45deg' }],
  },
  appName: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xxl,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  tagline: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: 'rgba(255,255,255,0.75)',
    textAlign: 'center',
    lineHeight: 26,
  },
});
