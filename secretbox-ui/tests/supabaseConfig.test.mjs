import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readSupabaseConfig } from '../src/utils/supabaseConfig.js';

test('unconfigured deployments keep the existing login', () => {
  assert.equal(readSupabaseConfig({}), null);
});
test('only a project URL and a publishable key enable email login', () => {
  const env = { VITE_SUPABASE_URL: 'https://example-project.supabase.co/', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test-only' };
  assert.deepEqual(readSupabaseConfig(env), { url: 'https://example-project.supabase.co', key: 'sb_publishable_test-only' });
  for (const patch of [
    { VITE_SUPABASE_URL: 'https://example.net' },
    { VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_test-only' },
    { VITE_SUPABASE_PUBLISHABLE_KEY: '' },
  ]) assert.throws(() => readSupabaseConfig({ ...env, ...patch }), /publishable/);
});