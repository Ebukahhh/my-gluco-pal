import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { askGemini } from '../../services/gemini/geminiService';
import { colors } from '../../theme/colors';
import { fonts, fontSize } from '../../theme/typography';

const INITIAL_MESSAGES = [
  {
    id: '1',
    role: 'bot',
    text: "Hi! I'm The Pal 👋 Your AI health assistant. Ask me anything about your glucose levels, diet, medications, or how you're feeling today.",
    time: new Date(),
  },
];

const QUICK_REPLIES = [
  'What does my glucose trend mean?',
  'What should I eat before a workout?',
  'Why do I have morning spikes?',
  'Is 140 mg/dL after a meal normal?',
];

function Message({ item }) {
  const isBot = item.role === 'bot';
  return (
    <View style={[styles.msgRow, isBot ? styles.msgRowBot : styles.msgRowUser]}>
      {isBot && (
        <View style={styles.botAvatar}>
          <Ionicons name="sparkles" size={16} color={colors.white} />
        </View>
      )}
      <View style={[styles.bubble, isBot ? styles.bubbleBot : styles.bubbleUser]}>
        {item.loading ? (
          <Text style={[styles.bubbleText, styles.bubbleTextBot]}>Thinking...</Text>
        ) : (
          <Text style={[styles.bubbleText, isBot ? styles.bubbleTextBot : styles.bubbleTextUser]}>
            {item.text}
          </Text>
        )}
        <Text style={[styles.bubbleTime, !isBot && { color: 'rgba(255,255,255,0.65)' }]}>
          {item.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const historyRef = useRef([]); // Gemini multi-turn conversation history

  const { profile } = useSelector(s => s.auth);
  const { readings } = useSelector(s => s.glucose);

  function buildPatientContext() {
    const latest = readings[0];
    const avg = readings.length > 0
      ? Math.round(readings.reduce((s, r) => s + r.value, 0) / readings.length)
      : null;
    const parts = [];
    if (profile?.name) parts.push(`Patient: ${profile.name}`);
    if (latest?.value != null) parts.push(`Latest glucose: ${latest.value} mg/dL`);
    if (avg) parts.push(`Recent average: ${avg} mg/dL`);
    if (readings.length > 0) parts.push(`Total readings logged: ${readings.length}`);
    return parts.join('. ');
  }

  const scrollToBottom = () => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const sendMessage = async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;
    setInput('');

    const userMsg = { id: Date.now().toString(), role: 'user', text: userText, time: new Date() };
    const loadingMsg = { id: 'loading', role: 'bot', text: '', loading: true, time: new Date() };

    setMessages(prev => [...prev, userMsg, loadingMsg]);
    setLoading(true);
    scrollToBottom();

    try {
      const reply = await askGemini(userText, historyRef.current, buildPatientContext());
      historyRef.current = [
        ...historyRef.current,
        { role: 'user', content: userText },
        { role: 'assistant', content: reply },
      ];
      setMessages(prev => [
        ...prev.filter(m => m.id !== 'loading'),
        { id: Date.now().toString(), role: 'bot', text: reply, time: new Date() },
      ]);
    } catch (e) {
      const status = e?.response?.status;
      console.error('[Gemini] status:', status, 'error:', e?.response?.data?.error?.message ?? e?.message);
      const fallback = status === 429 || status === 503 || !status;
      const reply = fallback
        ? getContextualReply(userText, readings)
        : 'Sorry, I had trouble connecting. Please check your internet and try again.';
      setMessages(prev => [
        ...prev.filter(m => m.id !== 'loading'),
        { id: Date.now().toString(), role: 'bot', text: reply, time: new Date() },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerCenter}>
          <Text style={styles.headerName}>The Pal</Text>
          <View style={styles.onlineRow}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>AI Health Assistant</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <Message item={item} />}
          contentContainerStyle={styles.msgList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
        />

        {/* Quick replies */}
        {messages.length <= 2 && (
          <View style={styles.quickWrap}>
            {QUICK_REPLIES.map(q => (
              <TouchableOpacity key={q} style={styles.quickChip} onPress={() => sendMessage(q)}>
                <Text style={styles.quickChipText}>{q}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Ask The Pal anything..."
            placeholderTextColor={colors.textSecondary}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => sendMessage()}
            returnKeyType="send"
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDim]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            <Ionicons name="send" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function getContextualReply(text, readings) {
  const t = text.toLowerCase();
  const latest = readings[0]?.value;
  const avg = readings.length > 0
    ? Math.round(readings.reduce((s, r) => s + r.value, 0) / readings.length)
    : null;
  const latestCtx = latest != null
    ? ` Your latest reading was ${latest} mg/dL${avg ? ` and your recent average is ${avg} mg/dL` : ''}.`
    : '';

  if (t.includes('trend') || t.includes('reading') || t.includes('glucose') || t.includes('blood sugar')) {
    if (latest != null && latest < 70) {
      return `Your latest reading of ${latest} mg/dL is below the target range (70–180 mg/dL). This is hypoglycemia — please have a fast-acting carbohydrate (like juice or glucose tablets) right away and recheck in 15 minutes. If it doesn't improve, contact your doctor or emergency services.`;
    }
    if (latest != null && latest > 180) {
      return `Your latest reading of ${latest} mg/dL is above the target range.${avg ? ` Your recent average is ${avg} mg/dL.` : ''} Consider reducing refined carbs at your next meal and staying active with a short walk. If readings stay consistently high, speak with your healthcare provider about adjusting your plan.`;
    }
    return `Your glucose looks manageable.${latestCtx} The target range for most Type 2 diabetics is 70–180 mg/dL. Consistent logging helps spot patterns — keep it up!`;
  }

  if (t.includes('eat') || t.includes('food') || t.includes('diet') || t.includes('meal')) {
    return `For Type 2 diabetes, focus on low glycaemic index foods: whole grains, legumes, non-starchy vegetables, and lean proteins. Avoid sugary drinks and refined carbs.${latestCtx} A short 10-minute walk after meals can also help reduce post-meal spikes significantly.`;
  }

  if (t.includes('workout') || t.includes('exercise') || t.includes('gym')) {
    return `Exercise is one of the most powerful tools for managing Type 2 diabetes — it helps cells use glucose more efficiently.${latestCtx} Before a workout, a small snack with complex carbs and protein (like whole grain toast with peanut butter) helps maintain steady glucose. Monitor your levels before and after activity.`;
  }

  if (t.includes('morning') || t.includes('dawn') || t.includes('wake')) {
    return `Morning glucose spikes are often caused by the "dawn phenomenon" — your body releases hormones like cortisol early in the morning that raise blood sugar. It is very common in Type 2 diabetes.${latestCtx} Your doctor may suggest adjusting your medication timing or having a small protein-rich snack before bed to help stabilise overnight levels.`;
  }

  if (t.includes('medication') || t.includes('metformin') || t.includes('insulin') || t.includes('medicine')) {
    return `Always take your medications as prescribed — consistency is key for blood sugar management. Metformin, for example, works best when taken with meals to reduce stomach side effects. If you are experiencing side effects or feel your medication isn't working well, speak with your doctor before making any changes.`;
  }

  if (t.includes('stress') || t.includes('anxious') || t.includes('worried')) {
    return `Stress can raise blood glucose levels by triggering your body to release cortisol and adrenaline. This is a real physiological effect, not just in your head.${latestCtx} Techniques like deep breathing, regular sleep, and light exercise can help manage stress-related spikes. Don't hesitate to talk to your healthcare team about how you're feeling.`;
  }

  if (t.includes('feel') || t.includes('symptom') || t.includes('dizzy') || t.includes('tired') || t.includes('fatigue')) {
    if (latest != null && latest < 70) {
      return `Feeling unwell with a reading of ${latest} mg/dL is a sign of low blood sugar. Please treat it immediately with 15g of fast-acting carbs (glucose tablets, 150ml juice, or 3–4 glucose sweets). Recheck in 15 minutes.`;
    }
    return `Fatigue and dizziness can be related to blood sugar fluctuations.${latestCtx} Make sure you're drinking enough water, eating balanced meals at regular times, and getting adequate sleep. If symptoms persist, please contact your doctor.`;
  }

  if (t.includes('normal') || t.includes('ok') || t.includes('good') || t.includes('range')) {
    return `The target glucose range for most Type 2 diabetics is 4–7 mmol/L (70–126 mg/dL) before meals, and below 8.5 mmol/L (153 mg/dL) two hours after meals.${latestCtx} Staying in range reduces the risk of long-term complications. You're doing a great job by monitoring regularly!`;
  }

  return `That is a great question. Managing Type 2 diabetes involves monitoring your glucose regularly, staying physically active, eating balanced meals, and taking medications as prescribed.${latestCtx} I'm here to help you understand your readings and build healthy patterns. What specific aspect would you like to explore?`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerCenter: { alignItems: 'center' },
  headerName: { fontFamily: fonts.bold, fontSize: fontSize.md, color: colors.white },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4CAF50' },
  onlineText: { fontFamily: fonts.regular, fontSize: fontSize.xs, color: 'rgba(255,255,255,0.8)' },
  msgList: { padding: 16, gap: 12 },
  msgRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  msgRowBot: { alignItems: 'flex-end' },
  msgRowUser: { flexDirection: 'row-reverse', alignItems: 'flex-end' },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 18,
    padding: 14,
  },
  bubbleBot: { backgroundColor: colors.surface, borderBottomLeftRadius: 4 },
  bubbleUser: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleText: { fontFamily: fonts.regular, fontSize: fontSize.base, lineHeight: 22 },
  bubbleTextBot: { color: colors.textPrimary },
  bubbleTextUser: { color: colors.white },
  bubbleTime: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 6,
    alignSelf: 'flex-end',
  },
  quickWrap: { flexWrap: 'wrap', flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  quickChip: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primaryMuted,
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  quickChipText: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: colors.primary },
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
