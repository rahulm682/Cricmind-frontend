import { MAX_QUESTION_LENGTH } from '../constants/prompts.js';

export { MAX_QUESTION_LENGTH };

const HISTORY_LIMIT = 6;
const HISTORY_CONTENT_LIMIT = 1500;

// Chats that exist only in the browser (not saved yet) get a temporary id.
// The server issues the real id on first save.
export const makeTempId = () =>
  `tmp-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

export const isTempId = (id) => typeof id === 'string' && id.startsWith('tmp-');

export const makeTitle = (text) => {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > 40 ? `${clean.slice(0, 40).trimEnd()}…` : clean;
};

// What we send to the backend as conversation context: recent, successful messages only,
// without chart configs or anything else heavy.
export const buildHistory = (messages = []) =>
  messages
    .filter((m) => m && !m.isError && typeof m.content === 'string' && m.content.trim())
    .slice(-HISTORY_LIMIT)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content.slice(0, HISTORY_CONTENT_LIMIT),
    }));

// Error bubbles are local-only and must never be persisted.
export const stripLocalOnly = (messages = []) => messages.filter((m) => !m.isError);

export const upsertChatFirst = (chats, chat) => [chat, ...chats.filter((c) => c.id !== chat.id)];

export const replaceChatId = (chats, from, to) =>
  chats.map((c) => (c.id === from ? { ...c, id: to } : c));

// The visible list = chats touched in this session (newest first) + the rest from the server,
// minus anything deleted locally. Local copies win over server copies of the same chat.
export const mergeChats = (localChats, serverChats = [], deletedIds = new Set()) => {
  const seen = new Set();
  const merged = [];
  for (const chat of [...localChats, ...serverChats]) {
    if (deletedIds.has(chat.id) || seen.has(chat.id)) continue;
    seen.add(chat.id);
    merged.push(chat);
  }
  return merged;
};
