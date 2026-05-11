import { createSlice } from '@reduxjs/toolkit';

const medicationSlice = createSlice({
  name: 'medication',
  initialState: {
    medications: [],
    todayReminders: [],
    loading: false,
    error: null,
  },
  reducers: {
    setMedications(state, action) { state.medications = action.payload; },
    addMedication(state, action) { state.medications.push(action.payload); },
    updateMedication(state, action) {
      const idx = state.medications.findIndex(m => m.id === action.payload.id);
      if (idx !== -1) state.medications[idx] = action.payload;
    },
    removeMedication(state, action) {
      state.medications = state.medications.filter(m => m.id !== action.payload);
    },
    setTodayReminders(state, action) { state.todayReminders = action.payload; },
    setLoading(state, action) { state.loading = action.payload; },
    setError(state, action) { state.error = action.payload; },
  },
});

export const {
  setMedications, addMedication, updateMedication, removeMedication,
  setTodayReminders, setLoading, setError,
} = medicationSlice.actions;
export default medicationSlice.reducer;
