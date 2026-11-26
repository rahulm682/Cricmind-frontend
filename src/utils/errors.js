// Turns RTK Query errors (and the backend's {"error": "...", "fields": {...}} envelope)
// into text that is safe and useful to show to a person.
const DEFAULT_MESSAGE = 'Something went wrong. Please try again.';

const formatWait = (seconds) => {
  const s = Math.max(1, Math.round(Number(seconds) || 0));
  if (s < 60) return `${s} second${s === 1 ? '' : 's'}`;
  const minutes = Math.ceil(s / 60);
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
};

export function getErrorMessage(error, fallback = DEFAULT_MESSAGE) {
  if (!error) return fallback;

  if (error.status === 'FETCH_ERROR') {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error.status === 'TIMEOUT_ERROR') return 'The request timed out. Please try again.';
  if (error.status === 'PARSING_ERROR') return fallback;

  const data = error.data;

  if (error.status === 429) {
    const wait = data && typeof data === 'object' ? data.retry_after : null;
    return wait
      ? `You're going a little fast. Please wait ${formatWait(wait)} and try again.`
      : "You're going a little fast. Please wait a moment and try again.";
  }

  if (data && typeof data === 'object') {
    if (typeof data.error === 'string' && data.error) return data.error;
    if (typeof data.detail === 'string' && data.detail) return data.detail;
  }

  if (error.status === 401) return 'Your session has expired. Please sign in again.';
  if (typeof error.status === 'number' && error.status >= 500) {
    return 'The server had a problem. Please try again in a moment.';
  }
  return fallback;
}

// Validation errors come back as {"fields": {"password": ["too common", ...]}}.
// Returns one string per problem so a form can list them all.
export function getErrorMessages(error, fallback = DEFAULT_MESSAGE) {
  const fields = error?.data?.fields;
  if (fields && typeof fields === 'object') {
    const messages = Object.values(fields)
      .flat()
      .filter((m) => typeof m === 'string' && m);
    if (messages.length > 0) return [...new Set(messages)];
  }
  return [getErrorMessage(error, fallback)];
}
