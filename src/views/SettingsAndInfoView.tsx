import React, { useEffect, useState } from 'react';
import { Cloud, Database, Download, LogOut, Shield, Trash2 } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import {
  AicaStore,
  ExplanationDepth,
  ExplanationLanguage,
  LearningLevel,
  ThemeMode,
  UserSettings,
} from '../types/aica';
import {
  getCurrentUser,
  isSupabaseConfigured,
  migrateGuestStoreToCloud,
  onSupabaseAuthChange,
  signOutSupabase,
} from '../utils/supabaseClient';
import { OtpAuthPanel } from '../components/OtpAuthPanel';

interface SettingsViewProps {
  store: AicaStore;
  authUser?: User | null;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onClearChatHistory: () => void;
  onClearAllData: () => void;
  onCloudStoreLoaded: (cloud: AicaStore) => void;
  onAuthSuccess?: (user: User) => void | Promise<void>;
  onSignedOut?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  store,
  authUser: externalUser,
  onUpdateSettings,
  onClearChatHistory,
  onClearAllData,
  onCloudStoreLoaded,
  onAuthSuccess,
  onSignedOut,
}) => {
  const [health, setHealth] = useState<{
    aiConfigured: boolean;
    model: string;
    rateLimitPerMinute: number;
    supabaseConfigured: boolean;
  } | null>(null);
  const [user, setUser] = useState<User | null>(externalUser ?? null);
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    setUser(externalUser ?? null);
  }, [externalUser]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => null);
    if (isSupabaseConfigured) {
      getCurrentUser().then(setUser).catch(() => null);
      return onSupabaseAuthChange((nextUser) => setUser(nextUser));
    }
  }, []);

  const handleMigrateToCloud = async () => {
    if (!user) return;
    const res = await migrateGuestStoreToCloud(user.id, store);
    setAuthMsg(
      res.ok
        ? 'Guest learning data migrated to your Supabase account.'
        : `Migration error: ${res.error}`
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aica-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold">Application Settings</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Personalize your theme, learning preferences, accessibility, and data storage.
        </p>
      </div>

      {/* Profile & Learning Preferences */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="font-display text-lg font-semibold">Profile &amp; Learning Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
          <label className="block">
            <span className="text-xs text-slate-500">Student Name</span>
            <input
              type="text"
              value={store.settings.profileName}
              onChange={(e) => onUpdateSettings({ profileName: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">Target Career</span>
            <input
              type="text"
              value={store.settings.targetCareer}
              onChange={(e) => onUpdateSettings({ targetCareer: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            />
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">Preferred Language</span>
            <select
              value={store.settings.preferredLanguage}
              onChange={(e) => onUpdateSettings({ preferredLanguage: e.target.value as ExplanationLanguage })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <option value="Simple English">Simple English</option>
              <option value="Telugu">Telugu</option>
              <option value="English with occasional Telugu explanations">English with occasional Telugu explanations</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">Bomma AI Default Level (Concept lessons auto-progress L1→L4)</span>
            <select
              value={store.settings.preferredLevel}
              onChange={(e) => onUpdateSettings({ preferredLevel: e.target.value as LearningLevel })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <option value="Absolute beginner">Absolute beginner</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">Explanation Depth</span>
            <select
              value={store.settings.preferredDepth}
              onChange={(e) => onUpdateSettings({ preferredDepth: e.target.value as ExplanationDepth })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <option value="Quick explanation">Quick explanation</option>
              <option value="Standard explanation">Standard explanation</option>
              <option value="Deep conceptual explanation">Deep conceptual explanation</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">Daily Study Goal (Minutes)</span>
            <input
              type="number"
              min={5}
              max={240}
              value={store.settings.dailyGoalMinutes}
              onChange={(e) => onUpdateSettings({ dailyGoalMinutes: Math.max(5, Number(e.target.value) || 30) })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            />
          </label>
        </div>
      </div>

      {/* Appearance & Accessibility */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="font-display text-lg font-semibold">Theme &amp; Accessibility</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
          <label className="block">
            <span className="text-xs text-slate-500">Theme</span>
            <select
              value={store.settings.theme}
              onChange={(e) => onUpdateSettings({ theme: e.target.value as ThemeMode })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <option value="dark">Dark Mode</option>
              <option value="light">Light Mode</option>
              <option value="system">System Default</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-slate-500">Text Size</span>
            <select
              value={store.settings.textScale}
              onChange={(e) => onUpdateSettings({ textScale: e.target.value as 'standard' | 'large' })}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <option value="standard">Standard</option>
              <option value="large">Large (High Readability)</option>
            </select>
          </label>
          <label className="flex items-center gap-2.5 pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={store.settings.reducedMotion}
              onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })}
            />
            <span className="text-xs sm:text-sm">Reduced Animation Mode</span>
          </label>
        </div>
      </div>

      {/* Authentication & Cloud Sync (Guest Mode + Optional Supabase) */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Cloud className="w-5 h-5 text-blue-600 dark:text-sky-400" />
          <h2 className="font-display text-lg font-semibold">Account &amp; Database Mode</h2>
        </div>

        {user ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
            <div>
              <div className="font-semibold">Signed in as {user.email}</div>
              <div className="text-slate-500">Passwordless Email OTP · Supabase Cloud Sync active</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleMigrateToCloud} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs cursor-pointer">
                Sync Guest Data to Cloud
              </button>
              <button
                type="button"
                onClick={async () => {
                  await signOutSupabase();
                  setUser(null);
                  setAuthMsg('Signed out. Local Guest Mode remains available.');
                  onCloudStoreLoaded(store);
                  onSignedOut?.();
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <OtpAuthPanel
            onAuthSuccess={async (authenticatedUser) => {
              setUser(authenticatedUser);
              setAuthMsg(`Signed in as ${authenticatedUser.email || 'user'}.`);
              await onAuthSuccess?.(authenticatedUser);
            }}
          />
        )}
        {authMsg && <p className="text-xs text-blue-600 dark:text-sky-400">{authMsg}</p>}
      </div>

      {/* AI Service Status & Data Management */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-500" />
          <h2 className="font-display text-lg font-semibold">AI Service Status &amp; Data Controls</h2>
        </div>

        {health && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono space-y-1">
            <div>Server-Side Gemini API: {health.aiConfigured ? 'Configured' : 'Not configured (check Settings > Secrets)'}</div>
            <div>Active Model: {health.model}</div>
            <div>Rate Limit: {health.rateLimitPerMinute} AI requests / minute</div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Backup JSON</span>
          </button>
          <button
            type="button"
            onClick={onClearChatHistory}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
          >
            Clear Bomma Chat History
          </button>
          {confirmClearAll ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClearAll(false);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-medium cursor-pointer"
              >
                Confirm Erase All Local Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="px-4 py-2 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Erase All Guest Data</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────── ABOUT AICA ─────────────────────────── */
export const AboutAicaView: React.FC<{ onNavigatePrivacy: () => void; onNavigateTerms: () => void }> = ({
  onNavigatePrivacy,
  onNavigateTerms,
}) => (
  <div className="space-y-6 max-w-4xl">
    <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
      <h1 className="font-display text-2xl font-bold">About AICA — Artificial Intelligence Concept Academy</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        AICA is an AI-powered conceptual learning platform designed to help students, third-year engineering learners, exam aspirants, and self-learners understand concepts from first principles instead of memorizing textbook lines.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="font-semibold">15-Section Teaching Methodology</div>
          <p className="text-xs text-slate-500 mt-1">
            Moves from prerequisites, simple intuition, and everyday examples to formulas, common mistakes, code, interviews, and active recall.
          </p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="font-semibold">Bomma AI &amp; Bilingual Support</div>
          <p className="text-xs text-slate-500 mt-1">
            Supports Simple English, Telugu, and mixed English-Telugu explanations with a patient, non-judgmental study companion.
          </p>
        </div>
      </div>
      <div className="flex gap-4 pt-2 text-xs">
        <button type="button" onClick={onNavigatePrivacy} className="text-blue-600 dark:text-sky-400 hover:underline cursor-pointer">
          Read Privacy Policy
        </button>
        <button type="button" onClick={onNavigateTerms} className="text-blue-600 dark:text-sky-400 hover:underline cursor-pointer">
          Read Terms of Use
        </button>
      </div>
    </div>
  </div>
);

/* ─────────────────────────── PRIVACY POLICY & TERMS ─────────────────────────── */
export const PrivacyPolicyView: React.FC = () => (
  <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 max-w-4xl text-sm leading-relaxed">
    <div className="flex items-center gap-2">
      <Shield className="w-5 h-5 text-blue-600 dark:text-sky-400" />
      <h1 className="font-display text-2xl font-bold">Privacy Policy &amp; Data Handling</h1>
    </div>
    <p className="text-slate-600 dark:text-slate-300">
      <strong>Guest Mode Storage:</strong> When using AICA without signing in, your notes, flashcards, bookmarks, chat conversations, and learning history are stored locally in your browser&apos;s <code className="font-mono">localStorage</code>. You can export or erase this data anytime in Settings.
    </p>
    <p className="text-slate-600 dark:text-slate-300">
      <strong>How AI Requests Are Processed:</strong> Prompts you submit to the Concept Engine or Bomma AI are sent over HTTPS to AICA&apos;s backend Express server, which forwards the request to the Gemini API using server-side credentials (<code className="font-mono">store: false</code> is passed on lesson and single-turn queries). Never enter passwords, government IDs, or sensitive secrets into AI chat boxes.
    </p>
    <p className="text-slate-600 dark:text-slate-300">
      <strong>Uploaded Files:</strong> Files uploaded for File-Based Learning (PDF, TXT, images) are validated for type and size, sent only for your requested study task, and treated strictly as untrusted data.
    </p>
  </div>
);

export const TermsView: React.FC = () => (
  <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 max-w-4xl text-sm leading-relaxed">
    <h1 className="font-display text-2xl font-bold">Terms of Use</h1>
    <p className="text-slate-600 dark:text-slate-300">
      AICA is an educational learning tool. AI-generated lessons, practice questions, code reviews, and interview feedback are provided for study guidance and conceptual clarity—not as official exam keys, professional legal/medical advice, or formal hiring evaluations.
    </p>
    <p className="text-slate-600 dark:text-slate-300">
      Always verify critical mathematical calculations, safety-critical engineering formulas, and official exam syllabi against authoritative textbooks and official examination boards.
    </p>
  </div>
);
