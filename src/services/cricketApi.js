import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './baseQuery';

export const cricketApi = createApi({
  reducerPath: 'cricketApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['LiveMatches', 'Player', 'News', 'Chats', 'Me'],
  endpoints: (builder) => ({
    // ---- auth / account ----
    registerUser: builder.mutation({
      query: (userData) => ({ url: 'auth/register/', method: 'POST', body: userData }),
    }),
    loginUser: builder.mutation({
      query: (credentials) => ({ url: 'auth/login/', method: 'POST', body: credentials }),
    }),
    getMe: builder.query({
      query: () => 'auth/me/',
      providesTags: ['Me'],
    }),
    deleteAccount: builder.mutation({
      query: (body) => ({ url: 'auth/me/', method: 'DELETE', body }),
    }),

    // ---- chats ----
    // Chats are managed optimistically in useChatManager, so saves/deletes deliberately
    // do not invalidate this query (that would refetch and fight with the local state).
    getChats: builder.query({
      query: () => 'chats/?limit=200',
      providesTags: ['Chats'],
    }),
    saveChat: builder.mutation({
      query: (chatData) => ({ url: 'chats/', method: 'POST', body: chatData }),
    }),
    deleteChat: builder.mutation({
      query: (chatId) => ({ url: 'chats/', method: 'DELETE', body: { id: chatId } }),
    }),

    // ---- AI ----
    askAi: builder.mutation({
      query: (payload) => ({ url: 'ask-ai/', method: 'POST', body: payload }),
    }),
    sendFeedback: builder.mutation({
      query: ({ cache_id, helpful }) => ({ url: 'ask-ai/feedback/', method: 'POST', body: { cache_id, helpful } }),
    }),

    // ---- public data ----
    getLiveMatches: builder.query({
      query: () => 'live-matches/',
      providesTags: ['LiveMatches'],
    }),
    getPlayerProfile: builder.query({
      query: (name) => `player/?name=${encodeURIComponent(name)}`,
      keepUnusedDataFor: 300,
      providesTags: ['Player'],
    }),
    searchPlayers: builder.query({
      query: (q) => `player-search/?q=${encodeURIComponent(q)}`,
      keepUnusedDataFor: 120,
    }),
    getNews: builder.query({
      query: (searchTerm) => `news/?q=${encodeURIComponent(searchTerm)}`,
      providesTags: ['News'],
    }),
  }),
});

export const {
  useRegisterUserMutation,
  useLoginUserMutation,
  useGetMeQuery,
  useDeleteAccountMutation,
  useGetChatsQuery,
  useSaveChatMutation,
  useDeleteChatMutation,
  useAskAiMutation,
  useSendFeedbackMutation,
  useGetLiveMatchesQuery,
  useGetPlayerProfileQuery,
  useSearchPlayersQuery,
  useGetNewsQuery,
} = cricketApi;
