import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { AicaStore } from '../types/aica';

const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
const supabaseUrl = metaEnv?.VITE_SUPABASE_URL;
const supabaseAnonKey = metaEnv?.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let cachedClient: SupabaseClient | null = null;

export function validateEmailAddress(email: string): boolean {
  const clean = email.trim();
  if (!clean || clean.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

export function normalizeOtpToken(token: string): string {
  return token.replace(/\s+/g, '').trim();
}

export function validateOtpToken(token: string): boolean {
  const clean = normalizeOtpToken(token);
  return /^\d{6,8}$/.test(clean);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return cachedClient;
}

export async function getCurrentUser(): Promise<User | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getUser();
  return data.user ?? null;
}

export function onSupabaseAuthChange(callback: (user: User | null) => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};
  const {
    data: { subscription },
  } = client.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
  return () => subscription.unsubscribe();
}

export async function sendEmailOtp(email: string): Promise<{ ok: boolean; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!validateEmailAddress(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: 'Supabase authentication is not configured in this environment.' };
  }
  const { error } = await client.auth.signInWithOtp({
    email: cleanEmail,
    options: { shouldCreateUser: true },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function verifyEmailOtp(
  email: string,
  token: string
): Promise<{ user: User | null; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanToken = normalizeOtpToken(token);
  if (!validateEmailAddress(cleanEmail)) {
    return { user: null, error: 'Please provide a valid email address.' };
  }
  if (!validateOtpToken(cleanToken)) {
    return { user: null, error: 'Enter the 6-digit verification code sent to your email.' };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { user: null, error: 'Supabase authentication is not configured in this environment.' };
  }
  const { data, error } = await client.auth.verifyOtp({
    email: cleanEmail,
    token: cleanToken,
    type: 'email',
  });
  if (error) return { user: null, error: error.message };
  return { user: data.user ?? null };
}

export async function signOutSupabase() {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

/**
 * Migrates local guest-mode records into the authenticated user's Supabase workspace snapshot table.
 * Requires the SQL migration in DATABASE.md (`aica_user_workspaces` table with RLS).
 */
export async function migrateGuestStoreToCloud(userId: string, store: AicaStore): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase not configured.' };
  const { error } = await client.from('aica_user_workspaces').upsert(
    {
      user_id: userId,
      payload: store,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function loadCloudStore(userId: string): Promise<AicaStore | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client
    .from('aica_user_workspaces')
    .select('payload')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data?.payload) return null;
  return data.payload as AicaStore;
}
