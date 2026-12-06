"use client";

import { useState, type FormEvent } from "react";
import { X, Check, CloudOff, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

export default function AuthPanel({ onClose }: { onClose: () => void }) {
  const {
    configured,
    user,
    displayName,
    loading,
    syncStatus,
    signIn,
    signUp,
    signOut,
  } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    if (mode === "signin") {
      const result = await signIn(email.trim(), password);
      if (result.error) setError(result.error);
      else onClose();
    } else {
      const result = await signUp(email.trim(), password, name);
      if (result.error) setError(result.error);
      else if (result.needsConfirmation) {
        setNotice("Almost there! Check your email and tap the confirmation link, then sign in.");
        setMode("signin");
        setPassword("");
      } else onClose();
    }

    setBusy(false);
  }

  async function handleSignOut() {
    setBusy(true);
    await signOut();
    setBusy(false);
    onClose();
  }

  return (
    <div className="settings-panel auth-panel">
      <div className="settings-panel-header">
        <h3>{user ? "Your account" : "Profile"}</h3>
        <button
          className="settings-close"
          aria-label="Close"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>

      {!configured && (
        <p className="auth-note">
          Accounts aren&apos;t switched on yet. Your progress is saved on this
          device.
        </p>
      )}

      {configured && loading && <p className="auth-note">Loading…</p>}

      {configured && !loading && user && (
        <div className="auth-account">
          <strong>{displayName}</strong>
          <span>{user.email}</span>

          <p className="auth-sync">
            {syncStatus === "syncing" && (
              <>
                <LoaderCircle size={14} className="auth-spin" /> Saving progress…
              </>
            )}
            {syncStatus === "saved" && (
              <>
                <Check size={14} /> Progress saved to your account
              </>
            )}
            {syncStatus === "error" && (
              <>
                <CloudOff size={14} /> Couldn&apos;t sync. Your game is still
                saved on this device.
              </>
            )}
            {syncStatus === "idle" && <>Your progress syncs automatically.</>}
          </p>

          <button
            className="auth-submit auth-secondary"
            onClick={handleSignOut}
            disabled={busy}
          >
            Sign out
          </button>
        </div>
      )}

      {configured && !loading && !user && (
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={mode === "signin" ? "auth-tab-active" : ""}
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={mode === "signup" ? "auth-tab-active" : ""}
              onClick={() => {
                setMode("signup");
                setError(null);
                setNotice(null);
              }}
            >
              Create account
            </button>
          </div>

          <p className="auth-note">
            Sign in to keep your games and stats safe across devices.
          </p>

          {mode === "signup" && (
            <input
              className="auth-input"
              type="text"
              placeholder="Your name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}

          <input
            className="auth-input"
            type="email"
            placeholder="Email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            className="auth-input"
            type="password"
            placeholder="Password (min. 6 characters)"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            minLength={6}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <p className="auth-error">{error}</p>}
          {notice && <p className="auth-notice">{notice}</p>}

          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>
      )}
    </div>
  );
}