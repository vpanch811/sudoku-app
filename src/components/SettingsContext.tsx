"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type SettingsContextType = {
  darkMode: boolean;
  highlighting: boolean;
  toggleDarkMode: () => void;
  toggleHighlighting: () => void;
};

const SettingsContext = createContext<SettingsContextType | undefined>(
  undefined
);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [darkMode, setDarkMode] = useState(false);
  const [highlighting, setHighlighting] = useState(true);
  const [loaded, setLoaded] = useState(false);

  // Load saved settings
  useEffect(() => {
    const savedDarkMode = localStorage.getItem("sudoku-dark-mode");
    const savedHighlighting = localStorage.getItem("sudoku-highlighting");

    if (savedDarkMode !== null) {
      setDarkMode(savedDarkMode === "true");
    }

    if (savedHighlighting !== null) {
      setHighlighting(savedHighlighting === "true");
    }

    setLoaded(true);
  }, []);

  // Apply and save settings
  useEffect(() => {
    if (!loaded) return;

    document.documentElement.dataset.theme = darkMode ? "dark" : "light";

    localStorage.setItem("sudoku-dark-mode", String(darkMode));
    localStorage.setItem("sudoku-highlighting", String(highlighting));
  }, [darkMode, highlighting, loaded]);

  const toggleDarkMode = () => setDarkMode((previous) => !previous);

  const toggleHighlighting = () =>
    setHighlighting((previous) => !previous);

  return (
    <SettingsContext.Provider
      value={{
        darkMode,
        highlighting,
        toggleDarkMode,
        toggleHighlighting,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }

  return context;
}