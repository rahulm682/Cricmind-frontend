import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

// Catches render errors so one broken widget (a bad chart, a malformed API response) shows a
// message instead of blanking the whole app. Pass `fallback` for a compact inline version.
export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('UI error caught by ErrorBoundary:', error, info?.componentStack);
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    return (
      <div role="alert" className="h-full flex flex-col items-center justify-center text-center px-6 py-20">
        <div className="w-14 h-14 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mb-5 border border-red-500/20">
          <AlertTriangle size={26} />
        </div>
        <h2 className="text-lg font-bold text-slate-200 mb-2">Something went wrong</h2>
        <p className="text-slate-500 text-sm max-w-sm mb-6">
          This part of the app hit an unexpected error. Your chats are safe.
        </p>
        <div className="flex gap-3">
          <button
            onClick={this.reset}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors"
          >
            <RefreshCw size={14} />
            Try again
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/10 transition-colors"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
