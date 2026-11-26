import { createSlice } from '@reduxjs/toolkit';
import { tokenStorage } from '../utils/tokenStorage';

const initialToken = tokenStorage.getAccess();

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: initialToken,
    isAuthenticated: !!initialToken,
  },
  reducers: {
    // After login or a token refresh (the backend rotates the refresh token every time).
    setCredentials: (state, action) => {
      state.token = action.payload.access;
      state.isAuthenticated = true;
      tokenStorage.set(action.payload);
    },
    // Another tab logged in or refreshed: pick up its access token.
    tokensSynced: (state, action) => {
      state.token = action.payload;
      state.isAuthenticated = !!action.payload;
    },
    logout: {
      // `prepare` runs before the reducer clears storage, so the listener in store.js can still
      // tell the server to blacklist the refresh token.
      prepare: () => ({ payload: { refresh: tokenStorage.getRefresh() } }),
      reducer: (state) => {
        state.token = null;
        state.isAuthenticated = false;
        tokenStorage.clear();
      },
    },
  },
});

export const { setCredentials, tokensSynced, logout } = authSlice.actions;
export default authSlice.reducer;
