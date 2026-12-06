import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Platform } from "react-native";

export const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL || "")
  .replace(/^["']|["']$/g, "")
  .trim();

export const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "")
  .replace(/^["']|["']$/g, "")
  .trim();

const isWeb = Platform.OS === "web";
const isServer = isWeb && typeof window === "undefined";

const webStorage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      window.localStorage.setItem(key, value);
    } catch {}
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      window.localStorage.removeItem(key);
    } catch {}
  },
};

const memoryStorage = {
  getItem: async (): Promise<string | null> => null,
  setItem: async (): Promise<void> => {},
  removeItem: async (): Promise<void> => {},
};

const storage = isServer ? memoryStorage : isWeb ? webStorage : AsyncStorage;

let clientInstance: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient {
  if (clientInstance) return clientInstance;

  if (!supabaseUrl || !supabaseAnonKey) {
    if (isServer) {
      return createClient(
        "https://placeholder.supabase.co",
        "placeholder-anon-key",
        {
          auth: {
            storage: memoryStorage,
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false,
          },
        },
      );
    }

    throw new Error(
      "Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in environment.",
    );
  }

  clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage,
      autoRefreshToken: !isServer,
      persistSession: !isServer,
      detectSessionInUrl: false,
    },
  });

  return clientInstance;
}

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop, receiver) {
    const client = getSupabaseClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
