# MyGlucoPal — Product Requirements Document (PRD)
**Version:** 1.0  
**Platform:** React Native (Android & iOS)  
**Backend:** Firebase  
**Target Users:** Type 2 Diabetes Patients & Healthcare Providers  
**Academic Context:** Final Year BSc. IT Project — Pentecost University, Ghana

---

## 1. Product Overview

MyGlucoPal is an AI-powered mobile application designed to help individuals living with Type 2 Diabetes manage their condition more effectively. It combines real-time glucose monitoring, predictive AI alerts, medication management, a conversational health assistant, and seamless doctor/nutritionist integration — all within a single cross-platform mobile app.

---

## 2. Problem Statement

Type 2 Diabetes is a growing health crisis in Ghana and across Sub-Saharan Africa. Patients face:
- Inconsistent glucose monitoring and manual record-keeping
- Lack of timely alerts before dangerous glucose events (highs/lows)
- Poor medication adherence due to forgetting doses
- Limited access to professional health guidance between clinic visits
- No centralized tool connecting patients with their healthcare providers

MyGlucoPal addresses all five of these gaps in a single integrated platform.

---

## 3. Project Objectives

1. Develop a cross-platform mobile app using React Native for Android and iOS
2. Implement manual glucose logging with real-time visualization and trend analysis
3. Build an AI-powered predictive alert system that forecasts glucose highs/lows 30–60 minutes in advance
4. Create a conversational AI health assistant powered by the Google Gemini API
5. Develop an automated pattern recognition engine that generates weekly health insights
6. Build a smart medication management module with push notification reminders
7. Implement a doctor/nutritionist integration portal for professional oversight
8. Develop an Emergency SOS system with location sharing for critical glucose events
9. Ensure data security and privacy through Firebase Authentication and Firestore security rules
10. Conduct user acceptance testing with real patients and providers to validate the system

---

## 4. Target Users

### Primary Users — Patients
- Adults (18+) diagnosed with Type 2 Diabetes in Ghana
- Varying levels of tech literacy (app must be simple and accessible)
- Need daily glucose tracking, medication reminders, and AI guidance

### Secondary Users — Healthcare Providers
- Doctors, nurses, and nutritionists
- Need to monitor patient data remotely and send professional advice
- Require a provider dashboard separate from the patient interface

---

## 5. Tech Stack

| Layer | Technology |
|---|---|
| Mobile Framework | React Native 0.72+ (TypeScript) |
| State Management | Redux Toolkit |
| Navigation | React Navigation 6.x |
| Backend | Firebase (Auth, Firestore, Cloud Functions, Storage, Messaging) |
| Notifications | @notifee/react-native + Firebase Cloud Messaging (FCM) |
| Charts & Visualization | react-native-chart-kit + react-native-svg |
| AI — Predictive Model | TensorFlow.js for React Native (LSTM model) |
| AI — Conversational | Google Gemini API (via Axios) |
| HTTP Client | Axios |
| Icons | react-native-vector-icons |
| Storage | @react-native-async-storage/async-storage |
| Permissions | react-native-permissions |
| Location (SOS) | react-native-geolocation-service |

---

## 6. Functional Requirements

### FR-001: User Authentication
- Users can register with email and password via Firebase Auth
- Users select their role during registration: Patient or Provider
- Users can log in and log out securely
- Session persistence using AsyncStorage tokens
- Password reset via email

### FR-002: Patient Onboarding
- New patients complete an onboarding flow collecting: name, age, gender, diabetes diagnosis date, target glucose range, current medications
- Data stored in Firestore under the `users` collection

### FR-003: Glucose Logging
- Patients can manually log glucose readings (in mg/dL)
- Each reading captures: glucose value, timestamp, meal context (before meal / after meal / fasting / bedtime), optional notes
- Readings stored in `glucoseReadings` Firestore collection

### FR-004: Glucose Visualization
- Dashboard displays a line chart of the last 7 days of glucose readings
- Color-coded status indicators: Low (<70 mg/dL), Normal (70–180 mg/dL), High (>180 mg/dL), Critical (>300 mg/dL)
- Monthly trends available in the Glucose screen

### FR-005: AI Predictive Alerts
- LSTM model trained on glucose patterns predicts upcoming highs/lows 30–60 minutes in advance
- Model runs inference using TensorFlow.js for React Native
- Push notification sent to patient when a high or low is predicted
- Prediction data stored in `predictions` Firestore collection

### FR-006: Conversational AI Health Assistant
- In-app chat interface powered by Google Gemini API
- Patients can ask questions about their glucose, diet, medications, and symptoms
- AI responds with context-aware, diabetes-specific health guidance
- Chat history stored per session in Firestore

### FR-007: Pattern Recognition & Weekly Insights
- System analyses the last 7 days of glucose readings weekly
- Identifies patterns: time-of-day spikes, post-meal trends, fasting anomalies
- Generates a plain-language weekly insight card on the dashboard
- Insights stored in `patterns` Firestore collection

### FR-008: Medication Management
- Patients can add medications with: name, dosage, frequency (daily / twice daily / weekly), reminder times
- Reminders delivered via FCM push notifications and @notifee local notifications
- Patients can log whether they took a dose (adherence tracking)
- Medication data stored in `medications` Firestore collection

### FR-009: Provider Integration
- Providers register with a professional profile (name, specialization, institution)
- Patients can connect to a provider by sharing a unique patient ID
- Providers can view connected patients' glucose charts and medication logs
- Providers can send in-app messages to patients
- Messages stored in `messages` Firestore collection

### FR-010: Emergency SOS
- Patients can trigger an SOS from the dashboard
- SOS sends a push notification + location (via react-native-geolocation-service) to the connected provider
- SOS alert also triggers a high-priority local notification
- SOS events logged in `sosEvents` Firestore collection

### FR-011: Profile Management
- Patients can update personal details, target glucose range, and medications from the Profile screen
- Providers can update their professional details

### FR-012: Reports
- Patients can generate a 30-day PDF summary of their glucose readings and medication adherence
- Report generated using react-native-pdf or equivalent library

---

## 7. Non-Functional Requirements

### Performance
- App cold start: < 3 seconds
- Screen transitions: < 300ms
- Firestore queries: < 2 seconds
- AI prediction generation: < 5 seconds
- Push notification delivery: < 30 seconds

### Security
- Firebase Authentication for all users (email/password)
- Firestore security rules: users can only read/write their own data
- Providers can only access data of patients who have explicitly connected to them
- No sensitive health data stored in AsyncStorage (only auth tokens)

### Usability
- Minimum font size: 16sp for primary text
- Color contrast meets WCAG AA accessibility standards
- All critical actions completable within 3 taps from the home screen
- Support for both light and dark mode

### Reliability
- Offline support: glucose readings cached locally and synced to Firestore when connection is restored
- App must not crash on network failure

### Compatibility
- Android: 8.0 (API 26) and above
- iOS: 12.0 and above (for future iOS support)
- Screen sizes: 4.7" – 6.9" smartphones

---

## 8. Firestore Data Collections

| Collection | Description |
|---|---|
| `users` | Patient and provider profiles, role, settings |
| `glucoseReadings` | All glucose log entries per user |
| `medications` | Medication schedules and adherence logs |
| `predictions` | AI-generated glucose predictions |
| `patterns` | Weekly AI-generated insights |
| `messages` | Patient-provider in-app messages |
| `sosEvents` | Emergency SOS trigger logs |

---

## 9. App Navigation Structure

```
App
├── Auth Stack (unauthenticated)
│   ├── OnboardingScreen
│   ├── LoginScreen
│   └── RegisterScreen
│
└── Main (authenticated)
    ├── Patient Bottom Tabs
    │   ├── DashboardScreen
    │   ├── GlucoseScreen
    │   ├── MedicationScreen
    │   ├── ChatScreen (AI Assistant)
    │   └── ProfileScreen
    │
    └── Provider Stack
        ├── ProviderDashboard
        └── PatientDetailScreen
```

---

## 10. Key Screens

| Screen | Purpose |
|---|---|
| OnboardingScreen | Welcome flow, role selection |
| LoginScreen | Email/password login |
| RegisterScreen | Account creation |
| DashboardScreen | Glucose chart, today's summary, SOS button, weekly insight |
| GlucoseScreen | Full log history, add new reading |
| MedicationScreen | Medication list, add/edit, adherence log |
| ChatScreen | Gemini AI conversational assistant |
| ProfileScreen | Personal settings, connected provider |
| ProviderDashboard | List of connected patients |
| PatientDetailScreen | Individual patient's glucose + medication data |

---

## 11. AI Features Summary

| Feature | Technology | Description |
|---|---|---|
| Predictive Alerts | TensorFlow.js (LSTM) | Forecasts glucose highs/lows 30–60 mins ahead |
| Conversational Assistant | Google Gemini API | Answers health questions in natural language |
| Pattern Recognition | JS statistical analysis | Identifies weekly glucose trends and anomalies |

---

## 12. Color Palette (Theme)

| Token | Hex | Usage |
|---|---|---|
| Primary | #2D6A4F | Buttons, active tabs, headers |
| Secondary | #52B788 | Success states, chart lines |
| Accent | #F4A261 | Warnings, highlighted info |
| Danger | #E63946 | Low glucose, errors, SOS |
| Background | #F8FAF9 | App background |
| Card | #FFFFFF | Card backgrounds |
| Text Primary | #1B1B1B | Main body text |
| Text Secondary | #6B6B6B | Subtitles, labels |
| Border | #E0E0E0 | Input borders, dividers |

---

## 13. Out of Scope (Version 1.0)

- Type 1 Diabetes support
- Continuous Glucose Monitor (CGM) hardware integration
- Insurance or billing features
- Telehealth video consultations
- Apple Watch / wearable integration
- Multi-language support (English only for v1.0)

---

## 14. Success Metrics

| Metric | Target |
|---|---|
| AI prediction accuracy | > 75% |
| App load time | < 3 seconds |
| User satisfaction (UAT) | > 80% positive |
| Feature interest rating | > 4.0 / 5.0 average |
| Medication reminder delivery | > 95% success rate |
| Patient adoption intent | > 70% of survey respondents |

---

## 15. Development Methodology

**Extreme Programming (XP)** — 5 phases over 15 weeks:

- **Phase 1 (Weeks 1–3):** Planning, design, Firebase setup
- **Phase 2 (Weeks 4–8):** Core development — Auth, Glucose, Medication, Provider features
- **Phase 3 (Weeks 9–11):** AI implementation — Predictive model, Gemini API, Pattern recognition
- **Phase 4 (Weeks 12–13):** Testing — Unit, integration, UAT, performance
- **Phase 5 (Weeks 14–15):** Documentation, presentation, final submission

---

*MyGlucoPal — Empowering diabetes self-management through AI and mobile technology.*
