// Thin wrapper around localStorage. Every call is guarded because storage can throw
// (Safari private mode, blocked cookies, quota) and must never crash the app.
export const STORAGE_KEYS = {
  access: 'cricmind_access_token',
  refresh: 'cricmind_refresh_token',
  activeChat: 'cricmind_active_chat',
};

const safe = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

export const tokenStorage = {
  getAccess: () => safe(() => localStorage.getItem(STORAGE_KEYS.access)),
  getRefresh: () => safe(() => localStorage.getItem(STORAGE_KEYS.refresh)),
  set: ({ access, refresh }) =>
    safe(() => {
      if (access) localStorage.setItem(STORAGE_KEYS.access, access);
      if (refresh) localStorage.setItem(STORAGE_KEYS.refresh, refresh);
    }),
  clear: () =>
    safe(() => {
      localStorage.removeItem(STORAGE_KEYS.access);
      localStorage.removeItem(STORAGE_KEYS.refresh);
      localStorage.removeItem(STORAGE_KEYS.activeChat);
    }),
};

export const activeChatStorage = {
  get: () => safe(() => localStorage.getItem(STORAGE_KEYS.activeChat)),
  set: (id) =>
    safe(() => {
      if (id) localStorage.setItem(STORAGE_KEYS.activeChat, id);
      else localStorage.removeItem(STORAGE_KEYS.activeChat);
    }),
};
