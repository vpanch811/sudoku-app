"use client";

import { ArrowUpRight, Trophy } from "lucide-react";
import { useRouter } from "next/navigation";
import { requestMode } from "@/lib/gameStorage";

export default function DailyChallenge() {
  const router = useRouter();

  function playToday() {
    // Previously this just opened /game, which showed whatever game was last open
    requestMode("Daily Challenge");
    router.push("/game");
  }

  return (
    <section className="daily-card" id="daily">
      <div className="daily-content">
        <span className="badge">✦ DAILY CHALLENGE</span>

        <h2>Your daily dose of brain training.</h2>

        <p>One puzzle. A fresh start. Make today count.</p>

        <div className="challenge-info">
          <span>
            <Trophy size={20} /> Medium
          </span>
        </div>

        <button type="button" className="play-button" onClick={playToday}>
          Play Today&apos;s Puzzle <ArrowUpRight size={18} />
        </button>
      </div>

      <div className="sudoku-decoration">
        <div className="mini-grid">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i}>{[5, 2, 8, 1, 9, 4, 7, 3, 6][i]}</div>
          ))}
        </div>
      </div>
    </section>
  );
}
