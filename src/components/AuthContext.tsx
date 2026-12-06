"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { pullAndMerge, pushAll } from "@/lib/cloudSync";
import { STORAGE_EVENT, clearLocalProgress } from "@/lib/gameStorage";

type SyncStatus = "idle" | "syncing" | "saved" | "error";

type AuthResult = { error: string | null; needsConfirmation?: boolean };

type AuthContextType = {
  configured: boolean;
  user: User | null;
  displayName: string | null;
  loading: boolean;
  syncStatus: SyncStatus;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, name: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const PUSH_INTERVAL_MS = 8000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");

  const userRef = useRef<User | null>(null);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readyToPush = useRef(false);

  const push = useCallback(async () => {
    const current = userRef.current;
    if (!supabase || !current || !readyToPush.current) return;

    if (pushTimer.current) {
      clearTimeout(pushTimer.current);
      pushTimer.current = null;
    }

    try {
      setSyncStatus("syncing");
      await pushAll(supabase, current.id);
      setSyncStatus("saved");
    } catch (error) {
      console.error(
        "Could not load progress from Supabase:",
        (error as { message?: string }).message ?? error
      );
      setSyncStatus("error");
    }
  }, []);

  // First sign-in on this device (or page load while signed in):
  // merge cloud + local progress, then upload the merged result.
  const initialSync = useCallback(
    async (nextUser: User) => {
      if (!supabase) return;

      readyToPush.current = false;

      try {
        setSyncStatus("syncing");
        await pullAndMerge(supabase, nextUser.id);
        readyToPush.current = true;
        await pushAll(supabase, nextUser.id);
        setSyncStatus("saved");
      } catch (error) {
        console.error(
            "Could not load progress from Supabase:",
            (error as { message?: string }).message ?? error
        );
        setSyncStatus("error");
      }
    },
    []
  );

  // Session handling
  useEffect(() => {
    if (!supabase) return;

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user ?? null;
      const alreadyHandled = sessionUser?.id === userRef.current?.id;
      userRef.current = sessionUser;
      setUser(sessionUser);
      setLoading(false);
      if (sessionUser && !alreadyHandled) void initialSync(sessionUser);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const sessionUser = session?.user ?? null;

      // token refreshes etc. don't need a re-sync
      if (event === "SIGNED_IN" && sessionUser?.id !== userRef.current?.id) {
        userRef.current = sessionUser;
        setUser(sessionUser);
        if (sessionUser) void initialSync(sessionUser);
      } else if (event === "SIGNED_OUT") {
        userRef.current = null;
        readyToPush.current = false;
        setUser(null);
        setSyncStatus("idle");
      } else if (event === "USER_UPDATED") {
        userRef.current = sessionUser;
        setUser(sessionUser);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [initialSync]);

  // Save to the cloud (at most once every few seconds) whenever the game changes
  useEffect(() => {
    if (!supabase) return;

    function schedulePush() {
      if (!userRef.current || !readyToPush.current || pushTimer.current) return;
      pushTimer.current = setTimeout(() => {
        pushTimer.current = null;
        void push();
      }, PUSH_INTERVAL_MS);
    }

    function flush() {
      if (document.visibilityState === "hidden") void push();
    }

    window.addEventListener(STORAGE_EVENT, schedulePush);
    document.addEventListener("visibilitychange", flush);
    window.addEventListener("pagehide", flush);

    return () => {
      window.removeEventListener(STORAGE_EVENT, schedulePush);
      document.removeEventListener("visibilitychange", flush);
      window.removeEventListener("pagehide", flush);
      if (pushTimer.current) clearTimeout(pushTimer.current);
    };
  }, [push]);

  const signIn: AuthContextType["signIn"] = async (email, password) => {
    if (!supabase) return { error: "Sign-in is not set up yet." };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  const signUp: AuthContextType["signUp"] = async (email, password, name) => {
    if (!supabase) return { error: "Sign-up is not set up yet." };

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name.trim() || null },
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) return { error: error.message };

    // with "Confirm email" enabled there is no session until the link is clicked
    return { error: null, needsConfirmation: !data.session };
  };

  const signOut = async () => {
    if (!supabase) return;

    // upload anything unsaved first, then wipe this device's copy so the
    // next person on this browser doesn't see this player's progress
    await push();
    await supabase.auth.signOut();
    clearLocalProgress();
  };

  const displayName =
    (user?.user_metadata?.display_name as string | undefined) ||
    user?.email?.split("@")[0] ||
    null;

  return (
    <AuthContext.Provider
      value={{
        configured: isSupabaseConfigured,
        user,
        displayName,
        loading,
        syncStatus,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
