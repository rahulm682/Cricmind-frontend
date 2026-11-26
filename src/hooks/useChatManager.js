import { useCallback, useMemo, useRef, useState } from 'react';
import {
  useAskAiMutation,
  useDeleteChatMutation,
  useGetChatsQuery,
  useSaveChatMutation,
} from '../services/cricketApi';
import { runChatTurn } from '../utils/chatTurn';
import {
  isTempId, mergeChats, replaceChatId, upsertChatFirst,
} from '../utils/chatUtils';
import { getErrorMessage } from '../utils/errors';
import { activeChatStorage } from '../utils/tokenStorage';

/**
 * Chat state for the "Data Analyst" screen.
 *
 * The visible list is derived (see mergeChats): chats touched in this session live in `localChats`
 * and take precedence over the server copy, so a background refetch can never wipe out a
 * message that is still being sent. New chats get a temporary id until the server issues the real one.
 */
export const useChatManager = () => {
  const {
    data: serverChats,
    isLoading: isLoadingChats,
    refetch,
  } = useGetChatsQuery(undefined, { refetchOnFocus: true, refetchOnReconnect: true });
  const [askAiMutation] = useAskAiMutation();
  const [saveChatMutation] = useSaveChatMutation();
  const [deleteChatMutation] = useDeleteChatMutation();

  const [localChats, setLocalChats] = useState([]);
  const [deletedIds, setDeletedIds] = useState(() => new Set());
  const [activeChatId, setActiveChatIdState] = useState(() => {
    const stored = activeChatStorage.get();
    return stored && !isTempId(stored) ? stored : null;
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingChatId, setGeneratingChatId] = useState(null);
  const [notice, setNotice] = useState(null);

  const isGeneratingRef = useRef(false);
  const activeIdRef = useRef(activeChatId);

  const chats = useMemo(
    () => mergeChats(localChats, serverChats, deletedIds),
    [localChats, serverChats, deletedIds],
  );

  // If the stored/selected chat no longer exists (deleted elsewhere), behave like "new chat".
  const activeChat = chats.find((chat) => chat.id === activeChatId) ?? null;
  const effectiveActiveId = activeChat ? activeChat.id : null;
  const currentMessages = activeChat?.messages ?? [];
  const isGeneratingForActiveChat =
    isGenerating &&
    generatingChatId !== null &&
    generatingChatId === effectiveActiveId;

  const setActive = useCallback((id) => {
    activeIdRef.current = id;
    setActiveChatIdState(id);
    activeChatStorage.set(id && !isTempId(id) ? id : null);
  }, []);

  const showError = useCallback((text) => setNotice({ type: 'error', text }), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const handleNewChat = () => setActive(null);

  const handleDeleteChat = async (chatId) => {
    setLocalChats((prev) => prev.filter((chat) => chat.id !== chatId));
    setDeletedIds((prev) => new Set(prev).add(chatId));
    if (activeIdRef.current === chatId) setActive(null);
    if (isTempId(chatId)) return; // never saved, nothing to delete on the server

    try {
      await deleteChatMutation(chatId).unwrap();
    } catch (error) {
      // Roll back: un-hide it and re-sync from the server.
      setDeletedIds((prev) => {
        const next = new Set(prev);
        next.delete(chatId);
        return next;
      });
      showError(getErrorMessage(error, "Couldn't delete that chat. Please try again."));
      refetch();
    }
  };

  const handleSendMessage = async (text) => {
    if (!text?.trim() || isGeneratingRef.current) return;
    const chatIdAtStart = activeChat?.id ?? activeIdRef.current;
    isGeneratingRef.current = true;
    setIsGenerating(true);
    setGeneratingChatId(chatIdAtStart);
    setNotice(null);

    try {
      await runChatTurn({
        chat: activeChat,
        text,
        askAi: (payload) => askAiMutation(payload).unwrap(),
        saveChat: (payload) => saveChatMutation(payload).unwrap(),
        handlers: {
          onUpdate: (chat) => {
            setLocalChats((prev) => upsertChatFirst(prev, chat));
            setGeneratingChatId(chat.id);
            if (activeIdRef.current === chatIdAtStart) {
              setActive(chat.id);
            }
            // setActive(chat.id);
          },
          onIdChanged: (from, to) => {
            setLocalChats((prev) => replaceChatId(prev, from, to));
            setGeneratingChatId((prev) =>
              prev === from ? to : prev
            );
            if (activeIdRef.current === from) setActive(to);
          },
          onSaveFailed: showError,
        },
      });
    } finally {
      isGeneratingRef.current = false;
      setIsGenerating(false);
      setGeneratingChatId(null);
    }
  };

  return {
    chats,
    activeChatId: effectiveActiveId,
    currentMessages,
    isGenerating: isGeneratingForActiveChat,
    isLoadingChats,
    notice,
    dismissNotice,
    setActiveChatId: setActive,
    handleNewChat,
    handleSendMessage,
    handleDeleteChat,
  };
};
