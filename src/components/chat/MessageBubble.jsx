import React, { Suspense, lazy, useState } from 'react';
import { User, Bot, Copy, Check, ThumbsUp, ThumbsDown, AlertCircle } from 'lucide-react';
import ErrorBoundary from '../common/ErrorBoundary';
import DeveloperPanel from '../data/DeveloperPanel';
import { useSendFeedbackMutation } from '../../services/cricketApi';

// recharts is heavy; only download it when a message actually has a chart.
const DataVisualizer = lazy(() => import('../data/DataVisualizer'));

const BotAvatar = () => (
  <div className="shrink-0 mt-1 w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shadow-sm shadow-emerald-900/20">
    <Bot size={15} className="text-emerald-400" />
  </div>
);

const UserAvatar = () => (
  <div className="shrink-0 mt-1 w-7 h-7 rounded-lg bg-slate-800 border border-slate-700/80 flex items-center justify-center">
    <User size={15} className="text-slate-400" />
  </div>
);

const ChartFallback = (
  <div className="mt-3 text-xs text-slate-600 italic">The chart for this answer couldn&apos;t be displayed.</div>
);

const ChartSkeleton = () => <div className="mt-3 h-72 w-full rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />;

const iconButton =
  'p-1.5 rounded-md text-slate-600 hover:text-slate-300 hover:bg-slate-800/70 transition-colors disabled:cursor-default';

const MessageActions = ({ message }) => {
  const [copied, setCopied] = useState(false);
  const [vote, setVote] = useState(null); // 'up' | 'down' | null
  const [sendFeedback, { isLoading }] = useSendFeedbackMutation();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked (insecure context / permissions): nothing useful to do.
    }
  };

  const submitVote = async (helpful) => {
    if (vote || isLoading) return;
    setVote(helpful ? 'up' : 'down');
    try {
      await sendFeedback({ cache_id: message.cache_id, helpful }).unwrap();
    } catch {
      setVote(null); // let them try again
    }
  };

  return (
    <div className="flex items-center gap-0.5 mt-1.5 ml-0.5">
      <button onClick={copy} className={iconButton} aria-label={copied ? 'Copied' : 'Copy answer'} title="Copy answer">
        {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
      </button>

      {message.cache_id && (
        <>
          <button
            onClick={() => submitVote(true)}
            disabled={!!vote}
            className={`${iconButton} ${vote === 'up' ? '!text-emerald-400' : ''}`}
            aria-label="Good answer"
            aria-pressed={vote === 'up'}
            title="Good answer"
          >
            <ThumbsUp size={13} />
          </button>
          <button
            onClick={() => submitVote(false)}
            disabled={!!vote}
            className={`${iconButton} ${vote === 'down' ? '!text-red-400' : ''}`}
            aria-label="Bad answer"
            aria-pressed={vote === 'down'}
            title="Bad answer"
          >
            <ThumbsDown size={13} />
          </button>
          {vote && (
            <span className="text-[11px] text-slate-600 ml-1.5">
              {vote === 'up' ? 'Thanks for the feedback!' : "Thanks, we won't show this answer again."}
            </span>
          )}
        </>
      )}
    </div>
  );
};

const MessageBubble = ({ message }) => {
  const isUser = message.role === 'user';
  const content = typeof message.content === 'string' ? message.content : '';

  if (isUser) {
    return (
      <div className="flex w-full justify-end mb-5 gap-2.5 animate-in fade-in slide-in-from-bottom-1 duration-200">
        <div className="max-w-[80%] flex flex-col items-end">
          <div className="px-4 py-3 rounded-2xl rounded-tr-sm bg-gradient-to-br from-emerald-950/60 to-slate-900 border border-emerald-900/50 text-emerald-50 text-sm leading-relaxed shadow-sm">
            <p className="whitespace-pre-wrap break-words">{content}</p>
          </div>
        </div>
        <UserAvatar />
      </div>
    );
  }

  if (message.isError) {
    return (
      <div className="flex w-full justify-start mb-5 gap-2.5 animate-in fade-in slide-in-from-bottom-1 duration-200">
        <BotAvatar />
        <div className="max-w-[85%] flex items-start gap-2 px-4 py-3 rounded-2xl rounded-tl-sm bg-red-500/5 border border-red-500/20 text-red-300 text-sm leading-relaxed">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <p>{content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full justify-start mb-5 gap-2.5 animate-in fade-in slide-in-from-bottom-1 duration-200">
      <BotAvatar />
      <div className="max-w-[85%] flex flex-col items-start min-w-0">
        <span className="text-[10px] font-semibold text-emerald-500/70 uppercase tracking-widest mb-1.5 ml-0.5">
          Cricmind AI
        </span>

        <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-slate-900 border border-slate-800/80 text-slate-200 text-sm leading-relaxed shadow-sm">
          <p className="whitespace-pre-wrap break-words">{content.trim()}</p>
        </div>

        {message.chart_config && (
          <div className="w-full mt-3">
            <ErrorBoundary fallback={ChartFallback}>
              <Suspense fallback={<ChartSkeleton />}>
                <DataVisualizer config={message.chart_config} />
              </Suspense>
            </ErrorBoundary>
          </div>
        )}

        <MessageActions message={message} />
        <DeveloperPanel message={message} />
      </div>
    </div>
  );
};

export default MessageBubble;
