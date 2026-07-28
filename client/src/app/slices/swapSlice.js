import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axiosConfig';
import toast from 'react-hot-toast';

export const fetchMySwaps = createAsyncThunk(
  'swaps/fetchMy',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { data } = await api.get('/swaps/my');
      const authState = getState().auth;
      const userId = authState.user?._id || authState.user?.id;

      const allSwaps = data.data || [];
      
      const myRequests = allSwaps.filter(
        s => (s.requesterId?._id || s.requesterId) === userId
      );
      const incomingRequests = allSwaps.filter(
        s => (s.targetEmployeeId?._id || s.targetEmployeeId) === userId
      );

      return { myRequests, incomingRequests };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const fetchAllSwaps = createAsyncThunk(
  'swaps/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/swaps/all');
      return data.data || [];
    } catch (err) {
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const createSwapRequest = createAsyncThunk(
  'swaps/create',
  async (swapData, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/swaps', swapData);
      toast.success('Đã gửi yêu cầu đổi ca');
      return data.data;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi gửi yêu cầu');
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const respondToSwap = createAsyncThunk(
  'swaps/respond',
  async ({ id, action }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/swaps/${id}/respond`, { action });
      toast.success(`Đã ${action === 'accept' ? 'chấp nhận' : 'từ chối'} đổi ca`);
      return data.data;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi phản hồi');
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

export const approveSwap = createAsyncThunk(
  'swaps/approve',
  async ({ id, action }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/swaps/${id}/approve`, { action });
      toast.success(`Đã ${action === 'approve' ? 'duyệt' : 'từ chối'} yêu cầu đổi ca`);
      return data.data;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi duyệt');
      return rejectWithValue(err.response?.data?.message);
    }
  }
);

const swapSlice = createSlice({
  name: 'swaps',
  initialState: {
    myRequests: [],
    incomingRequests: [],
    allRequests: [],
    isLoading: false,
    error: null,
  },
  reducers: {
    clearSwapError(state) { state.error = null; },
  },
  extraReducers: (builder) => {
    const pending = (state) => { state.isLoading = true; };
    const rejected = (state, action) => { state.isLoading = false; state.error = action.payload; };

    builder
      .addCase(fetchMySwaps.pending, pending)
      .addCase(fetchMySwaps.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        state.myRequests = payload.myRequests;
        state.incomingRequests = payload.incomingRequests;
      })
      .addCase(fetchMySwaps.rejected, rejected)

      .addCase(fetchAllSwaps.pending, pending)
      .addCase(fetchAllSwaps.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        state.allRequests = payload;
      })
      .addCase(fetchAllSwaps.rejected, rejected)

      .addCase(createSwapRequest.pending, pending)
      .addCase(createSwapRequest.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        // Server only returns the newly created swap without population
        // It's usually fine to add it here, we could re-fetch in components too if we need full population
        state.myRequests.unshift(payload);
      })
      .addCase(createSwapRequest.rejected, rejected)

      .addCase(respondToSwap.pending, pending)
      .addCase(respondToSwap.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        const idx = state.incomingRequests.findIndex(s => s._id === payload._id);
        if (idx !== -1) state.incomingRequests[idx] = payload;
      })
      .addCase(respondToSwap.rejected, rejected)

      .addCase(approveSwap.pending, pending)
      .addCase(approveSwap.fulfilled, (state, { payload }) => {
        state.isLoading = false;
        let idx = state.myRequests.findIndex(s => s._id === payload._id);
        if (idx !== -1) state.myRequests[idx] = payload;
        
        idx = state.incomingRequests.findIndex(s => s._id === payload._id);
        if (idx !== -1) state.incomingRequests[idx] = payload;
        
        idx = state.allRequests.findIndex(s => s._id === payload._id);
        if (idx !== -1) state.allRequests[idx] = payload;
      })
      .addCase(approveSwap.rejected, rejected);
  },
});

export const { clearSwapError } = swapSlice.actions;
export default swapSlice.reducer;
