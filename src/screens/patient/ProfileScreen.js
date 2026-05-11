import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Share, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { logoutUser } from '../../services/firebase/authService';
import { getUserProfile } from '../../services/firebase/firestoreService';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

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

function computeStreak(readings) {
  if (!readings.length) return 0;
  const dates = [...new Set(readings.map(r => localDateStr(toDate(r.timestamp))))].sort().reverse();
  let streak = 0;
  let expected = localDateStr(new Date());
  for (const d of dates) {
    if (d === expected) {
      streak++;
      const prev = new Date(expected);
      prev.setDate(prev.getDate() - 1);
      expected = localDateStr(prev);
    } else if (d < expected) {
      break;
    }
  }
  return streak;
}

function getInitials(name = '') {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
}

function SettingRow({ icon, iconBg, iconColor, label, value, onPress, danger }) {
  return (
    <TouchableOpacity style={styles.settingRow} onPress={onPress}>
      <View style={[styles.settingIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor || colors.primary} />
      </View>
      <Text style={[styles.settingLabel, danger && styles.dangerText]}>{label}</Text>
      <View style={styles.settingRight}>
        {value ? <Text style={styles.settingValue}>{value}</Text> : null}
        {!danger && <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />}
      </View>
    </TouchableOpacity>
  );
}

export default function ProfileScreen({ navigation }) {
  const { profile, user } = useSelector(s => s.auth);
  const { readings } = useSelector(s => s.glucose);

  const [providerProfile, setProviderProfile] = useState(null);
  const [providerModalVisible, setProviderModalVisible] = useState(false);

  useEffect(() => {
    if (profile?.connectedProviderUid) {
      getUserProfile(profile.connectedProviderUid)
        .then(setProviderProfile)
        .catch(() => {});
    }
  }, [profile?.connectedProviderUid]);

  const uniqueDays = new Set(readings.map(r => localDateStr(toDate(r.timestamp)))).size;
  const avgGlucose = readings.length > 0
    ? Math.round(readings.reduce((s, r) => s + r.value, 0) / readings.length)
    : '--';
  const streak = computeStreak(readings);

  const STATS = [
    { label: 'Days Logged', value: String(uniqueDays || '--') },
    { label: 'Avg Glucose', value: avgGlucose !== '--' ? `${avgGlucose}` : '--' },
    { label: 'Day Streak', value: String(streak || '--') },
  ];

  const initials = getInitials(profile?.name || 'JD');

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } catch {
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    }
  };

  const handleSharePatientId = () => {
    Share.share({
      message: `My MyGlucoPal Patient ID: ${user?.uid}\n\nShare this with your healthcare provider so they can connect to your account.`,
    });
  };

  const handleConnectedProviderPress = () => {
    if (providerProfile) {
      setProviderModalVisible(true);
    } else if (profile?.connectedProviderUid) {
      Alert.alert('Loading...', 'Provider details are still loading. Please try again.');
    } else {
      Alert.alert(
        'No Provider Connected',
        'Share your Patient ID with your healthcare provider. They will connect to your account from their end.',
        [{ text: 'Share My ID', onPress: handleSharePatientId }, { text: 'OK' }],
      );
    }
  };

  const connectedProviderValue = providerProfile
    ? providerProfile.name
    : profile?.connectedProviderUid
      ? 'Connected'
      : 'None';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
          <TouchableOpacity>
            <Ionicons name="settings-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Avatar card */}
        <View style={styles.avatarCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{profile?.name || 'Jessica Doe'}</Text>
          <Text style={styles.userEmail}>{profile?.email || 'jessica@example.com'}</Text>
          <TouchableOpacity style={styles.editBtn}>
            <Text style={styles.editBtnText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {STATS.map((s, i) => (
            <View key={s.label} style={[styles.statItem, i < STATS.length - 1 && styles.statBorder]}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Health Profile */}
        <Text style={styles.sectionTitle}>Health Profile</Text>
        <View style={styles.section}>
          <SettingRow icon="person-outline" iconBg="#F0EBF8" label="Personal Info" />
          <SettingRow icon="fitness-outline" iconBg="#E8F5E9" iconColor={colors.success} label="Target Glucose Range" value="70–180 mg/dL" />
          <SettingRow icon="medkit-outline" iconBg="#FFF3E0" iconColor={colors.warning} label="Current Medications" />
        </View>

        {/* My Doctor */}
        <Text style={styles.sectionTitle}>My Doctor</Text>
        <View style={styles.section}>
          <SettingRow
            icon="people-outline"
            iconBg="#EBF5FB"
            iconColor="#3498DB"
            label="Connected Provider"
            value={connectedProviderValue}
            onPress={handleConnectedProviderPress}
          />
          <SettingRow
            icon="share-social-outline"
            iconBg={colors.primaryMuted}
            label="Patient ID"
            value="Share"
            onPress={handleSharePatientId}
          />
          <SettingRow
            icon="chatbubble-outline"
            iconBg={colors.primaryMuted}
            label="Message Doctor"
            onPress={() => {
              if (profile?.connectedProviderUid) {
                navigation.navigate('Messages');
              } else {
                Alert.alert('No Provider Connected', 'You need to connect with a provider before messaging them.');
              }
            }}
          />
        </View>

        {/* App */}
        <Text style={styles.sectionTitle}>App</Text>
        <View style={styles.section}>
          <SettingRow icon="notifications-outline" iconBg="#FFF3E0" iconColor={colors.warning} label="Notifications" />
          <SettingRow icon="shield-checkmark-outline" iconBg="#E8F5E9" iconColor={colors.success} label="Privacy & Security" />
          <SettingRow icon="information-circle-outline" iconBg={colors.primaryMuted} label="About MyGlucoPal" />
        </View>

        {/* Sign Out */}
        <View style={styles.section}>
          <SettingRow
            icon="log-out-outline"
            iconBg="#FDEDEC"
            iconColor={colors.danger}
            label="Sign Out"
            onPress={handleSignOut}
            danger
          />
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* Provider Details Modal */}
      <Modal
        visible={providerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setProviderModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setProviderModalVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.modalBox}>
            <Text style={styles.modalTitle}>Your Provider</Text>

            <View style={styles.providerCard}>
              <View style={styles.providerAvatar}>
                <Text style={styles.providerAvatarText}>{getInitials(providerProfile?.name)}</Text>
              </View>
              <View style={styles.providerInfo}>
                <Text style={styles.providerName}>{providerProfile?.name}</Text>
                {providerProfile?.specialization ? (
                  <Text style={styles.providerMeta}>{providerProfile.specialization}</Text>
                ) : null}
                {providerProfile?.institution ? (
                  <Text style={styles.providerMeta}>{providerProfile.institution}</Text>
                ) : null}
              </View>
            </View>

            <View style={styles.connectedBadge}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={styles.connectedBadgeText}>Connected to your account</Text>
            </View>

            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => {
                setProviderModalVisible(false);
                navigation.navigate('Messages');
              }}
            >
              <Ionicons name="chatbubble-outline" size={16} color={colors.white} style={{ marginRight: 8 }} />
              <Text style={styles.modalBtnText}>Message {providerProfile?.name?.split(' ')[0]}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.modalCancel} onPress={() => setProviderModalVisible(false)}>
              <Text style={styles.modalCancelText}>Close</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: 24 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 20,
  },
  headerTitle: { fontFamily: fonts.bold, fontSize: fontSize.xxl, color: colors.primary },
  avatarCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    alignItems: 'center',
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarInitials: { fontFamily: fonts.bold, fontSize: fontSize.xxl, color: colors.white },
  userName: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: colors.textPrimary },
  userEmail: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 4 },
  editBtn: {
    marginTop: 14,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 100,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  editBtnText: { fontFamily: fonts.semiBold, fontSize: fontSize.sm, color: colors.primary },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 18 },
  statBorder: { borderRightWidth: 1, borderRightColor: colors.border },
  statValue: { fontFamily: fonts.bold, fontSize: fontSize.xl, color: colors.primary },
  statLabel: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 4, textAlign: 'center' },
  sectionTitle: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.textSecondary, marginBottom: 10, letterSpacing: 0.3 },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  settingIcon: { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  settingLabel: { flex: 1, fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textPrimary },
  dangerText: { color: colors.danger },
  settingRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  settingValue: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textSecondary },
  // Modals
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalBox: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    paddingBottom: 40,
  },
  modalTitle: { fontFamily: fonts.bold, fontSize: fontSize.xl, color: colors.textPrimary, marginBottom: 20 },
  providerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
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
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 20,
  },
  connectedBadgeText: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: colors.success },
  modalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 100,
    paddingVertical: 16,
    marginBottom: 12,
  },
  modalBtnText: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
  modalCancel: { alignItems: 'center', paddingVertical: 8 },
  modalCancelText: { fontFamily: fonts.medium, fontSize: fontSize.base, color: colors.textSecondary },
});
