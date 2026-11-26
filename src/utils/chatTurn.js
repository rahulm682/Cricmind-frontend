import { getErrorMessage } from './errors.js';
import {
  MAX_QUESTION_LENGTH, buildHistory, isTempId, makeTempId, makeTitle, stripLocalOnly,
} from './chatUtils.js';

/**
 * One question/answer round trip, independent of React so it can be unit-tested.
 *
 *  - chat:       the existing chat ({id, title, messages}) or null for a new one
 *  - askAi:      (payload) => Promise<response>   (rejects with an RTK-style error)
 *  - saveChat:   (payload) => Promise<{chat_id}>
 *  - handlers:   onUpdate(chat) – show this state now
 *                onIdChanged(from, to) – the server issued a different id
 *                onSaveFailed(message) – the answer is shown but could not be saved
 */
export async function runChatTurn({ chat, text, askAi, saveChat, handlers }) {
  const question = String(text).trim().slice(0, MAX_QUESTION_LENGTH);
  const localId = chat?.id ?? makeTempId();
  const title = chat?.title ?? makeTitle(question);
  const priorMessages = chat?.messages ?? [];

  // History excludes the question being asked and any error bubbles.
  const history = buildHistory(priorMessages);
  const withQuestion = [...priorMessages, { role: 'user', content: question }];
  handlers.onUpdate({ id: localId, title, messages: withQuestion });

  let response;
  try {
    response = await askAi({ question, history });
  } catch (error) {
    handlers.onUpdate({
      id: localId,
      title,
      messages: [
        ...withQuestion,
        { role: 'ai', isError: true, content: getErrorMessage(error, 'Connection to AI failed.') },
      ],
    });
    return { ok: false, chatId: localId };
  }

  const finalMessages = [
    ...withQuestion,
    {
      role: 'ai',
      content: response.answer,
      chart_config: response.chart_config ?? null,
      sql_used: response.sql_used ?? null,
      cached_via: response.cached_via,
      cache_id: response.cache_id ?? null,
    },
  ];
  handlers.onUpdate({ id: localId, title, messages: finalMessages });

  try {
    const saved = await saveChat({
      id: isTempId(localId) ? undefined : localId, // new chats let the server pick the id
      title,
      messages: stripLocalOnly(finalMessages),
    });
    const serverId = saved?.chat_id ?? localId;
    if (serverId !== localId) handlers.onIdChanged(localId, serverId);
    return { ok: true, saved: true, chatId: serverId };
  } catch (error) {
    handlers.onSaveFailed(getErrorMessage(error, "Your answer is shown, but this chat couldn't be saved."));
    return { ok: true, saved: false, chatId: localId };
  }
}
