import React from 'react';
import ChatArena from './ChatArena';
import ChatInput from './ChatInput';
import Notice from '../common/Notice';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const ChatView = ({ messages, isGenerating, onSendMessage, notice, onDismissNotice }) => {
  useDocumentTitle('Data Analyst');

  return (
    <div className="h-full flex flex-col relative">
      <ChatArena messages={messages} isGenerating={isGenerating} onSendMessage={onSendMessage} />

      <div className="absolute bottom-0 w-full bg-gradient-to-t from-slate-950 via-slate-950 to-transparent pt-6 pb-4 px-4 md:px-8">
        <div className="max-w-4xl mx-auto space-y-2">
          {notice && <Notice text={notice.text} onDismiss={onDismissNotice} />}
          <ChatInput onSendMessage={onSendMessage} isLoading={isGenerating} />
          <p className="text-center text-[11px] text-slate-600">
            Cricmind can make mistakes. Double-check important stats.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChatView;
