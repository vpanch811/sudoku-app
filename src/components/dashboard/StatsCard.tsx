"use client";

import { useEffect, useState } from "react";
import { Flame, Gamepad2, Grid3X3 } from "lucide-react";

type GameStats = {
  gamesPlayed: number;
  puzzlesCompleted: number;
  currentStreak: number;
};

const emptyStats: GameStats = {
  gamesPlayed: 0,
  puzzlesCompleted: 0,
  currentStreak: 0,
};

export default function StatsCard() {
  const [stats, setStats] = useState<GameStats>(emptyStats);

  useEffect(() => {
    function loadStats() {
      try {
        const saved = localStorage.getItem("sudokuStats");

        if (saved) {
          const parsed = JSON.parse(saved);
          setStats({
            ...emptyStats,
            ...parsed,
          });
        } else {
          setStats(emptyStats);
        }
      } catch {
        setStats(emptyStats);
      }
    }

    loadStats();
    window.addEventListener("focus", loadStats);

    return () => {
      window.removeEventListener("focus", loadStats);
    };
  }, []);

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
      value: `${stats.currentStreak} Days`,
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