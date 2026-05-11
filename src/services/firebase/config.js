import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyBSIXxGa0uBzrjsQuUlVxC16BNuC4ldJuo",
  authDomain: "myglucopal-39333.firebaseapp.com",
  projectId: "myglucopal-39333",
  storageBucket: "myglucopal-39333.firebasestorage.app",
  messagingSenderId: "148769252325",
  appId: "1:148769252325:web:a4826f207ce9aa00fd050c"
};

const app = initializeApp(firebaseConfig);

// Auth with AsyncStorage persistence — session survives app restarts
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
export default app;
