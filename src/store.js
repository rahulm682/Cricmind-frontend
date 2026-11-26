import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { cricketApi } from './services/cricketApi';
import authReducer, { logout, tokensSynced } from './features/authSlice';
import { API_URL } from './config';
import { STORAGE_KEYS } from './utils/tokenStorage';

// Side effects of signing out (kept out of the reducer):
//  1. drop every cached API response so the next person on this browser never sees them
//  2. tell the server to blacklist the refresh token (best effort)
const listener = createListenerMiddleware();
listener.startListening({
  actionCreator: logout,
  effect: async (action, api) => {
    api.dispatch(cricketApi.util.resetApiState());
    const refresh = action.payload?.refresh;
    if (!refresh) return;
    try {
      await fetch(`${API_URL}auth/logout/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
        keepalive: true,
      });
    } catch {
      // Offline or server down: the refresh token simply expires on its own.
    }
  },
});

export const store = configureStore({
  reducer: {
    [cricketApi.reducerPath]: cricketApi.reducer,
    auth: authReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(listener.middleware).concat(cricketApi.middleware),
});

// Enables refetchOnFocus / refetchOnReconnect for queries that opt in.
setupListeners(store.dispatch);

// Keep several open tabs in sync: signing out in one signs out all, logging in/refreshing in one
// is picked up by the others.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEYS.access) return;
    const { isAuthenticated, token } = store.getState().auth;
    if (!event.newValue) {
      if (isAuthenticated) store.dispatch(logout());
    } else if (event.newValue !== token) {
      store.dispatch(tokensSynced(event.newValue));
    }
  });
}
