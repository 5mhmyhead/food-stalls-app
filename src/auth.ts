import { supabase, supabaseAnonKey, supabaseUrl } from "@/lib/supabase";
import { showNotice } from "@/manageStore";
import {
  resetSettings,
  syncUserFromProfile,
  useSettings,
} from "@/settingsStore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { AppState } from "react-native";

type AuthState = {
  loggedIn: boolean;
  initialized: boolean;
  userId: string | null;
};

let state: AuthState = {
  loggedIn: false,
  initialized: false,
  userId: null,
};

let inPasswordRecovery = false;
let signingUp = false;
let revokedFromAllDevicesSignOut = false;

const SIGNED_OFF_ALL_TEXT = "Signed off on all\ndevices!!";

export function consumeRevokedAllDevicesSignOut(): boolean {
  const value = revokedFromAllDevicesSignOut;
  revokedFromAllDevicesSignOut = false;
  return value;
}

const USERNAME_CACHE_KEY = "kawaiicount:username_email_map:v1";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const setState = (next: Partial<AuthState>) => {
  state = { ...state, ...next };
  emit();
};

export function setPasswordRecoveryMode(active: boolean) {
  inPasswordRecovery = active;
}

function getApiBaseUrl(): string {
  const apiUrl =
    process.env.EXPO_PUBLIC_API_URL || "https://kawaii-mail-server.vercel.app";
  return apiUrl.replace(/\/$/, "");
}

function sanitizeInput(raw: string): string {
  return raw.replace(/[\s\u200B-\u200D\uFEFF]/g, "").trim();
}

function normalizeAccountType(raw?: string | null): "ADMIN" | "WORKER" {
  return raw?.trim().toUpperCase() === "ADMIN" ? "ADMIN" : "WORKER";
}

async function readUsernameCache(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(USERNAME_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function saveUsernameToCache(username: string, email: string) {
  const cleanUser = sanitizeInput(username).toLowerCase();
  const cleanEmail = sanitizeInput(email).toLowerCase();
  if (!cleanUser || !cleanEmail || !cleanEmail.includes("@")) return;

  try {
    const map = await readUsernameCache();
    map[cleanUser] = cleanEmail;
    await AsyncStorage.setItem(USERNAME_CACHE_KEY, JSON.stringify(map));
  } catch {}
}

async function lookupEmailByUsername(
  username: string,
): Promise<{ email: string | null; username: string }> {
  const cleanUser = sanitizeInput(username);
  const normalizedKey = cleanUser.toLowerCase();
  const urlClean = supabaseUrl.trim();
  const keyClean = supabaseAnonKey.trim();

  const localMap = await readUsernameCache();
  if (localMap[normalizedKey]) {
    return {
      email: localMap[normalizedKey],
      username: cleanUser,
    };
  }

  try {
    const { data: exactRow } = await supabase
      .from("profiles")
      .select("email, username")
      .eq("username", cleanUser)
      .limit(1)
      .maybeSingle();

    if (exactRow?.email) {
      const resolvedEmail = sanitizeInput(exactRow.email).toLowerCase();
      const resolvedUsername = exactRow.username?.trim() || cleanUser;
      await saveUsernameToCache(resolvedUsername, resolvedEmail);
      return {
        email: resolvedEmail,
        username: resolvedUsername,
      };
    }
  } catch {}

  if (urlClean && keyClean) {
    try {
      const endpoint = `${urlClean}/rest/v1/profiles?select=email,username&username=ilike.${encodeURIComponent(cleanUser)}&limit=1`;
      const res = await fetch(endpoint, {
        method: "GET",
        headers: {
          apikey: keyClean,
          Authorization: `Bearer ${keyClean}`,
          Accept: "application/json",
        },
      });

      if (res.ok) {
        const rows = (await res.json()) as Array<{
          email?: string;
          username?: string;
        }>;
        if (rows?.[0]?.email) {
          const resolvedEmail = sanitizeInput(rows[0].email).toLowerCase();
          const resolvedUsername = rows[0].username?.trim() || cleanUser;
          await saveUsernameToCache(resolvedUsername, resolvedEmail);
          return {
            email: resolvedEmail,
            username: resolvedUsername,
          };
        }
      }
    } catch {}
  }

  try {
    const { data: rpcEmail } = await supabase.rpc("get_email_by_username", {
      p_username: cleanUser,
    });

    if (typeof rpcEmail === "string" && rpcEmail.includes("@")) {
      const resolvedEmail = sanitizeInput(rpcEmail).toLowerCase();
      await saveUsernameToCache(cleanUser, resolvedEmail);
      return {
        email: resolvedEmail,
        username: cleanUser,
      };
    }
  } catch {}

  return {
    email: null,
    username: cleanUser,
  };
}

async function hydrateProfile(
  userId: string,
  fallbackEmail?: string | null,
  metadataUsername?: string | null,
): Promise<string> {
  const { data } = await supabase
    .from("profiles")
    .select("id, username, account_type, email")
    .eq("id", userId)
    .maybeSingle();

  let metaName = metadataUsername?.trim() || "";
  if (!metaName && !data?.username) {
    const { data: userData } = await supabase.auth.getUser();
    metaName =
      (userData.user?.user_metadata?.username as string | undefined)?.trim() ||
      "";
  }

  const resolvedName =
    data?.username?.trim() ||
    metaName ||
    (fallbackEmail ? fallbackEmail.split("@")[0] : "User");

  const resolvedEmail = (data?.email || fallbackEmail || "").trim();
  const resolvedRole = normalizeAccountType(data?.account_type);

  if (!data) {
    await supabase.from("profiles").upsert({
      id: userId,
      username: resolvedName,
      email: resolvedEmail,
      account_type: resolvedRole,
    });
  }

  if (resolvedName && resolvedEmail) {
    await saveUsernameToCache(resolvedName, resolvedEmail);
  }

  syncUserFromProfile({
    username: resolvedName,
    email: resolvedEmail,
    accountType: resolvedRole,
  });

  return resolvedName;
}

export async function refreshCurrentProfile() {
  const {
    data: { session: currentSession },
  } = await supabase.auth.getSession();
  if (!currentSession?.user) return;
  await hydrateProfile(
    currentSession.user.id,
    currentSession.user.email,
    currentSession.user.user_metadata?.username,
  );
}

let revocationChannel: ReturnType<typeof supabase.channel> | null = null;
let watchedUserId: string | null = null;
let watchPromise: Promise<void> | null = null;

async function stopWatchingRevocations() {
  const existing = revocationChannel;
  revocationChannel = null;
  watchedUserId = null;
  if (existing) {
    try {
      await supabase.removeChannel(existing);
    } catch {}
  }
}

async function handleRevokedSessionSignOut() {
  revokedFromAllDevicesSignOut = true;
  await stopWatchingRevocations();
  await supabase.auth.signOut({ scope: "local" });
  resetSettings();
  setState({ loggedIn: false, initialized: true, userId: null });
  showNotice(SIGNED_OFF_ALL_TEXT, "auth");
}

function isRevokedSessionError(
  err: { code?: string; message?: string; status?: number } | null,
): boolean {
  if (!err) return false;
  if (
    err.code === "refresh_token_not_found" ||
    err.code === "session_not_found" ||
    err.code === "invalid_grant"
  ) {
    return true;
  }
  const msg = (err.message || "").toLowerCase();
  return (
    msg.includes("refresh token not found") ||
    msg.includes("session not found") ||
    msg.includes("invalid refresh token") ||
    msg.includes("session_not_found") ||
    msg.includes("refresh_token_not_found")
  );
}

async function watchRevocations(userId: string) {
  if (revocationChannel && watchedUserId === userId) return;
  if (watchPromise) {
    await watchPromise;
    if (revocationChannel && watchedUserId === userId) return;
  }

  watchPromise = (async () => {
    await stopWatchingRevocations();

    const channel = supabase.channel(`revocations:${userId}:${Date.now()}`).on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "session_revocations",
        filter: `user_id=eq.${userId}`,
      },
      async (payload) => {
        const { data } = await supabase.auth.getClaims();
        const mine = data?.claims?.session_id;
        console.log(
          "[auth] revocation received. keep:",
          payload.new.keep_session_id,
          "mine:",
          mine,
        );

        if (payload.new.keep_session_id !== mine) {
          await handleRevokedSessionSignOut();
        }
      },
    );

    revocationChannel = channel;
    watchedUserId = userId;

    channel.subscribe((status) =>
      console.log("[auth] revocation channel:", status),
    );
  })();

  try {
    await watchPromise;
  } finally {
    watchPromise = null;
  }
}

export async function initAuth() {
  const {
    data: { session: currentSession },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    await supabase.auth.signOut({ scope: "local" });
  }

  if (currentSession?.user && !inPasswordRecovery && !signingUp) {
    await watchRevocations(currentSession.user.id);
    await hydrateProfile(
      currentSession.user.id,
      currentSession.user.email,
      currentSession.user.user_metadata?.username,
    );
    setState({
      loggedIn: true,
      initialized: true,
      userId: currentSession.user.id,
    });
  } else {
    setState({
      loggedIn: false,
      initialized: true,
      userId: null,
    });
  }

  // when the app returns to the foreground, ask the server if the session still exists
  AppState.addEventListener("change", async (next) => {
    console.log("[auth] app state:", next, "loggedIn:", state.loggedIn);
    if (next !== "active" || !state.loggedIn) return;

    await watchRevocations(
      state.userId || (await supabase.auth.getUser()).data.user?.id || "",
    );
    const { data, error } = await supabase.auth.refreshSession();
    console.log(
      "[auth] foreground check:",
      error?.status,
      error?.code,
      error?.message,
    );

    // only a rejected session counts, so being offline doesn't log anyone out
    if (isRevokedSessionError(error) || (!error && !data?.session)) {
      await handleRevokedSessionSignOut();
    }
  });

  supabase.auth.onAuthStateChange(async (event, nextSession) => {
    console.log("[auth] event:", event, "session:", !!nextSession);
    if (event === "PASSWORD_RECOVERY" || inPasswordRecovery) {
      inPasswordRecovery = true;
      setState({
        loggedIn: false,
        initialized: true,
        userId: null,
      });
      return;
    }

    if (signingUp) {
      return;
    }

    if (nextSession?.user) {
      revokedFromAllDevicesSignOut = false;
      await watchRevocations(nextSession.user.id);
      await hydrateProfile(
        nextSession.user.id,
        nextSession.user.email,
        nextSession.user.user_metadata?.username,
      );
      setState({
        loggedIn: true,
        initialized: true,
        userId: nextSession.user.id,
      });
    } else {
      await stopWatchingRevocations();
      resetSettings();
      setState({
        loggedIn: false,
        initialized: true,
        userId: null,
      });
    }
  });
}

export const session = {
  async signInWithCredentials(
    identifier: string,
    password: string,
  ): Promise<string | null> {
    inPasswordRecovery = false;
    revokedFromAllDevicesSignOut = false;
    const cleanId = sanitizeInput(identifier);
    if (!cleanId) return "Please enter your username or email.";
    if (!password) return "Please enter your password.";

    let loginEmail = cleanId;
    let knownUsername = "";

    if (cleanId.includes("@")) {
      const normalizedEmail = cleanId.toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
        return "Please enter a valid email address.";
      }
      loginEmail = normalizedEmail;
    } else {
      const resolved = await lookupEmailByUsername(cleanId);
      if (!resolved.email) {
        return "Account not found. Check your username or sign in with your email.";
      }
      loginEmail = resolved.email;
      knownUsername = resolved.username;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    });

    if (error || !data.user) {
      return error?.message || "Invalid login credentials.";
    }

    const displayName =
      (await hydrateProfile(
        data.user.id,
        data.user.email,
        data.user.user_metadata?.username || knownUsername,
      )) ||
      knownUsername ||
      "User";

    if (displayName && data.user.email) {
      await saveUsernameToCache(displayName, data.user.email);
    }

    setState({
      loggedIn: true,
      initialized: true,
      userId: data.user.id,
    });

    showNotice(`Welcome Back!\n${displayName}`);

    return null;
  },

  async signUpAccount(params: {
    username: string;
    email: string;
    password: string;
    confirm: string;
  }): Promise<string | null> {
    const cleanUser = sanitizeInput(params.username);
    const cleanEmail = sanitizeInput(params.email).toLowerCase();

    if (!cleanUser) return "Please enter a username.";
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return "Please enter a valid email address.";
    }
    if (params.password.length < 8) {
      return "Password must be at least 8 characters.";
    }
    if (params.password !== params.confirm) {
      return "Passwords do not match.";
    }

    const existing = await lookupEmailByUsername(cleanUser);
    if (existing.email) {
      return "That username is already taken.";
    }

    signingUp = true;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: params.password,
        options: {
          data: {
            username: cleanUser,
          },
        },
      });

      if (error) {
        return error.message;
      }

      await saveUsernameToCache(cleanUser, cleanEmail);

      if (data.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          username: cleanUser,
          email: cleanEmail,
          account_type: "WORKER",
        });
      }

      if (data.user && data.session) {
        await supabase.auth.signOut({ scope: "local" });
        resetSettings();
      }

      setState({
        loggedIn: false,
        initialized: true,
        userId: null,
      });

      return null;
    } finally {
      signingUp = false;
    }
  },

  async recoverAccount(params: {
    email: string;
    password: string;
    confirm: string;
  }): Promise<string | null> {
    const cleanEmail = sanitizeInput(params.email).toLowerCase();

    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return "Please enter a valid email address.";
    }
    if (!params.password || params.password.length < 8) {
      return "Password must be at least 8 characters.";
    }
    if (params.password !== params.confirm) {
      return "Passwords do not match.";
    }

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/pos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_password_with_code",
          payload: { email: cleanEmail, password: params.password },
        }),
      });

      const rawText = await res.text();
      let body: any = null;
      try {
        body = rawText ? JSON.parse(rawText) : null;
      } catch {
        return `Server error (${res.status}): ${rawText.slice(0, 80)}`;
      }

      if (!res.ok) {
        return body?.error || "Failed to reset password.";
      }

      inPasswordRecovery = false;
      await supabase.auth.signOut({ scope: "local" });
      resetSettings();
      setState({
        loggedIn: false,
        initialized: true,
        userId: null,
      });

      return null;
    } catch (err: any) {
      return err?.message || "Failed to reset password.";
    }
  },

  async signOut() {
    inPasswordRecovery = false;
    revokedFromAllDevicesSignOut = false;
    await supabase.auth.signOut({ scope: "local" });
    resetSettings();
    setState({
      loggedIn: false,
      initialized: true,
      userId: null,
    });
  },
};

export function useLoggedIn() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state.loggedIn,
    () => false,
  );
}

export function useAuthInitialized() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state.initialized,
    () => false,
  );
}

export function getCurrentUserId() {
  return state.userId;
}

export function useCurrentUsername() {
  return useSettings().username;
}

export function useIsAdmin() {
  return useSettings().role === "admin";
}
