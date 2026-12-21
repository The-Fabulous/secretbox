import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { readSupabaseConfig } from './src/utils/supabaseConfig.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  readSupabaseConfig(loadEnv(mode, process.cwd(), 'VITE_SUPABASE_'));
  return {
  base: '/secretbox/',
  plugins: [react()],
  server: {
    proxy: Object.fromEntries(
      ['/register', '/login', '/chat', '/coffee-shops', '/menu', '/analytics', '/api', '/health']
        .map((path) => [path, 'http://127.0.0.1:8000']),
    ),
  },
  };
})
