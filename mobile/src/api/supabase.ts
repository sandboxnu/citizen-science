import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import Storage from 'expo-sqlite/kv-store';
import { AppState } from 'react-native';

import type { Database } from '@/lib/database.types';

const LOCAL_PORT = 54421;
const LOCAL_PUBLISHABLE_KEY = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

function localUrl(): string {
  const host = Device.isDevice ? (Constants.expoConfig?.hostUri?.split(':')[0] ?? '127.0.0.1') : '127.0.0.1';
  return `http://${host}:${LOCAL_PORT}`;
}

function config(): { url: string; key: string } {
  if (__DEV__) {
    return {
      url: process.env.EXPO_PUBLIC_SUPABASE_URL ?? localUrl(),
      key: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? LOCAL_PUBLISHABLE_KEY,
    };
  }
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error('EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set for release builds');
  }
  return { url, key };
}

const { url, key } = config();

export const supabase = createClient<Database>(url, key, {
  auth: { storage: Storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
