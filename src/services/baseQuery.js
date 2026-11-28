import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_URL } from '../config';
import { logout, setCredentials } from '../features/authSlice';
import { tokenStorage } from '../utils/tokenStorage';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.token;
    if (token) headers.set('authorization', `Bearer ${token}`);
    return headers;
  },
});

// A 401 from these means "bad credentials/token", not "access token expired".
const AUTH_PATHS = ['auth/login/', 'auth/register/', 'auth/refresh/', 'auth/logout/'];
const urlOf = (args) => (typeof args === 'string' ? args : args?.url ?? '');

let refreshInFlight = null; // shared so N parallel 401s trigger exactly one refresh

async function refreshTokens(api, extraOptions) {
  const refresh = tokenStorage.getRefresh();
  if (!refresh) return 'invalid';

  const result = await rawBaseQuery({ url: 'auth/refresh/', method: 'POST', body: { refresh } }, api, extraOptions);
  if (result.data?.access) {
    // The backend rotates refresh tokens; fall back to the old one if talking to an older API.
    api.dispatch(setCredentials({ access: result.data.access, refresh: result.data.refresh ?? refresh }));
    return 'ok';
  }
  const status = result.error?.status;
  // 400/401 = the refresh token is dead -> sign out. Anything else (offline, 5xx, 429) = try later.
  return status === 400 || status === 401 ? 'invalid' : 'unavailable';
}

/**
 * fetchBaseQuery + silent token refresh: on a 401, refresh the access token once and replay the request.
 */
export const baseQueryWithReauth = async (args, api, extraOptions) => {
  const tokenUsed = api.getState().auth.token;
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status !== 401 || AUTH_PATHS.some((path) => urlOf(args).startsWith(path))) {
    return result;
  }

  // Another request already refreshed while this one was in flight: just retry with the new token.
  if (api.getState().auth.token !== tokenUsed) return rawBaseQuery(args, api, extraOptions);

  refreshInFlight ??= refreshTokens(api, extraOptions).finally(() => {
    refreshInFlight = null;
  });
  const outcome = await refreshInFlight;

  if (outcome === 'ok') return rawBaseQuery(args, api, extraOptions);
  if (outcome === 'invalid') api.dispatch(logout());
  return result;
};
