import React, { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { ArrowLeft, CheckCircle2, ChevronDown, ChevronUp, KeyRound, Mail, RefreshCw } from 'lucide-react';
import {
  isSupabaseConfigured,
  normalizeOtpToken,
  sendEmailOtp,
  validateEmailAddress,
  validateOtpToken,
  verifyEmailOtp,
} from '../utils/supabaseClient';

interface OtpAuthPanelProps {
  onAuthSuccess: (user: User) => void | Promise<void>;
  compact?: boolean;
}

export const OtpAuthPanel: React.FC<OtpAuthPanelProps> = ({ onAuthSuccess, compact = false }) => {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!validateEmailAddress(cleanEmail)) {
      setError('Enter a valid email address (for example, student@college.edu).');
      return;
    }
    if (!isSupabaseConfigured) {
      setError('Supabase credentials are not configured yet. Continuing in local Guest Mode — see setup guide below.');
      return;
    }

    setLoading(true);
    try {
      const res = await sendEmailOtp(cleanEmail);
      if (!res.ok) {
        setError(res.error || 'Could not send verification code.');
        return;
      }
      setEmail(cleanEmail);
      setStep('otp');
      setResendSeconds(60);
      setInfoMsg(`We sent a 6-digit login code to ${cleanEmail}. Check your inbox and spam folder.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanToken = normalizeOtpToken(otp);
    if (!validateOtpToken(cleanToken)) {
      setError('Enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyEmailOtp(email, cleanToken);
      if (res.error || !res.user) {
        setError(res.error || 'Invalid or expired verification code. Please try again.');
        return;
      }
      setInfoMsg('Email verified! Syncing your workspace...');
      await onAuthSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendSeconds > 0 || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await sendEmailOtp(email);
      if (!res.ok) {
        setError(res.error || 'Unable to resend OTP right now.');
        return;
      }
      setResendSeconds(60);
      setInfoMsg(`A fresh 6-digit code has been sent to ${email}.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={compact ? 'space-y-4' : 'space-y-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800'}>
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
          <KeyRound className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          <span>Passwordless Email OTP Sign-In</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {step === 'email'
            ? 'Sign in or create an AICA cloud account using a 6-digit code sent to your email — no passwords needed.'
            : `Enter the 6-digit OTP code sent to ${email}.`}
        </p>
      </div>

      {!isSupabaseConfigured && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
          <div className="font-semibold">Guest Mode Active (Supabase Env Not Configured)</div>
          <p>
            Your notes, lessons, flashcards, and progress are safely stored in your browser&apos;s <code className="font-mono">localStorage</code>. Add <code className="font-mono">VITE_SUPABASE_URL</code> and <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to enable cloud OTP login.
          </p>
        </div>
      )}

      {step === 'email' ? (
        <form onSubmit={handleSendOtp} className="space-y-3" noValidate>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Email Address</span>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            <span>{loading ? 'Sending OTP...' : 'Send OTP'}</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-3" noValidate>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">6-Digit OTP Code</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              autoComplete="one-time-code"
              className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{loading ? 'Verifying...' : 'Verify & Sign In'}</span>
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={resendSeconds > 0 || loading}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              {resendSeconds > 0 ? `Resend OTP (${resendSeconds}s)` : 'Resend OTP'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('email');
                setOtp('');
                setError(null);
                setInfoMsg(null);
              }}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Use Different Email</span>
            </button>
          </div>
        </form>
      )}

      {infoMsg && (
        <div role="status" className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2">
          {infoMsg}
        </div>
      )}

      {error && (
        <div role="alert" className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setShowSetupGuide((prev) => !prev)}
          aria-expanded={showSetupGuide}
          className="text-xs font-medium text-blue-600 dark:text-sky-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
        >
          <span>Supabase OTP Email Setup Guide</span>
          {showSetupGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showSetupGuide && (
          <div className="mt-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
            <p>1. Enable <strong>Email</strong> provider in Supabase Dashboard → Authentication → Providers.</p>
            <p>
              2. Customize <strong>Authentication → Email Templates → Magic Link</strong> to include{' '}
              <code className="font-mono px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">{'{{ .Token }}'}</code> so users receive a 6-digit numeric OTP directly in their inbox.
            </p>
            <p>
              3. Run the <code className="font-mono">DATABASE.md</code> SQL migration so <code className="font-mono">aica_user_workspaces</code> enforces Row-Level Security (<code className="font-mono">auth.uid() = user_id</code>).
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
