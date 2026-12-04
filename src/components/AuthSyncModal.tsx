'use client';

import { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  X,
} from 'lucide-react';
import type { SyncStatus } from '@/hooks/useGoalStore';

interface AuthSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  isCloudConfigured: boolean;
  user: User | null;
  authLoading: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  onSignInWithPassword: (
    email: string,
    password: string
  ) => Promise<{ error: string | null }>;
  onSignUpWithPassword: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  onSendMagicLink: (email: string) => Promise<{ error: string | null }>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
}

type AuthMethod = 'password' | 'magic_link';
type PasswordMode = 'signin' | 'signup';

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Not synced yet';
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

export function AuthSyncModal({
  isOpen,
  onClose,
  isCloudConfigured,
  user,
  authLoading,
  syncStatus,
  syncError,
  lastSyncedAt,
  onSignInWithPassword,
  onSignUpWithPassword,
  onSendMagicLink,
  onSignOut,
  onSyncNow,
}: AuthSyncModalProps) {
  const [authMethod, setAuthMethod] = useState<AuthMethod>('password');
  const [passwordMode, setPasswordMode] = useState<PasswordMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (authMethod === 'magic_link') {
      const res = await onSendMagicLink(email);
      if (res.error) {
        setFeedback({ kind: 'error', text: res.error });
      } else {
        setFeedback({
          kind: 'success',
          text: 'Magic link sent! Check your email on this device to sign in.',
        });
      }
      return;
    }

    if (passwordMode === 'signin') {
      const res = await onSignInWithPassword(email, password);
      if (res.error) {
        setFeedback({ kind: 'error', text: res.error });
      } else {
        setFeedback({ kind: 'success', text: 'Signed in and syncing.' });
      }
    } else {
      const res = await onSignUpWithPassword(email, password);
      if (res.error) {
        setFeedback({ kind: 'error', text: res.error });
      } else if (res.needsConfirmation) {
        setFeedback({
          kind: 'success',
          text: 'Account created! Check your inbox to confirm your email.',
        });
      } else {
        setFeedback({
          kind: 'success',
          text: 'Account created and synced with your goals.',
        });
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-sync-title"
    >
      <div className="w-full max-w-md rounded-t-2xl border border-border-stone bg-surface p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-stone bg-paper text-sage">
              {isCloudConfigured ? (
                <Cloud className="h-4 w-4" />
              ) : (
                <CloudOff className="h-4 w-4 text-muted" />
              )}
            </div>
            <div>
              <h2
                id="cloud-sync-title"
                className="font-serif text-lg font-semibold text-ink"
              >
                Cloud Sync
              </h2>
              <p className="text-xs text-muted">
                Sync goals seamlessly across your phone &amp; laptop
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-stone bg-paper text-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isCloudConfigured ? (
          <div className="mt-4 space-y-3 rounded-xl border border-border-stone bg-paper p-4 text-xs text-muted">
            <p className="font-semibold text-ink">
              Supabase environment variables are not configured yet.
            </p>
            <p>
              Cadence is running in <strong>Local Only</strong> mode using your
              browser&apos;s storage. To enable multi-device cloud sync:
            </p>
            <ol className="list-decimal space-y-1 pl-4">
              <li>Create a free project at supabase.com.</li>
              <li>
                Run <code className="text-ink">supabase/schema.sql</code> in the
                SQL Editor.
              </li>
              <li>
                Add <code className="text-ink">NEXT_PUBLIC_SUPABASE_URL</code>{' '}
                and{' '}
                <code className="text-ink">
                  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
                </code>{' '}
                to <code className="text-ink">.env.local</code> (or Vercel
                Project Settings).
              </li>
            </ol>
          </div>
        ) : user ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-border-stone bg-paper p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Signed in as
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    {user.email}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    syncStatus === 'error'
                      ? 'bg-terracotta-soft text-terracotta'
                      : syncStatus === 'syncing'
                        ? 'bg-surface-muted text-ink'
                        : 'bg-sage-soft text-sage'
                  }`}
                >
                  {syncStatus === 'syncing' ? (
                    <RefreshCw className="h-3 w-3 animate-spin" />
                  ) : syncStatus === 'error' ? (
                    <AlertCircle className="h-3 w-3" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  <span>
                    {syncStatus === 'syncing'
                      ? 'Syncing…'
                      : syncStatus === 'error'
                        ? 'Sync Error'
                        : 'Synced'}
                  </span>
                </span>
              </div>

              <p className="mt-2 text-xs text-muted">
                Last synced: {formatSyncTime(lastSyncedAt)}
              </p>

              {syncError && (
                <p className="mt-2 rounded-lg border border-terracotta-border bg-terracotta-soft px-2.5 py-1.5 text-xs text-terracotta">
                  {syncError}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={syncStatus === 'syncing'}
                onClick={() => void onSyncNow()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sage px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs disabled:opacity-60 dark:text-paper"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    syncStatus === 'syncing' ? 'animate-spin' : ''
                  }`}
                />
                <span>Sync Now</span>
              </button>

              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onSignOut()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border-stone bg-paper px-3.5 py-2.5 text-xs font-semibold text-ink hover:border-terracotta hover:text-terracotta disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Method Switcher */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border-stone bg-paper p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('password');
                  setFeedback(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                  authMethod === 'password'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Email &amp; Password</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('magic_link');
                  setFeedback(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                  authMethod === 'magic_link'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Magic Link</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-muted">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-border-stone bg-paper px-3 py-2 text-base text-ink focus:border-sage focus:outline-none sm:text-sm"
                />
              </div>

              {authMethod === 'password' && (
                <div>
                  <label className="block text-xs font-medium text-muted">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={
                      passwordMode === 'signin'
                        ? 'current-password'
                        : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="mt-1 w-full rounded-xl border border-border-stone bg-paper px-3 py-2 text-base text-ink focus:border-sage focus:outline-none sm:text-sm"
                  />
                </div>
              )}

              {feedback && (
                <div
                  className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                    feedback.kind === 'success'
                      ? 'border-sage-border bg-sage-soft text-sage'
                      : 'border-terracotta-border bg-terracotta-soft text-terracotta'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-xl bg-sage px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-opacity disabled:opacity-60 dark:text-paper"
              >
                {authLoading
                  ? 'Please wait…'
                  : authMethod === 'magic_link'
                    ? 'Send Magic Link'
                    : passwordMode === 'signin'
                      ? 'Sign In & Sync'
                      : 'Create Account'}
              </button>
            </form>

            {authMethod === 'password' && (
              <div className="text-center text-xs text-muted">
                {passwordMode === 'signin' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordMode('signup');
                      setFeedback(null);
                    }}
                    className="underline hover:text-ink"
                  >
                    New here? Create an account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordMode('signin');
                      setFeedback(null);
                    }}
                    className="underline hover:text-ink"
                  >
                    Already have an account? Sign in
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
