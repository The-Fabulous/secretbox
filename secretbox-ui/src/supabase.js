import { createClient } from '@supabase/supabase-js';
import { readSupabaseConfig } from './utils/supabaseConfig';

const config = readSupabaseConfig(import.meta.env);
export const supabase = config ? createClient(config.url, config.key, {
  auth: {
    flowType: 'pkce',
    storageKey: 'secretbox-supabase-auth-v1',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
}) : null;

export const publicSignup = import.meta.env.VITE_SUPABASE_PUBLIC_SIGNUP === 'true';

export function accountRedirectUrl() {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}
