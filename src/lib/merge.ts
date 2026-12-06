import {
  type GameStats,
  type GamesByMode,
  GAME_MODES,
  emptyStats,
  lastActivity,
} from "./gameStorage";

/* Pure merge helpers (no Supabase, no localStorage) so they are easy to test.
   Used the first time a player signs in on a device that already has
   guest progress, and whenever cloud + local copies differ. */

export function mergeStats(a: GameStats, b: GameStats): GameStats {
  const bestTimes = [a.bestTime, b.bestTime].filter(
    (t): t is number => typeof t === "number"
  );

  // streak comes from whichever side completed a puzzle more recently
  const aDate = a.lastCompletedDate ?? "";
  const bDate = b.lastCompletedDate ?? "";
  const newer = aDate === bDate ? (a.currentStreak >= b.currentStreak ? a : b) : aDate > bDate ? a : b;

  return {
    ...emptyStats,
    // counters only ever go up, so taking the max never double-counts
    gamesPlayed: Math.max(a.gamesPlayed, b.gamesPlayed),
    puzzlesCompleted: Math.max(a.puzzlesCompleted, b.puzzlesCompleted),
    dailyPuzzlesCompleted: Math.max(
      a.dailyPuzzlesCompleted,
      b.dailyPuzzlesCompleted
    ),
    totalTime: Math.max(a.totalTime, b.totalTime),
    totalMistakes: Math.max(a.totalMistakes, b.totalMistakes),
    bestTime: bestTimes.length ? Math.min(...bestTimes) : null,
    currentStreak: newer.currentStreak,
    lastCompletedDate: newer.lastCompletedDate,
  };
}

export function mergeGames(a: GamesByMode, b: GamesByMode): GamesByMode {
  const merged: GamesByMode = {};

  for (const mode of GAME_MODES) {
    const x = a[mode];
    const y = b[mode];
    if (x && y) merged[mode] = lastActivity(x) >= lastActivity(y) ? x : y;
    else if (x || y) merged[mode] = (x ?? y)!;
  }

  return merged;
}

export function mergeDates(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b])).sort();
}
