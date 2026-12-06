import type { Difficulty, SudokuGrid } from "@/components/game/sudokuGenerator";

/* =========================================================
   Local storage layer
   ---------------------------------------------------------
   - ONE saved game PER MODE (so opening Zen by mistake no
     longer overwrites the Classic game you were playing)
   - stats + completed daily dates
   Everything here is synchronous and local. cloudSync.ts
   mirrors it to Supabase when a player is signed in.
   ========================================================= */

export type GameMode = "Classic" | "Zen" | "Time Attack" | "Daily Challenge";

export const GAME_MODES: GameMode[] = [
  "Classic",
  "Zen",
  "Time Attack",
  "Daily Challenge",
];

export type GameStats = {
  gamesPlayed: number;
  puzzlesCompleted: number;
  dailyPuzzlesCompleted: number;
  bestTime: number | null;
  totalTime: number;
  totalMistakes: number;
  /** consecutive DAYS with at least one completed puzzle */
  currentStreak: number;
  /** local date (YYYY-MM-DD) of the last completed puzzle */
  lastCompletedDate: string | null;
};

export type SavedGame = {
  board: SudokuGrid;
  initialPuzzle: SudokuGrid;
  solution: SudokuGrid;
  notes: Record<string, number[]>;
  seconds: number;
  timeLeft: number;
  mistakes: number;
  difficulty: Difficulty;
  gameOver: boolean;
  wrongCells: string[];
  isWon: boolean;
  hintsUsed: number;
  notesMode: boolean;
  gameMode: GameMode;
  dailyDate: string | null;
  /** last time the player actually changed the board (ms) */
  lastMoveAt: number;
  /** last time this record was written (ms) */
  updatedAt: number;
};

export type GamesByMode = Partial<Record<GameMode, SavedGame>>;

export const emptyStats: GameStats = {
  gamesPlayed: 0,
  puzzlesCompleted: 0,
  dailyPuzzlesCompleted: 0,
  bestTime: null,
  totalTime: 0,
  totalMistakes: 0,
  currentStreak: 0,
  lastCompletedDate: null,
};

const KEYS = {
  games: "sudokuGames",
  lastMode: "sudokuLastMode",
  stats: "sudokuStats",
  dailyDone: "sudokuDailyCompleted",
  requestedMode: "sudokuRequestedMode",
  legacyGame: "sudokuCurrentGame", // old single-slot save
  legacyWeekly: "sudokuWeeklyActivity", // removed feature
} as const;

/** Fired on every local write (cloudSync listens to this). */
export const STORAGE_EVENT = "sudoku:storage";
/** Fired after cloud data has been merged into local storage. */
export const SYNCED_EVENT = "sudoku:synced";

type WriteOptions = { notify?: boolean };

function emit(options?: WriteOptions) {
  if (typeof window === "undefined") return;
  if (options?.notify === false) return;
  window.dispatchEvent(new Event(STORAGE_EVENT));
}

/* ---------- dates ---------- */

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Player's LOCAL calendar date, e.g. "2026-12-06". */
export function getLocalDate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
}

export function getYesterday(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDate(d);
}

/* ---------- validation ---------- */

export function isValidGrid(grid: unknown): grid is SudokuGrid {
  return (
    Array.isArray(grid) &&
    grid.length === 9 &&
    grid.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 9 &&
        row.every(
          (cell) => Number.isInteger(cell) && cell >= 0 && cell <= 9
        )
    )
  );
}

export function isValidGame(value: unknown): value is SavedGame {
  const g = value as SavedGame | null;
  return (
    !!g &&
    typeof g === "object" &&
    isValidGrid(g.board) &&
    isValidGrid(g.initialPuzzle) &&
    isValidGrid(g.solution) &&
    g.notes !== null &&
    typeof g.notes === "object" &&
    GAME_MODES.includes(g.gameMode)
  );
}

function readJSON<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/* ---------- saved games ---------- */

export function loadGames(): GamesByMode {
  if (typeof window === "undefined") return {};

  const games: GamesByMode = {};
  const stored = readJSON<Record<string, unknown>>(KEYS.games);

  if (stored && typeof stored === "object") {
    for (const mode of GAME_MODES) {
      const candidate = stored[mode];
      if (isValidGame(candidate) && candidate.gameMode === mode) {
        games[mode] = candidate;
      }
    }
  }

  // One-time migration of the old single "sudokuCurrentGame" slot
  const legacy = readJSON<SavedGame>(KEYS.legacyGame);
  if (legacy) {
    if (isValidGame(legacy) && !games[legacy.gameMode]) {
      games[legacy.gameMode] = {
        ...legacy,
        lastMoveAt: legacy.lastMoveAt ?? 0,
        updatedAt: legacy.updatedAt ?? 0,
      };
      localStorage.setItem(KEYS.games, JSON.stringify(games));
      localStorage.setItem(KEYS.lastMode, legacy.gameMode);
    }
    localStorage.removeItem(KEYS.legacyGame);
  }

  localStorage.removeItem(KEYS.legacyWeekly);

  return games;
}

export function saveGames(games: GamesByMode, options?: WriteOptions) {
  localStorage.setItem(KEYS.games, JSON.stringify(games));
  emit(options);
}

export function saveGame(game: SavedGame, options?: WriteOptions) {
  const games = loadGames();
  games[game.gameMode] = game;
  localStorage.setItem(KEYS.games, JSON.stringify(games));
  localStorage.setItem(KEYS.lastMode, game.gameMode);
  emit(options);
}

export function getLastMode(): GameMode | null {
  const mode = localStorage.getItem(KEYS.lastMode) as GameMode | null;
  return mode && GAME_MODES.includes(mode) ? mode : null;
}

/* ---------- game helpers ---------- */

/** The player has actually put something on the board. */
export function hasProgress(game: SavedGame): boolean {
  return game.board.some((row, r) =>
    row.some((cell, c) => cell !== game.initialPuzzle[r][c])
  );
}

/** A daily puzzle from a previous day is no longer playable. */
export function isStaleDaily(game: SavedGame): boolean {
  return (
    game.gameMode === "Daily Challenge" &&
    game.dailyDate !== getLocalDate()
  );
}

export function isPlayable(game: SavedGame | undefined | null): boolean {
  return !!game && !game.isWon && !game.gameOver && !isStaleDaily(game);
}

export function lastActivity(game: SavedGame): number {
  return game.lastMoveAt || game.updatedAt || 0;
}

/**
 * The game "Continue Playing" should offer: the unfinished game the
 * player most recently MOVED in. A mode that was merely opened (no
 * numbers entered) never replaces a game that has real progress.
 */
export function getContinueGame(): SavedGame | null {
  const games = Object.values(loadGames()).filter(
    (g): g is SavedGame => !!g && isPlayable(g) && hasProgress(g)
  );

  if (games.length === 0) return null;

  return games.sort((a, b) => lastActivity(b) - lastActivity(a))[0];
}

/* ---------- requested mode (dashboard -> game page) ---------- */

export function requestMode(mode: GameMode) {
  localStorage.setItem(KEYS.requestedMode, mode);
}

export function takeRequestedMode(): GameMode | null {
  const mode = localStorage.getItem(KEYS.requestedMode) as GameMode | null;
  localStorage.removeItem(KEYS.requestedMode);
  return mode && GAME_MODES.includes(mode) ? mode : null;
}

/* ---------- stats ---------- */

export function loadStats(): GameStats {
  if (typeof window === "undefined") return { ...emptyStats };
  const parsed = readJSON<Partial<GameStats>>(KEYS.stats);
  return { ...emptyStats, ...(parsed ?? {}) };
}

export function saveStats(stats: GameStats, options?: WriteOptions) {
  localStorage.setItem(KEYS.stats, JSON.stringify(stats));
  emit(options);
}

/** Streak to DISPLAY: a streak that wasn't continued yesterday/today is 0. */
export function effectiveStreak(stats: GameStats): number {
  if (!stats.lastCompletedDate) return 0;
  if (
    stats.lastCompletedDate === getLocalDate() ||
    stats.lastCompletedDate === getYesterday()
  ) {
    return stats.currentStreak;
  }
  return 0;
}

/** Streak values after completing a puzzle today. */
export function nextStreak(stats: GameStats) {
  const today = getLocalDate();

  if (stats.lastCompletedDate === today) {
    return {
      currentStreak: Math.max(1, stats.currentStreak),
      lastCompletedDate: today,
    };
  }

  return {
    currentStreak:
      stats.lastCompletedDate === getYesterday()
        ? stats.currentStreak + 1
        : 1,
    lastCompletedDate: today,
  };
}

/* ---------- completed daily puzzles ---------- */

export function loadDailyDone(): string[] {
  const parsed = readJSON<unknown>(KEYS.dailyDone);
  return Array.isArray(parsed)
    ? parsed.filter((d): d is string => typeof d === "string")
    : [];
}

export function saveDailyDone(dates: string[], options?: WriteOptions) {
  localStorage.setItem(
    KEYS.dailyDone,
    JSON.stringify(Array.from(new Set(dates)).sort())
  );
  emit(options);
}

export function addDailyDone(date: string) {
  const dates = loadDailyDone();
  if (!dates.includes(date)) saveDailyDone([...dates, date]);
}

/* ---------- sign-out ---------- */

/** Remove this device's progress (used when a player signs out). */
export function clearLocalProgress() {
  localStorage.removeItem(KEYS.games);
  localStorage.removeItem(KEYS.lastMode);
  localStorage.removeItem(KEYS.stats);
  localStorage.removeItem(KEYS.dailyDone);
  localStorage.removeItem(KEYS.requestedMode);
  localStorage.removeItem(KEYS.legacyGame);
  window.dispatchEvent(new Event(SYNCED_EVENT));
}
