"use client";

import { useState } from "react";
import Link from "next/link";
import { Grid3X3, Settings, UserRound, X } from "lucide-react";
import { useSettings } from "@/components/SettingsContext";
import { useAuth } from "@/components/AuthContext";
import AuthPanel from "@/components/dashboard/AuthPanel";

export default function Header() {
  const [showSettings, setShowSettings] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const { user } = useAuth();

  const {
    darkMode,
    highlighting,
    toggleDarkMode,
    toggleHighlighting,
  } = useSettings();

  return (
    <header className="header">
      <div className="logo">
        <Grid3X3 size={28} />
        <span>sudoku.</span>
      </div>

      <nav className="navigation">
        <Link href="/">Home</Link>
        <a href="#daily">Daily Challenge</a>
        <a href="#modes">Game Modes</a>
      </nav>

      <div className="header-actions">
        <button
          aria-label="Settings"
          onClick={() => {
            setShowSettings((previous) => !previous);
            setShowAuth(false);
          }}
        >
          {showSettings ? <X size={20} /> : <Settings size={20} />}
        </button>

        <button
          aria-label="Profile"
          className={user ? "profile-signed-in" : ""}
          onClick={() => {
            setShowAuth((previous) => !previous);
            setShowSettings(false);
          }}
        >
          {showAuth ? <X size={20} /> : <UserRound size={20} />}
        </button>
      </div>

      {showAuth && <AuthPanel onClose={() => setShowAuth(false)} />}

      {showSettings && (
        <div className="settings-panel">
          <div className="settings-panel-header">
            <h3>Settings</h3>
            <button
              className="settings-close"
              aria-label="Close settings"
              onClick={() => setShowSettings(false)}
            >
              <X size={18} />
            </button>
          </div>

          <div className="setting-option">
            <div>
              <h4>Dark Mode</h4>
              <p>Switch to a darker appearance</p>
            </div>

            <label className="setting-switch">
              <input
                type="checkbox"
                checked={darkMode}
                onChange={toggleDarkMode}
              />
              <span className="setting-slider" />
            </label>
          </div>

          <div className="setting-option">
            <div>
              <h4>Cell Highlighting</h4>
              <p>Highlight related cells and numbers</p>
            </div>

            <label className="setting-switch">
              <input
                type="checkbox"
                checked={highlighting}
                onChange={toggleHighlighting}
              />
              <span className="setting-slider" />
            </label>
          </div>
        </div>
      )}
    </header>
  );
}