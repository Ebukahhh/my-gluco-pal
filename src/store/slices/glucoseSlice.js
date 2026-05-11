import { createSlice } from '@reduxjs/toolkit';

const glucoseSlice = createSlice({
  name: 'glucose',
  initialState: {
    readings: [],
    loading: false,
    error: null,
  },
  reducers: {
    setReadings(state, action) { state.readings = action.payload; },
    addReading(state, action) { state.readings.unshift(action.payload); },
    setLoading(state, action) { state.loading = action.payload; },
    setError(state, action) { state.error = action.payload; },
    clearReadings(state) { state.readings = []; },
  },
});

export const { setReadings, addReading, setLoading, setError, clearReadings } = glucoseSlice.actions;
export default glucoseSlice.reducer;
