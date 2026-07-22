import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosConfig';
import toast from 'react-hot-toast';

// ── Async thunks ──────────────────────────────────────────

export const fetchMyShifts = createAsyncThunk(
  'shifts/fetchMy',
  async ({ month, year }, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/shifts/my', { params: { month, year } });
      return data.shifts;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const fetchAllShifts = createAsyncThunk(
  'shifts/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/shifts/all', { params });
      return data.shifts;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const createShift = createAsyncThunk(
  'shifts/create',
  async (shiftData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/shifts', shiftData);
      toast.success('Ca làm đã được đăng ký!');
      return data.shift;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const deleteShift = createAsyncThunk(
  'shifts/delete',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/shifts/${id}`);
      toast.success('Đã xóa ca làm');
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const approveShift = createAsyncThunk(
  'shifts/approve',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/shifts/${id}/approve`);
      toast.success('Đã duyệt ca làm');
      return data.shift;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const rejectShift = createAsyncThunk(
  'shifts/reject',
  async ({ id, note }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/shifts/${id}/reject`, { note });
      toast.success('Đã từ chối ca làm');
      return data.shift;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

// ── Slice ─────────────────────────────────────────────────

const shiftSlice = createSlice({
  name: 'shifts',
  initialState: {
    myShifts:  [],
    allShifts: [],
    isLoading: false,
    error:     null,
  },
  reducers: {
    clearShiftError(state) { state.error = null; },
  },
  extraReducers: (builder) => {
    const pending  = (state)         => { state.isLoading = true; };
    const rejected = (state, action) => { state.isLoading = false; state.error = action.payload; };

    builder
      .addCase(fetchMyShifts.pending,   pending)
      .addCase(fetchMyShifts.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        state.myShifts  = payload;
      })
      .addCase(fetchMyShifts.rejected,  rejected)

      .addCase(fetchAllShifts.pending,   pending)
      .addCase(fetchAllShifts.fulfilled, (state, { payload }) => {
        state.isLoading  = false;
        state.allShifts  = payload;
      })
      .addCase(fetchAllShifts.rejected,  rejected)

      .addCase(createShift.pending,   pending)
      .addCase(createShift.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        state.myShifts.push(payload);
      })
      .addCase(createShift.rejected,  rejected)

      .addCase(deleteShift.fulfilled, (state, { payload: id }) => {
        state.myShifts  = state.myShifts.filter((s) => s._id !== id);
        state.allShifts = state.allShifts.filter((s) => s._id !== id);
      })

      // Update in-place for approve/reject
      .addCase(approveShift.fulfilled, (state, { payload }) => {
        const idx = state.allShifts.findIndex((s) => s._id === payload._id);
        if (idx !== -1) state.allShifts[idx] = payload;
      })
      .addCase(rejectShift.fulfilled, (state, { payload }) => {
        const idx = state.allShifts.findIndex((s) => s._id === payload._id);
        if (idx !== -1) state.allShifts[idx] = payload;
      });
  },
});

export const { clearShiftError } = shiftSlice.actions;
export default shiftSlice.reducer;
