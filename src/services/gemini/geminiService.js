import axios from 'axios';

const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY;
const BASE_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile';

const SYSTEM_PROMPT = `You are "The Pal", a compassionate AI health assistant inside MyGlucoPal,
a diabetes management app. You help Type 2 Diabetes patients understand their glucose readings,
diet, medications, and lifestyle. Always give safe, evidence-based advice. Never diagnose.
Always recommend consulting a doctor for medical decisions. Keep responses concise and empathetic.`;

export async function askGemini(userMessage, conversationHistory = [], patientContext = '') {
  const systemContent = SYSTEM_PROMPT + (patientContext ? `\n\nPatient context: ${patientContext}` : '');

  const messages = [
    { role: 'system', content: systemContent },
    ...conversationHistory,
    { role: 'user', content: userMessage },
  ];

  const response = await axios.post(
    BASE_URL,
    { model: MODEL, messages, temperature: 0.7, max_tokens: 512 },
    { headers: { Authorization: `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' } }
  );

  return response.data.choices[0].message.content;
}
