"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Clock3, Grid3X3 } from "lucide-react";
import {
  STORAGE_EVENT,
  SYNCED_EVENT,
  getContinueGame,
  requestMode,
  type SavedGame,
} from "@/lib/gameStorage";

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
}

export default function ContinuePlaying() {
  const router = useRouter();

  const [game, setGame] = useState<SavedGame | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    function loadGame() {
      setGame(getContinueGame());
      setLoaded(true);
    }

    loadGame();

    window.addEventListener("focus", loadGame);
    window.addEventListener("pageshow", loadGame);
    window.addEventListener(SYNCED_EVENT, loadGame);
    window.addEventListener(STORAGE_EVENT, loadGame);

    return () => {
      window.removeEventListener("focus", loadGame);
      window.removeEventListener("pageshow", loadGame);
      window.removeEventListener(SYNCED_EVENT, loadGame);
      window.removeEventListener(STORAGE_EVENT, loadGame);
    };
  }, []);

  const totalCells = game
    ? game.initialPuzzle.flat().filter((cell) => cell === 0).length
    : 0;

  const filledCells = game
    ? game.board.reduce(
        (count, row, rowIndex) =>
          count +
          row.filter(
            (cell, colIndex) =>
              game.initialPuzzle[rowIndex][colIndex] === 0 && cell !== 0
          ).length,
        0
      )
    : 0;

  const progress =
    totalCells > 0 ? Math.round((filledCells / totalCells) * 100) : 0;

  const handleContinue = () => {
    // Open exactly the game shown on this card, not whichever mode was last opened
    requestMode(game ? game.gameMode : "Classic");
    router.push("/game");
  };

  if (!loaded) {
    return null;
  }

  const title = game
    ? game.gameMode === "Daily Challenge"
      ? "Daily Challenge"
      : `${game.gameMode} Sudoku`
    : "Classic Sudoku";

  const clock = game
    ? game.gameMode === "Time Attack"
      ? `${formatTime(game.timeLeft)} left`
      : formatTime(game.seconds)
    : "00:00";

  return (
    <section className="continue-section">
      <div className="section-heading">
        <h2>Continue Playing</h2>
        <span>Pick up where you left off.</span>
      </div>

      <div className="continue-card">
        <div className="continue-icon">
          <Grid3X3 size={25} />
        </div>

        <div className="continue-info">
          <span className="continue-label">
            {game ? "YOUR LAST GAME" : "READY TO PLAY?"}
          </span>

          <h3>{title}</h3>

          <div className="continue-details">
            <span>{game ? game.difficulty : "Medium"}</span>

            <span>
              <Clock3 size={14} />
              {clock}
            </span>

            <span>{game ? `${progress}% completed` : "New game"}</span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${game ? progress : 0}%` }}
            />
          </div>
        </div>

        <button className="continue-button" onClick={handleContinue}>
          <Play size={16} fill="currentColor" />
          {game ? "Continue" : "Play Now"}
        </button>
      </div>
    </section>
  );
}
