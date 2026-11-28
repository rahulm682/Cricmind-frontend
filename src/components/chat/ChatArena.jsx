import React, { useEffect, useRef, useState } from 'react';
import { Bot } from 'lucide-react';
import MessageBubble from './MessageBubble';
import { SUGGESTED_PROMPTS } from '../../constants/prompts';

const ThinkingBubble = () => {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex w-full justify-start mb-6" role="status" aria-label="Cricmind is thinking">
      <div className="w-8 h-8 rounded bg-emerald-500/20 text-emerald-400 flex items-center justify-center mr-3 shrink-0 mt-1 border border-emerald-500/30">
        <Bot size={18} />
      </div>
      <div className="max-w-[85%] flex flex-col items-start gap-1.5">
        <div className="px-5 py-4 bg-slate-800/50 border border-slate-700/50 rounded-2xl rounded-tl-sm flex items-center gap-1.5 h-[46px]">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
        {slow && <span className="text-xs text-slate-500 ml-1">Still crunching the numbers…</span>}
      </div>
    </div>
  );
};

const ChatArena = ({ messages, isGenerating, onSendMessage }) => {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  return (
    <div className="flex-1 overflow-y-auto px-4 md:px-8 pt-4 pb-40 scrollbar-thin">
      <div className="max-w-4xl mx-auto flex flex-col" role="log" aria-live="polite" aria-relevant="additions">
        {messages.length === 0 ? (
          <div className="text-center text-slate-500 mt-16 md:mt-20 flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mb-4 border border-slate-700">
              <span className="text-2xl" aria-hidden="true">🏏</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-300 mb-2">Welcome to Cricmind</h2>
            <p className="max-w-md text-sm leading-relaxed">
              Ask anything about IPL history: player stats, team records, head-to-head comparisons.
            </p>

            <div className="mt-8 flex flex-col gap-2 w-full max-w-md">
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Try asking</span>
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => onSendMessage(prompt)}
                  disabled={isGenerating}
                  className="text-left px-4 py-3 rounded-xl text-sm text-slate-400 hover:text-slate-200 bg-slate-900 hover:bg-slate-800/70 border border-slate-800 hover:border-emerald-500/30 transition-all duration-150 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, index) => <MessageBubble key={index} message={msg} />)
        )}

        {isGenerating && <ThinkingBubble />}

        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default ChatArena;
