import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    role: null,       // 'patient' | 'provider'
    profile: null,
    initialized: false, // true once onAuthStateChanged fires for the first time
    loading: false,
    error: null,
  },
  reducers: {
    setUser(state, action) { state.user = action.payload; },
    setRole(state, action) { state.role = action.payload; },
    setProfile(state, action) { state.profile = action.payload; },
    setInitialized(state) { state.initialized = true; },
    setLoading(state, action) { state.loading = action.payload; },
    setError(state, action) { state.error = action.payload; },
    logout(state) {
      state.user = null;
      state.role = null;
      state.profile = null;
      state.error = null;
    },
  },
});

export const {
  setUser, setRole, setProfile, setInitialized,
  setLoading, setError, logout,
} = authSlice.actions;
export default authSlice.reducer;
