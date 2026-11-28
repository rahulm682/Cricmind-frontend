import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import MainLayout from './components/layout/MainLayout';
import Sidebar from './components/layout/Sidebar';
import ChatView from './components/chat/ChatView';
import AuthScreen from './components/auth/AuthScreen';
import ErrorBoundary from './components/common/ErrorBoundary';
import PageLoader from './components/common/PageLoader';
import { useChatManager } from './hooks/useChatManager';

// Secondary pages are loaded on demand to keep the first download small (recharts is large).
const NewsDesk = lazy(() => import('./components/news/NewsDesk'));
const PlayerProfile = lazy(() => import('./components/players/PlayerProfile'));
const LiveMatches = lazy(() => import('./components/live/LiveMatches'));
const AccountPage = lazy(() => import('./components/account/AccountPage'));

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    chats,
    activeChatId,
    currentMessages,
    isGenerating,
    isLoadingChats,
    notice,
    dismissNotice,
    setActiveChatId,
    handleNewChat,
    handleSendMessage,
    handleDeleteChat,
  } = useChatManager();

  return (
    <MainLayout
      sidebarContent={({ closeOnMobile }) => (
        <Sidebar
          chats={chats}
          activeChatId={activeChatId}
          isLoadingChats={isLoadingChats}
          onNewChat={() => {
            handleNewChat();
            navigate('/');
          }}
          onSelectChat={(id) => {
            setActiveChatId(id);
            navigate('/');
          }}
          onDeleteChat={handleDeleteChat}
          onPromptSelect={(prompt) => {
            navigate('/');
            handleSendMessage(prompt);
          }}
          onNavigate={(path) => navigate(path)}
          onAfterAction={closeOnMobile}
        />
      )}
      chatContent={
        // Re-keyed per route so a crashed page recovers when the user navigates away.
        <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route
                path="/"
                element={
                  <ChatView
                    messages={currentMessages}
                    isGenerating={isGenerating}
                    onSendMessage={handleSendMessage}
                    notice={notice}
                    onDismissNotice={dismissNotice}
                  />
                }
              />
              <Route path="/news" element={<NewsDesk />} />
              <Route path="/players" element={<PlayerProfile />} />
              <Route path="/live" element={<LiveMatches />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      }
    />
  );
}

export default function App() {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  return <Router>{isAuthenticated ? <AppContent /> : <AuthScreen />}</Router>;
}
