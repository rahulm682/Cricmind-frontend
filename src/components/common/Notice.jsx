import React from 'react';
import { AlertCircle, X } from 'lucide-react';

const Notice = ({ text, onDismiss }) => (
  <div
    role="alert"
    className="flex items-start gap-2.5 px-3.5 py-2.5 bg-red-500/10 border border-red-500/25 rounded-xl text-red-300 text-xs"
  >
    <AlertCircle size={14} className="shrink-0 mt-0.5" />
    <p className="flex-1 leading-snug">{text}</p>
    {onDismiss && (
      <button
        onClick={onDismiss}
        aria-label="Dismiss"
        className="shrink-0 p-0.5 rounded text-red-400/70 hover:text-red-300 transition-colors"
      >
        <X size={13} />
      </button>
    )}
  </div>
);

export default Notice;
