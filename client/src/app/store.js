import { configureStore } from '@reduxjs/toolkit';
import authReducer  from './slices/authSlice';
import shiftReducer from './slices/shiftSlice';
import swapReducer  from './slices/swapSlice';

export const store = configureStore({
  reducer: {
    auth:   authReducer,
    shifts: shiftReducer,
    swaps:  swapReducer,
  },
  // Redux DevTools enabled automatically in development
});
