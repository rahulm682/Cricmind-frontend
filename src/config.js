// Base URL of the backend (no trailing slash). Set VITE_API_BASE_URL in .env / Vercel.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');

// Versioned API root. The backend also serves the legacy /api/cricket/ prefix.
export const API_URL = `${API_BASE_URL}/api/v1/cricket/`;
