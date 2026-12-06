"use client";

import { useEffect, useState } from "react";
import { Flame, Gamepad2, Grid3X3 } from "lucide-react";
import {
  SYNCED_EVENT,
  effectiveStreak,
  emptyStats,
  loadStats,
  type GameStats,
} from "@/lib/gameStorage";

export default function StatsCard() {
  const [stats, setStats] = useState<GameStats>(emptyStats);

  useEffect(() => {
    function loadStatsFromStorage() {
      setStats(loadStats());
    }

    loadStatsFromStorage();

    window.addEventListener("focus", loadStatsFromStorage);
    window.addEventListener("pageshow", loadStatsFromStorage);
    window.addEventListener(SYNCED_EVENT, loadStatsFromStorage);

    return () => {
      window.removeEventListener("focus", loadStatsFromStorage);
      window.removeEventListener("pageshow", loadStatsFromStorage);
      window.removeEventListener(SYNCED_EVENT, loadStatsFromStorage);
    };
  }, []);

  const streak = effectiveStreak(stats);

  const statsCards = [
    {
      label: "Games Played",
      value: stats.gamesPlayed,
      icon: Gamepad2,
      detail: "Every game counts!",
    },
    {
      label: "Boards Completed",
      value: stats.puzzlesCompleted,
      icon: Grid3X3,
      detail: "Keep solving!",
    },
    {
      label: "Current Streak",
      value: `${streak} ${streak === 1 ? "Day" : "Days"}`,
      icon: Flame,
      detail: "Keep it going!",
    },
  ];

  return (
    <section className="stats-section">
      <div className="section-heading">
        <h2>Your Progress</h2>
        <span>A little progress every day.</span>
      </div>

      <div className="modes-grid">
        {statsCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="mode-card" key={stat.label}>
              <div className="stat-icon">
                <Icon size={21} />
              </div>

              <p>{stat.label}</p>
              <h3>{stat.value}</h3>
              <span>{stat.detail}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}