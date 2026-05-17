import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import "react-native-url-polyfill/auto";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://vvoofjcgflssjxmpamic.supabase.co";
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2b29mamNnZmxzc2p4bXBhbWljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzODU2MzAsImV4cCI6MjA5Mzk2MTYzMH0.7VvkaOKDmvgII9OsFW6WDXqzQ6LRzrnT4CcyHhubFYc";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage as any,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const RUNS_TABLE = "runs";
export const RUNS_BUCKET = "run_bk";
