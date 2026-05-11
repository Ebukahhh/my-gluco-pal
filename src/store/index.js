import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import glucoseReducer from './slices/glucoseSlice';
import medicationReducer from './slices/medicationSlice';
import chatReducer from './slices/chatSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    glucose: glucoseReducer,
    medication: medicationReducer,
    chat: chatReducer,
  },
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({ serializableCheck: false }),
});
