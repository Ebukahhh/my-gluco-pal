import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../services/firebase/config';
import { getUserProfile } from '../../services/firebase/firestoreService';
import {
  setUser, setRole, setProfile,
  setInitialized, logout,
} from '../../store/slices/authSlice';

export default function AuthListener() {
  const dispatch = useDispatch();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const profile = await getUserProfile(firebaseUser.uid);
          dispatch(setUser({ uid: firebaseUser.uid, email: firebaseUser.email }));
          dispatch(setRole(profile?.role ?? 'patient'));
          dispatch(setProfile(profile));
        } catch {
          dispatch(setUser({ uid: firebaseUser.uid, email: firebaseUser.email }));
          dispatch(setRole('patient'));
        }
      } else {
        dispatch(logout());
      }
      dispatch(setInitialized());
    });

    return unsubscribe;
  }, []);

  return null;
}
