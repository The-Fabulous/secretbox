export function readSupabaseConfig(env) {
  const url = (env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = (env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
  if (!url && !key) return null;
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error('Set the Supabase project URL and its publishable (sb_publishable_) key together.');
  }
  return { url, key };
}