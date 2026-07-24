import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosConfig';

// ── Async thunks ──────────────────────────────────────────

export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      // Bug #3 fix: server sets refreshToken as httpOnly cookie automatically.
      // We only store the short-lived access token (15 min) in localStorage.
      localStorage.setItem('accessToken', data.accessToken);
      return data.user;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Login failed');
    }
  }
);

export const fetchMe = createAsyncThunk(
  'auth/fetchMe',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/auth/me');
      return data.user;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

/**
 * logoutUser: must be an async thunk (not a plain reducer) because
 * we need to call POST /auth/logout to clear the httpOnly cookie server-side.
 * JS cannot clear httpOnly cookies directly — only the server can.
 */
export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { dispatch }) => {
    try {
      await api.post('/auth/logout'); // asks server to clear the cookie
    } catch {
      // Ignore network errors — clear local state regardless
    }
    // Clean up access token from localStorage
    localStorage.removeItem('accessToken');
    dispatch(clearLocalAuth());
  }
);

// ── Slice ─────────────────────────────────────────────────

const initialState = {
  user:            null,
  isLoading:       false,
  isFetchingMe:    true,   // start true → ProtectedRoute shows spinner while we check session
  error:           null,
  isAuthenticated: false,  // always false on init; fetchMe confirms
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Internal action — only called from logoutUser thunk
    clearLocalAuth(state) {
      state.user            = null;
      state.isAuthenticated = false;
      state.isFetchingMe    = false;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending,   (state) => { state.isLoading = true; state.error = null; })
      .addCase(loginUser.fulfilled, (state, { payload }) => {
        state.isLoading       = false;
        state.user            = payload;
        state.isAuthenticated = true;
      })
      .addCase(loginUser.rejected,  (state, { payload }) => {
        state.isLoading = false;
        state.error     = payload;
      })
      // Fetch me (on app load — tries access token, interceptor auto-refreshes via cookie)
      .addCase(fetchMe.pending, (state) => {
        state.isFetchingMe = true;
      })
      .addCase(fetchMe.fulfilled, (state, { payload }) => {
        state.isFetchingMe    = false;
        state.user            = payload;
        state.isAuthenticated = true;
      })
      .addCase(fetchMe.rejected, (state) => {
        state.isFetchingMe    = false;
        state.user            = null;
        state.isAuthenticated = false;
        localStorage.removeItem('accessToken'); // clear stale token if any
      });
  },
});

export const { clearLocalAuth, clearError } = authSlice.actions;
export default authSlice.reducer;
