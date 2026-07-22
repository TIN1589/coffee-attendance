import { configureStore } from '@reduxjs/toolkit';
import authReducer  from './slices/authSlice';
import shiftReducer from './slices/shiftSlice';

export const store = configureStore({
  reducer: {
    auth:   authReducer,
    shifts: shiftReducer,
  },
  // Redux DevTools enabled automatically in development
});
