import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Settings, Mail, User as UserIcon, Activity, Trash2, Loader2, AlertTriangle } from 'lucide-react';
import { useDeleteAccountMutation, useGetMeQuery } from '../../services/cricketApi';
import { logout } from '../../features/authSlice';
import { getErrorMessage } from '../../utils/errors';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const Row = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-3 py-3.5 border-b border-slate-800/80 last:border-0">
    <div className="p-2 rounded-lg bg-slate-800/60 border border-slate-700/60 text-slate-400 shrink-0">
      <Icon size={15} />
    </div>
    <div className="min-w-0">
      <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">{label}</p>
      <p className="text-sm text-slate-200 truncate">{value || '—'}</p>
    </div>
  </div>
);

const AccountPage = () => {
  useDocumentTitle('Account');
  const dispatch = useDispatch();
  const { data: me, isLoading, error } = useGetMeQuery();
  const [deleteAccount, { isLoading: isDeleting, error: deleteError, reset }] = useDeleteAccountMutation();

  const [isConfirming, setIsConfirming] = useState(false);
  const [password, setPassword] = useState('');

  const handleDelete = async (e) => {
    e.preventDefault();
    try {
      await deleteAccount({ password }).unwrap();
      dispatch(logout()); // the account is gone: clear the session and every cached response
    } catch {
      // shown from `deleteError`
    }
  };

  const cancel = () => {
    setIsConfirming(false);
    setPassword('');
    reset();
  };

  const fullName = [me?.first_name, me?.last_name].filter(Boolean).join(' ');

  return (
    <div className="h-full flex flex-col overflow-y-auto px-4 md:px-8 py-6 scrollbar-thin">
      <div className="max-w-2xl mx-auto w-full space-y-8">
        <div>
          <h1 className="text-2xl font-black text-slate-100 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
              <Settings size={18} className="text-emerald-400" />
            </div>
            Account
          </h1>
          <p className="text-slate-500 mt-1.5 text-sm">Your profile and data.</p>
        </div>

        <section className="bg-slate-900 border border-slate-800 rounded-2xl px-6 py-2">
          {isLoading ? (
            <div className="py-6 space-y-4 animate-pulse" aria-label="Loading profile">
              {[0, 1, 2].map((i) => <div key={i} className="h-10 bg-slate-800 rounded-lg" />)}
            </div>
          ) : error ? (
            <p className="py-6 text-sm text-red-400">{getErrorMessage(error, "Couldn't load your profile.")}</p>
          ) : (
            <>
              <Row icon={UserIcon} label="Name" value={fullName} />
              <Row icon={Mail} label="Email" value={me?.email} />
              <Row icon={Activity} label="Favourite team" value={me?.favorite_team} />
            </>
          )}
        </section>

        <section className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6">
          <h2 className="flex items-center gap-2 text-sm font-bold text-red-400 uppercase tracking-wider mb-2">
            <AlertTriangle size={14} />
            Danger zone
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed mb-5">
            Deleting your account permanently removes your profile and all saved chats. This cannot be undone.
          </p>

          {!isConfirming ? (
            <button
              onClick={() => setIsConfirming(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-red-400 border border-red-500/30 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 size={14} />
              Delete my account
            </button>
          ) : (
            <form onSubmit={handleDelete} className="space-y-3">
              <label htmlFor="delete-password" className="block text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Confirm with your password
              </label>
              <input
                id="delete-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/30"
              />
              {deleteError && (
                <p role="alert" className="text-sm text-red-400">
                  {deleteError.status === 403
                    ? 'That password is incorrect.'
                    : getErrorMessage(deleteError, "Couldn't delete your account.")}
                </p>
              )}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={!password || isDeleting}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-600 transition-colors"
                >
                  {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  Permanently delete
                </button>
                <button
                  type="button"
                  onClick={cancel}
                  className="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};

export default AccountPage;
