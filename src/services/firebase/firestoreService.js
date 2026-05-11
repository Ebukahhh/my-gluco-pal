import {
  doc, setDoc, getDoc, updateDoc, deleteDoc,
  collection, addDoc, query, where,
  orderBy, limit, getDocs, serverTimestamp, arrayUnion, onSnapshot,
} from 'firebase/firestore';
import { db } from './config';

// ─── User Profile ──────────────────────────────────────────────────────────

export async function createUserProfile(uid, data) {
  await setDoc(doc(db, 'users', uid), {
    ...data,
    createdAt: serverTimestamp(),
  });
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateUserProfile(uid, data) {
  await updateDoc(doc(db, 'users', uid), data);
}

// ─── Glucose Readings ──────────────────────────────────────────────────────

export async function addGlucoseReading(uid, reading) {
  return addDoc(collection(db, 'glucoseReadings'), {
    ...reading,
    userId: uid,
    timestamp: serverTimestamp(),
  });
}

export async function getGlucoseReadings(uid, count = 50) {
  const q = query(
    collection(db, 'glucoseReadings'),
    where('userId', '==', uid),
    orderBy('timestamp', 'desc'),
    limit(count),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ─── Medications ───────────────────────────────────────────────────────────

export async function addMedication(uid, medication) {
  return addDoc(collection(db, 'medications'), {
    ...medication,
    userId: uid,
    createdAt: serverTimestamp(),
  });
}

export async function getMedications(uid) {
  const q = query(
    collection(db, 'medications'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function markMedicationTaken(medicationId, takenDate) {
  await updateDoc(doc(db, 'medications', medicationId), { lastTakenDate: takenDate });
}

export async function deleteMedication(medicationId) {
  await deleteDoc(doc(db, 'medications', medicationId));
}

// ─── Messages ──────────────────────────────────────────────────────────────

function makeConversationId(uid1, uid2) {
  return [uid1, uid2].sort().join('_');
}

export async function sendMessage(uid, recipientId, text) {
  return addDoc(collection(db, 'messages'), {
    senderId: uid,
    recipientId,
    conversationId: makeConversationId(uid, recipientId),
    text,
    timestamp: serverTimestamp(),
    read: false,
  });
}

export async function getMessages(uid, recipientId) {
  const q = query(
    collection(db, 'messages'),
    where('conversationId', '==', makeConversationId(uid, recipientId)),
    orderBy('timestamp', 'asc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export function listenToMessages(uid, recipientId, callback) {
  const q = query(
    collection(db, 'messages'),
    where('conversationId', '==', makeConversationId(uid, recipientId)),
    orderBy('timestamp', 'asc'),
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

// ─── Provider ──────────────────────────────────────────────────────────────

export async function connectPatient(providerUid, patientUid) {
  const patient = await getUserProfile(patientUid);
  if (!patient) throw new Error('Patient not found. Please check the ID and try again.');
  if (patient.role !== 'patient') throw new Error('This ID belongs to a provider account, not a patient.');
  await updateDoc(doc(db, 'users', providerUid), {
    connectedPatients: arrayUnion(patientUid),
  });
  await updateDoc(doc(db, 'users', patientUid), {
    connectedProviderUid: providerUid,
  });
  return patient;
}

export async function getConnectedPatients(providerUid) {
  const profile = await getUserProfile(providerUid);
  const ids = profile?.connectedPatients ?? [];
  if (ids.length === 0) return [];
  const results = await Promise.all(ids.map(uid => getUserProfile(uid)));
  return results.filter(Boolean);
}

// ─── SOS Events ────────────────────────────────────────────────────────────

export async function logSOSEvent(uid, data) {
  return addDoc(collection(db, 'sosEvents'), {
    ...data,
    userId: uid,
    timestamp: serverTimestamp(),
  });
}
