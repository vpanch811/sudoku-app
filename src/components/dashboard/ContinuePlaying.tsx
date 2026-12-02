"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Clock3, Grid3X3 } from "lucide-react";

type SavedGame = {
  board: number[][];
  initialPuzzle: number[][];
  seconds: number;
  difficulty: string;
  gameMode: string;
  isWon: boolean;
  gameOver: boolean;
};

export default function ContinuePlaying() {
  const router = useRouter();

  const [game, setGame] = useState<SavedGame | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    function loadGame() {
      try {
        const saved = localStorage.getItem("sudokuCurrentGame");

        if (!saved) {
          setGame(null);
          setLoaded(true);
          return;
        }

        const parsed: SavedGame = JSON.parse(saved);

        if (
          !Array.isArray(parsed.board) ||
          !Array.isArray(parsed.initialPuzzle) ||
          parsed.board.length !== 9 ||
          parsed.initialPuzzle.length !== 9
        ) {
          setGame(null);
          setLoaded(true);
          return;
        }

        setGame(parsed);
      } catch {
        setGame(null);
      }

      setLoaded(true);
    }

    loadGame();

    window.addEventListener("focus", loadGame);

    return () => {
      window.removeEventListener("focus", loadGame);
    };
  }, []);

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  const totalCells = game
    ? game.initialPuzzle.flat().filter((cell) => cell === 0).length
    : 0;

  const filledCells = game
    ? game.board.reduce((count, row, rowIndex) => {
        return (
          count +
          row.filter(
            (cell, colIndex) =>
              game.initialPuzzle[rowIndex][colIndex] === 0 &&
              cell !== 0
          ).length
        );
      }, 0)
    : 0;

  const progress =
    totalCells > 0
      ? Math.round((filledCells / totalCells) * 100)
      : 0;

  const isPlayable = game && !game.isWon && !game.gameOver;

  const handleContinue = () => {
    router.push("/game");
  };

  if (!loaded) {
    return null;
  }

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
            {isPlayable ? "YOUR LAST GAME" : "READY TO PLAY?"}
          </span>

          <h3>
            {isPlayable
              ? `${game.gameMode} Sudoku`
              : "Classic Sudoku"}
          </h3>

          <div className="continue-details">
            <span>
              {isPlayable ? game.difficulty : "Medium"}
            </span>

            <span>
              <Clock3 size={14} />
              {isPlayable
                ? formatTime(game.seconds)
                : "00:00"}
            </span>

            <span>
              {isPlayable ? `${progress}% completed` : "New game"}
            </span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${isPlayable ? progress : 0}%`,
              }}
            />
          </div>
        </div>

        <button
          className="continue-button"
          onClick={handleContinue}
        >
          <Play size={16} fill="currentColor" />
          {isPlayable ? "Continue" : "Play Now"}
        </button>
      </div>
    </section>
  );
}