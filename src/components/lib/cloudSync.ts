import type { SupabaseClient } from "@supabase/supabase-js";
import {
  GAME_MODES,
  SYNCED_EVENT,
  emptyStats,
  isValidGame,
  lastActivity,
  loadDailyDone,
  loadGames,
  loadStats,
  saveDailyDone,
  saveGames,
  saveStats,
  type GameMode,
  type GameStats,
  type GamesByMode,
  type SavedGame,
} from "./gameStorage";
import { mergeDates, mergeGames, mergeStats } from "./merge";

/* ---------- row <-> app mapping ---------- */

type StatsRow = {
  user_id: string;
  games_played: number;
  puzzles_completed: number;
  daily_puzzles_completed: number;
  best_time_seconds: number | null;
  total_time_seconds: number;
  total_mistakes: number;
  current_streak: number;
  last_completed_date: string | null;
};

export function statsToRow(userId: string, s: GameStats): StatsRow & { updated_at: string } {
  return {
    user_id: userId,
    games_played: s.gamesPlayed,
    puzzles_completed: s.puzzlesCompleted,
    daily_puzzles_completed: s.dailyPuzzlesCompleted,
    best_time_seconds: s.bestTime,
    total_time_seconds: s.totalTime,
    total_mistakes: s.totalMistakes,
    current_streak: s.currentStreak,
    last_completed_date: s.lastCompletedDate,
    updated_at: new Date().toISOString(),
  };
}

export function rowToStats(r: StatsRow): GameStats {
  return {
    ...emptyStats,
    gamesPlayed: r.games_played ?? 0,
    puzzlesCompleted: r.puzzles_completed ?? 0,
    dailyPuzzlesCompleted: r.daily_puzzles_completed ?? 0,
    bestTime: r.best_time_seconds ?? null,
    totalTime: Number(r.total_time_seconds ?? 0),
    totalMistakes: r.total_mistakes ?? 0,
    currentStreak: r.current_streak ?? 0,
    lastCompletedDate: r.last_completed_date ?? null,
  };
}

/* ---------- pull: cloud -> merge -> local ---------- */

export async function pullAndMerge(client: SupabaseClient, userId: string) {
  const [statsRes, gamesRes, dailiesRes] = await Promise.all([
    client.from("user_stats").select("*").eq("user_id", userId).maybeSingle(),
    client.from("saved_games").select("mode, state, last_move_at").eq("user_id", userId),
    client.from("completed_dailies").select("day").eq("user_id", userId),
  ]);

  const firstError = statsRes.error ?? gamesRes.error ?? dailiesRes.error;
  if (firstError) throw firstError;

  // stats
  const cloudStats = statsRes.data ? rowToStats(statsRes.data as StatsRow) : emptyStats;
  saveStats(mergeStats(loadStats(), cloudStats), { notify: false });

  // games (newest activity per mode wins)
  const cloudGames: GamesByMode = {};
  for (const row of gamesRes.data ?? []) {
    const mode = row.mode as GameMode;
    if (GAME_MODES.includes(mode) && isValidGame(row.state)) {
      cloudGames[mode] = {
        ...(row.state as SavedGame),
        lastMoveAt: Number(row.last_move_at ?? 0),
      };
    }
  }
  saveGames(mergeGames(loadGames(), cloudGames), { notify: false });

  // completed dailies
  const cloudDays = (dailiesRes.data ?? []).map((r) => r.day as string);
  saveDailyDone(mergeDates(loadDailyDone(), cloudDays), { notify: false });

  window.dispatchEvent(new Event(SYNCED_EVENT));
}

/* ---------- push: local -> cloud ---------- */

export async function pushAll(client: SupabaseClient, userId: string) {
  const games = loadGames();

  const gameRows = GAME_MODES.flatMap((mode) => {
    const g = games[mode];
    return g
      ? [
          {
            user_id: userId,
            mode,
            state: g,
            last_move_at: lastActivity(g),
            updated_at: new Date().toISOString(),
          },
        ]
      : [];
  });

  const dailyRows = loadDailyDone().map((day) => ({ user_id: userId, day }));

  const results = await Promise.all([
    client.from("user_stats").upsert(statsToRow(userId, loadStats()), { onConflict: "user_id" }),
    gameRows.length
      ? client.from("saved_games").upsert(gameRows, { onConflict: "user_id,mode" })
      : Promise.resolve({ error: null }),
    dailyRows.length
      ? client
          .from("completed_dailies")
          .upsert(dailyRows, { onConflict: "user_id,day", ignoreDuplicates: true })
      : Promise.resolve({ error: null }),
  ]);

  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
}
