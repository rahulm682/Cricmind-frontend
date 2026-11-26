import test from 'node:test';
import assert from 'node:assert/strict';

import { getErrorMessage, getErrorMessages } from './errors.js';
import { toCsv } from './csv.js';
import {
  buildHistory, isTempId, makeTempId, makeTitle, mergeChats, replaceChatId, stripLocalOnly, upsertChatFirst,
} from './chatUtils.js';
import { runChatTurn } from './chatTurn.js';

// ---------- errors ----------
test('network failures get a friendly message', () => {
  assert.match(getErrorMessage({ status: 'FETCH_ERROR' }), /Can't reach the server/);
});

test('429 uses retry_after in seconds and minutes', () => {
  assert.match(getErrorMessage({ status: 429, data: { retry_after: 1 } }), /1 second and/);
  assert.match(getErrorMessage({ status: 429, data: { retry_after: 12 } }), /12 seconds/);
  assert.match(getErrorMessage({ status: 429, data: { retry_after: 90 } }), /2 minutes/);
  assert.match(getErrorMessage({ status: 429 }), /wait a moment/);
});

test('backend error envelope is surfaced', () => {
  assert.equal(getErrorMessage({ status: 502, data: { error: 'The AI assistant could not answer right now.' } }),
    'The AI assistant could not answer right now.');
  assert.equal(getErrorMessage({ status: 401, data: { detail: 'No active account found.' } }), 'No active account found.');
});

test('HTML/unknown server errors do not leak', () => {
  assert.match(getErrorMessage({ status: 500, data: '<html>boom</html>' }), /server had a problem/);
  assert.equal(getErrorMessage({ status: 418 }, 'custom'), 'custom');
  assert.equal(getErrorMessage(undefined, 'custom'), 'custom');
  assert.match(getErrorMessage({ status: 401 }), /session has expired/);
});

test('validation fields become a de-duplicated list', () => {
  const error = { status: 400, data: { error: 'password: x', fields: { password: ['Too common.', 'Too short.'], email: ['Too short.'] } } };
  assert.deepEqual(getErrorMessages(error), ['Too common.', 'Too short.']);
  assert.deepEqual(getErrorMessages({ status: 'FETCH_ERROR' }), ["Can't reach the server. Check your connection and try again."]);
});

// ---------- csv ----------
test('csv escapes quotes, commas, newlines and formulas', () => {
  const csv = toCsv(['Entity', 'Runs'], [['Kohli, V', 8000], ['He said "hi"', 12.5], ['=SUM(A1)', -3], ['a\nb', null]]);
  assert.equal(csv, 'Entity,Runs\r\n"Kohli, V",8000\r\n"He said ""hi""",12.5\r\n\'=SUM(A1),-3\r\n"a\nb",');
});

// ---------- chat utils ----------
test('temp ids are recognisable and unique', () => {
  const a = makeTempId();
  assert.ok(isTempId(a));
  assert.notEqual(a, makeTempId());
  assert.equal(isTempId('abc123'), false);
  assert.equal(isTempId(undefined), false);
});

test('titles are collapsed and truncated', () => {
  assert.equal(makeTitle('  hello   world  '), 'hello world');
  assert.equal(makeTitle('x'.repeat(50)), `${'x'.repeat(40)}…`);
});

test('history drops errors, empty messages and heavy fields; keeps the last 6', () => {
  const messages = [
    ...Array.from({ length: 8 }, (_, i) => ({ role: i % 2 ? 'ai' : 'user', content: `m${i}`, chart_config: { big: true } })),
    { role: 'ai', content: 'Connection failed', isError: true },
    { role: 'ai', content: '   ' },
  ];
  const history = buildHistory(messages);
  assert.equal(history.length, 6);
  assert.deepEqual(history[0], { role: 'user', content: 'm2' });
  assert.deepEqual(history.at(-1), { role: 'assistant', content: 'm7' });
  assert.ok(history.every((m) => Object.keys(m).join() === 'role,content'));
  assert.equal(buildHistory([{ role: 'user', content: 'x'.repeat(5000) }])[0].content.length, 1500);
  assert.deepEqual(buildHistory(undefined), []);
});

test('chat list helpers', () => {
  const chats = [{ id: 'a' }, { id: 'b' }];
  assert.deepEqual(upsertChatFirst(chats, { id: 'b', x: 1 }).map((c) => c.id), ['b', 'a']);
  assert.deepEqual(replaceChatId(chats, 'a', 'z').map((c) => c.id), ['z', 'b']);
  assert.deepEqual(stripLocalOnly([{ content: 'ok' }, { isError: true }]), [{ content: 'ok' }]);
});

test('mergeChats: local wins, server fills the rest, deleted are hidden', () => {
  const local = [{ id: 'tmp-1', title: 'new' }, { id: 's1', title: 'local copy' }];
  const server = [{ id: 's1', title: 'server copy' }, { id: 's2', title: 'old' }, { id: 's3', title: 'gone' }];
  const merged = mergeChats(local, server, new Set(['s3']));
  assert.deepEqual(merged.map((c) => c.id), ['tmp-1', 's1', 's2']);
  assert.equal(merged[1].title, 'local copy');
  assert.deepEqual(mergeChats([], undefined), []);
});

// ---------- chat turn ----------
const makeHandlers = () => {
  const log = { updates: [], idChanges: [], saveFailures: [] };
  return {
    log,
    handlers: {
      onUpdate: (chat) => log.updates.push(chat),
      onIdChanged: (from, to) => log.idChanges.push([from, to]),
      onSaveFailed: (msg) => log.saveFailures.push(msg),
    },
  };
};

test('new chat: temp id is swapped for the server id; history is empty on the first question', async () => {
  const { log, handlers } = makeHandlers();
  const asked = [];
  const saved = [];
  const result = await runChatTurn({
    chat: null,
    text: '  How many runs has Kohli scored?  ',
    askAi: async (payload) => { asked.push(payload); return { answer: '8000', cache_id: 7, chart_config: null }; },
    saveChat: async (payload) => { saved.push(payload); return { chat_id: 'srv123' }; },
    handlers,
  });

  assert.deepEqual(asked[0], { question: 'How many runs has Kohli scored?', history: [] });
  assert.equal(saved[0].id, undefined); // server picks the id
  assert.equal(saved[0].title, 'How many runs has Kohli scored?');
  assert.equal(log.updates.length, 2); // question shown, then answer
  assert.ok(isTempId(log.updates[0].id));
  assert.equal(log.updates[1].messages.at(-1).cache_id, 7);
  assert.equal(log.idChanges.length, 1);
  assert.equal(log.idChanges[0][1], 'srv123');
  assert.deepEqual(result, { ok: true, saved: true, chatId: 'srv123' });
});

test('existing chat: sends prior messages as history (without the new question) and reuses its id', async () => {
  const { log, handlers } = makeHandlers();
  const chat = { id: 'srv1', title: 'T', messages: [{ role: 'user', content: 'q1' }, { role: 'ai', content: 'a1', chart_config: {} }] };
  let asked; let saved;
  await runChatTurn({
    chat, text: 'and his strike rate?',
    askAi: async (p) => { asked = p; return { answer: 'a2' }; },
    saveChat: async (p) => { saved = p; return { chat_id: 'srv1' }; },
    handlers,
  });
  assert.deepEqual(asked.history, [{ role: 'user', content: 'q1' }, { role: 'assistant', content: 'a1' }]);
  assert.equal(saved.id, 'srv1');
  assert.equal(saved.messages.length, 4);
  assert.equal(log.idChanges.length, 0);
});

test('AI failure shows a local error bubble, is never saved, and does not throw', async () => {
  const { log, handlers } = makeHandlers();
  let saveCalled = false;
  const result = await runChatTurn({
    chat: null, text: 'hi',
    askAi: async () => { throw { status: 429, data: { retry_after: 20 } }; },
    saveChat: async () => { saveCalled = true; },
    handlers,
  });
  assert.equal(result.ok, false);
  assert.equal(saveCalled, false);
  const last = log.updates.at(-1).messages.at(-1);
  assert.equal(last.isError, true);
  assert.match(last.content, /20 seconds/);
});

test('error bubbles from earlier turns are not persisted or sent as history', async () => {
  const { handlers } = makeHandlers();
  const chat = { id: 's', title: 'T', messages: [{ role: 'user', content: 'q' }, { role: 'ai', isError: true, content: 'Connection to AI failed.' }] };
  let asked; let saved;
  await runChatTurn({
    chat, text: 'again',
    askAi: async (p) => { asked = p; return { answer: 'ok' }; },
    saveChat: async (p) => { saved = p; return { chat_id: 's' }; },
    handlers,
  });
  assert.deepEqual(asked.history, [{ role: 'user', content: 'q' }]);
  assert.ok(saved.messages.every((m) => !m.isError));
});

test('save failure keeps the answer and reports it', async () => {
  const { log, handlers } = makeHandlers();
  const result = await runChatTurn({
    chat: null, text: 'hi',
    askAi: async () => ({ answer: 'hello' }),
    saveChat: async () => { throw { status: 'FETCH_ERROR' }; },
    handlers,
  });
  assert.deepEqual([result.ok, result.saved], [true, false]);
  assert.equal(log.saveFailures.length, 1);
  assert.equal(log.updates.at(-1).messages.at(-1).content, 'hello');
});

test('over-long questions are truncated to the backend limit', async () => {
  const { handlers } = makeHandlers();
  let asked;
  await runChatTurn({
    chat: null, text: 'x'.repeat(5000),
    askAi: async (p) => { asked = p; return { answer: 'ok' }; },
    saveChat: async () => ({ chat_id: 'a' }),
    handlers,
  });
  assert.equal(asked.question.length, 1000);
});
