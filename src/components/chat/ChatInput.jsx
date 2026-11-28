import React, { useEffect, useRef, useState } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { MAX_QUESTION_LENGTH } from '../../constants/prompts';

const MAX_HEIGHT_PX = 160;

const ChatInput = ({ onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef(null);
  const wasLoading = useRef(false);

  // Give the keyboard back to the user when an answer arrives.
  useEffect(() => {
    if (wasLoading.current && !isLoading) textareaRef.current?.focus();
    wasLoading.current = isLoading;
  }, [isLoading]);

  const resize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT_PX)}px`;
  };

  const submit = () => {
    const text = input.trim();
    if (!text || isLoading) return;
    onSendMessage(text);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e) => {
    // Enter sends, Shift+Enter inserts a newline. Ignore Enter while an IME is composing.
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const showCounter = input.length > MAX_QUESTION_LENGTH * 0.8;

  return (
    <div className="w-full bg-slate-900 border border-slate-700 rounded-xl shadow-lg focus-within:border-emerald-500/50 focus-within:ring-1 focus-within:ring-emerald-500/50 transition-all">
      <form onSubmit={handleSubmit} className="flex w-full items-end p-2 gap-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          maxLength={MAX_QUESTION_LENGTH}
          onChange={(e) => {
            setInput(e.target.value);
            resize();
          }}
          onKeyDown={handleKeyDown}
          aria-label="Ask Cricmind a question"
          placeholder="E.g., Compare the economy rate of Jasprit Bumrah and Rashid Khan..."
          className="flex-1 resize-none bg-transparent border-none text-slate-200 text-sm md:text-base focus:outline-none px-3 py-2.5 placeholder:text-slate-600 leading-snug"
        />
        {showCounter && (
          <span className="self-center text-[10px] text-slate-500 tabular-nums shrink-0">
            {input.length}/{MAX_QUESTION_LENGTH}
          </span>
        )}
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          aria-label={isLoading ? 'Waiting for the answer' : 'Send message'}
          className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-950 p-3 rounded-lg transition-colors flex items-center justify-center shrink-0"
        >
          {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
        </button>
      </form>
    </div>
  );
};

export default ChatInput;
