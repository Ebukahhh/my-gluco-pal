import { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { listenToMessages, sendMessage, getUserProfile } from '../../services/firebase/firestoreService';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

function tsToMs(ts) {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate().getTime();
  return new Date(ts).getTime();
}

function Message({ item, myUid }) {
  const isMe = item.senderId === myUid;
  const ms = tsToMs(item.timestamp);
  const timeStr = ms
    ? new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowOther]}>
      <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
        <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextOther]}>
          {item.text}
        </Text>
        {timeStr ? (
          <Text style={[styles.bubbleTime, isMe && { color: 'rgba(255,255,255,0.6)' }]}>
            {timeStr}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export default function MessagesScreen() {
  const { user, profile } = useSelector(s => s.auth);
  const providerUid = profile?.connectedProviderUid;

  const [provider, setProvider] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (!providerUid) {
      setLoading(false);
      return;
    }
    getUserProfile(providerUid).then(setProvider).catch(() => {});
    const unsub = listenToMessages(user.uid, providerUid, (msgs) => {
      setMessages(msgs);
      setLoading(false);
    });
    return unsub;
  }, [user.uid, providerUid]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending || !providerUid) return;
    setInput('');
    setSending(true);
    try {
      await sendMessage(user.uid, providerUid, text);
    } catch {
      Alert.alert('Error', 'Failed to send message. Please try again.');
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  const providerName = provider?.name ?? 'Your Provider';
  const providerInitials = providerName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  if (!providerUid) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerName}>Messages</Text>
        </View>
        <View style={styles.noProviderState}>
          <Ionicons name="person-add-outline" size={56} color={colors.border} />
          <Text style={styles.emptyTitle}>No provider connected</Text>
          <Text style={styles.emptySub}>
            Once your healthcare provider connects your account, you'll be able to message them here.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerCenter}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{providerInitials}</Text>
          </View>
          <View>
            <Text style={styles.headerName}>{providerName}</Text>
            <Text style={styles.headerSub}>Healthcare Provider</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} />
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={({ item }) => <Message item={item} myUid={user.uid} />}
            contentContainerStyle={[styles.msgList, messages.length === 0 && styles.msgListEmpty]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="chatbubbles-outline" size={52} color={colors.border} />
                <Text style={styles.emptyTitle}>No messages yet</Text>
                <Text style={styles.emptySub}>
                  Your messages with {providerName} will appear here.
                </Text>
              </View>
            }
          />
        )}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder={`Message ${providerName}...`}
            placeholderTextColor={colors.textSecondary}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleSend}
            returnKeyType="send"
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDim]}
            onPress={handleSend}
            disabled={!input.trim() || sending}
          >
            <Ionicons name="send" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: colors.white },
  headerName: { fontFamily: fonts.bold, fontSize: fontSize.base, color: colors.white },
  headerSub: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: 'rgba(255,255,255,0.75)' },
  noProviderState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingTop: 60 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.textPrimary, marginTop: 16 },
  emptySub: { fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  msgList: { padding: 16, gap: 8 },
  msgListEmpty: { flex: 1 },
  msgRow: { flexDirection: 'row', marginBottom: 4 },
  msgRowMe: { justifyContent: 'flex-end' },
  msgRowOther: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '78%', borderRadius: 18, padding: 12, paddingHorizontal: 14 },
  bubbleMe: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: colors.surface, borderBottomLeftRadius: 4 },
  bubbleText: { fontFamily: fonts.regular, fontSize: fontSize.base, lineHeight: 22 },
  bubbleTextMe: { color: colors.white },
  bubbleTextOther: { color: colors.textPrimary },
  bubbleTime: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    maxHeight: 100,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDim: { opacity: 0.45 },
});
