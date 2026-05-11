import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { registerUser, getFirebaseError } from '../../services/firebase/authService';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

const ROLES = ['Patient', 'Provider'];

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Patient');
  const [specialization, setSpecialization] = useState('');
  const [institution, setInstitution] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Missing Fields', 'Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    if (role === 'Provider' && (!specialization.trim() || !institution.trim())) {
      Alert.alert('Missing Fields', 'Please enter your specialization and institution.');
      return;
    }
    setLoading(true);
    try {
      const extra = role === 'Provider'
        ? { specialization: specialization.trim(), institution: institution.trim() }
        : {};
      await registerUser(email.trim(), password, name.trim(), role.toLowerCase(), extra);
      // AuthListener handles Redux state update automatically
    } catch (error) {
      Alert.alert('Registration Failed', getFirebaseError(error.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>

          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Join MyGlucoPal today</Text>

          {/* Role selector */}
          <View style={styles.roleWrap}>
            {ROLES.map(r => (
              <TouchableOpacity
                key={r}
                style={[styles.roleBtn, role === r && styles.roleBtnActive]}
                onPress={() => setRole(r)}
              >
                <Ionicons
                  name={r === 'Patient' ? 'person-outline' : 'medical-outline'}
                  size={18}
                  color={role === r ? colors.primary : colors.textSecondary}
                />
                <Text style={[styles.roleBtnText, role === r && styles.roleBtnTextActive]}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="person-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Your full name"
                placeholderTextColor={colors.textSecondary}
                value={name}
                onChangeText={setName}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor={colors.textSecondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Min. 6 characters"
                placeholderTextColor={colors.textSecondary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(v => !v)}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {role === 'Provider' && (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>Specialization</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="medical-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Endocrinologist, Nutritionist"
                    placeholderTextColor={colors.textSecondary}
                    value={specialization}
                    onChangeText={setSpecialization}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Institution / Hospital</Text>
                <View style={styles.inputWrap}>
                  <Ionicons name="business-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Korle Bu Teaching Hospital"
                    placeholderTextColor={colors.textSecondary}
                    value={institution}
                    onChangeText={setInstitution}
                  />
                </View>
              </View>
            </>
          )}

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.btnText}>{loading ? 'Creating account...' : 'Create account'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.switchText}>
              Already have an account? <Text style={styles.switchLink}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 32 },
  back: { marginTop: 8, marginBottom: 24 },
  title: { fontFamily: fonts.bold, fontSize: fontSize.xxl, color: colors.primary },
  subtitle: { fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textSecondary, marginTop: 6, marginBottom: 24 },
  roleWrap: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  roleBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 14,
  },
  roleBtnActive: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  roleBtnText: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary },
  roleBtnTextActive: { color: colors.primary },
  field: { marginBottom: 20 },
  label: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: colors.textPrimary, marginBottom: 8 },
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
  btn: {
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
  switchText: { fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center' },
  switchLink: { fontFamily: fonts.semiBold, color: colors.primary },
});
