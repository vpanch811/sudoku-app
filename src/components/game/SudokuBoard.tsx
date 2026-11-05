"use client";

import { useState, useEffect, useRef } from "react";
import {
  generateSudoku,
  type Difficulty,
  type SudokuGrid,
} from "./sudokuGenerator";

const fallbackPuzzle = [
  [5, 3, 0, 0, 7, 0, 0, 0, 0],
  [6, 0, 0, 1, 9, 5, 0, 0, 0],
  [0, 9, 8, 0, 0, 0, 0, 6, 0],
  [8, 0, 0, 0, 6, 0, 0, 0, 3],
  [4, 0, 0, 8, 0, 3, 0, 0, 1],
  [7, 0, 0, 0, 2, 0, 0, 0, 6],
  [0, 6, 0, 0, 0, 0, 2, 8, 0],
  [0, 0, 0, 4, 1, 9, 0, 0, 5],
  [0, 0, 0, 0, 8, 0, 0, 7, 9],
];

const fallbackSolution = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
];
type GameMode =
  | "Classic"
  | "Zen"
  | "Time Attack"
  | "Daily Challenge";
type GameStats = {
  gamesPlayed: number;
  puzzlesCompleted: number;
  bestTime: number | null;
  totalTime: number;
  totalMistakes: number;
  currentStreak: number;
};
type SavedGame = {
  board: SudokuGrid;
  initialPuzzle: SudokuGrid;
  solution: SudokuGrid;
  notes: Record<string, number[]>;
  seconds: number;
  mistakes: number;
  difficulty: Difficulty;
  gameOver: boolean;
  wrongCells: string[];
  isWon: boolean;
  hintsUsed: number;
  notesMode: boolean;
};

export default function SudokuBoard() {
  // Generate the first puzzle
  const [difficulty, setDifficulty] =
    useState<Difficulty>("Medium");
  const [gameMode, setGameMode] = useState<GameMode>("Classic");
  const [initialPuzzle, setInitialPuzzle] = useState<SudokuGrid>(
    fallbackPuzzle.map((row) => [...row])
  );

  const [solution, setSolution] = useState<SudokuGrid>(
    fallbackSolution.map((row) => [...row])
  );

  const [board, setBoard] = useState<SudokuGrid>(
    initialPuzzle.map((row) => [...row])
  );

  const [selectedCell, setSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);

  const [notesMode, setNotesMode] = useState(false);
  const [notes, setNotes] = useState<Record<string, number[]>>({});
  const [mistakes, setMistakes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(300);
  const [gameOver, setGameOver] = useState(false);
  const [wrongCells, setWrongCells] = useState<string[]>([]);
  const [isWon, setIsWon] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const hintsRemaining = 2 - hintsUsed;

  const [stats, setStats] = useState<GameStats>({
    gamesPlayed: 0,
    puzzlesCompleted: 0,
    bestTime: null,
    totalTime: 0,
    totalMistakes: 0,
    currentStreak: 0,
  });

  const [isGameLoaded, setIsGameLoaded] = useState(false);
  const hasInitialized = useRef(false);

  const averageTime =
    stats.puzzlesCompleted > 0
      ? Math.floor(stats.totalTime / stats.puzzlesCompleted)
      : 0;

  // LOAD SAVED STATS AND GAME ONCE
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const savedStats = localStorage.getItem("sudokuStats");

    let currentStats: GameStats = {
      gamesPlayed: 0,
      puzzlesCompleted: 0,
      bestTime: null,
      totalTime: 0,
      totalMistakes: 0,
      currentStreak: 0,
    };

    if (savedStats) {
      try {
        currentStats = {
          ...currentStats,
          ...JSON.parse(savedStats),
        };
      } catch {
        localStorage.removeItem("sudokuStats");
      }
    }

    setStats(currentStats);

    const savedGame = localStorage.getItem("sudokuCurrentGame");
    let restoredGame = false;

    if (savedGame) {
      try {
        const parsedGame = JSON.parse(savedGame) as SavedGame;

        const isValid =
          Array.isArray(parsedGame.board) &&
          Array.isArray(parsedGame.initialPuzzle) &&
          Array.isArray(parsedGame.solution) &&
          parsedGame.board.length === 9 &&
          parsedGame.initialPuzzle.length === 9 &&
          parsedGame.solution.length === 9 &&
          parsedGame.notes !== null &&
          typeof parsedGame.notes === "object";

        if (isValid) {
          setBoard(parsedGame.board);
          setInitialPuzzle(parsedGame.initialPuzzle);
          setSolution(parsedGame.solution);
          setNotes(parsedGame.notes);
          setSeconds(parsedGame.seconds ?? 0);
          setMistakes(parsedGame.mistakes ?? 0);
          setDifficulty(parsedGame.difficulty ?? "Medium");
          setGameOver(parsedGame.gameOver ?? false);
          setWrongCells(parsedGame.wrongCells ?? []);
          setIsWon(parsedGame.isWon ?? false);
          setHintsUsed(parsedGame.hintsUsed ?? 0);
          setNotesMode(parsedGame.notesMode ?? false);

          restoredGame = true;
        } else {
          localStorage.removeItem("sudokuCurrentGame");
        }
      } catch {
        localStorage.removeItem("sudokuCurrentGame");
      }
    }

    if (!restoredGame) {
      const generated = generateSudoku("Medium");

      setInitialPuzzle(
        generated.puzzle.map((row) => [...row])
      );

      setSolution(
        generated.solution.map((row) => [...row])
      );

      setBoard(
        generated.puzzle.map((row) => [...row])
      );

      const updatedStats = {
        ...currentStats,
        gamesPlayed: currentStats.gamesPlayed + 1,
      };

      setStats(updatedStats);
      localStorage.setItem(
        "sudokuStats",
        JSON.stringify(updatedStats)
      );
    }

    setIsGameLoaded(true);
  }, []);

  // SAVE GAME AUTOMATICALLY WHEN PROGRESS CHANGES
  useEffect(() => {
    if (!isGameLoaded) return;

    const savedGame: SavedGame = {
      board,
      initialPuzzle,
      solution,
      notes,
      seconds,
      mistakes,
      difficulty,
      gameOver,
      wrongCells,
      isWon,
      hintsUsed,
      notesMode,
    };

    localStorage.setItem(
      "sudokuCurrentGame",
      JSON.stringify(savedGame)
    );
  }, [
    isGameLoaded,
    board,
    initialPuzzle,
    solution,
    notes,
    seconds,
    mistakes,
    difficulty,
    gameOver,
    wrongCells,
    isWon,
    hintsUsed,
    notesMode,
  ]);

  // TIMER
  useEffect(() => {
    if (!isGameLoaded || gameOver || isWon) return;

    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isGameLoaded, gameOver, isWon]);

  // TIME ATTACK COUNTDOWN
  useEffect(() => {
    if (gameMode !== "Time Attack" || gameOver || isWon) return;

    if (timeLeft <= 0) {
      setGameOver(true);
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [gameMode, gameOver, isWon, timeLeft]);

  // FORMAT TIME
  function formatTime() {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  function saveStats(updatedStats: GameStats) {
    setStats(updatedStats);
    localStorage.setItem("sudokuStats", JSON.stringify(updatedStats));
  }

  // RESET GAME PROGRESS
  function resetProgress(newPuzzle: SudokuGrid) {
    setBoard(newPuzzle.map((row) => [...row]));
    setSelectedCell(null);
    setNotesMode(false);
    setNotes({});
    setMistakes(0);
    setSeconds(0);
    setTimeLeft(300);
    setGameOver(false);
    setWrongCells([]);
    setIsWon(false);
    setHintsUsed(0);
  }

  // RESTART CURRENT PUZZLE
  function restartGame() {
    resetProgress(initialPuzzle);
  }

  // GENERATE NEW PUZZLE
  function newPuzzle() {
    const generated = generateSudoku(difficulty);

    setInitialPuzzle(
      generated.puzzle.map((row) => [...row])
    );

    setSolution(
      generated.solution.map((row) => [...row])
    );

    resetProgress(generated.puzzle);
    const updatedStats = {
      ...stats,
      gamesPlayed: stats.gamesPlayed + 1,
    };

    saveStats(updatedStats);
  }

  // CHANGE DIFFICULTY
  function changeDifficulty(value: Difficulty) {
    setDifficulty(value);

    const generated = generateSudoku(value);

    setInitialPuzzle(
      generated.puzzle.map((row) => [...row])
    );

    setSolution(
      generated.solution.map((row) => [...row])
    );

    resetProgress(generated.puzzle);
    const updatedStats = {
      ...stats,
      gamesPlayed: stats.gamesPlayed + 1,
    };

    saveStats(updatedStats);
  }

  // CHECK IF DIGIT IS COMPLETED
  function isDigitCompleted(digit: number) {
    let count = 0;

    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (
          board[row][col] === digit &&
          solution[row][col] === digit
        ) {
          count++;
        }
      }
    }

    return count === 9;
  }

// CHECK VICTORY
  function checkVictory(updatedBoard: SudokuGrid) {
    if (gameOver || (gameMode !== "Zen" && mistakes >= 3)) return;

    const completed = updatedBoard.every((row, rowIndex) =>
      row.every(
        (cell, colIndex) =>
          cell !== 0 &&
          cell === solution[rowIndex][colIndex]
      )
    );

    if (completed) {
      setIsWon(true);

      const updatedStats: GameStats = {
        ...stats,
        puzzlesCompleted: stats.puzzlesCompleted + 1,
        bestTime:
          stats.bestTime === null
            ? seconds
            : Math.min(stats.bestTime, seconds),
        totalTime: stats.totalTime + seconds,
        currentStreak: stats.currentStreak + 1,
      };

      saveStats(updatedStats);
    }
  }

  // ENTER NUMBER
  function enterNumber(number: number) {
    if (!selectedCell || gameOver || isWon) return;

    const { row, col } = selectedCell;

    if (initialPuzzle[row][col] !== 0) return;

    const key = `${row}-${col}`;

    // NOTES MODE
    if (notesMode) {
      const existingNotes = notes[key] || [];

      setNotes((prev) => ({
        ...prev,
        [key]: existingNotes.includes(number)
          ? existingNotes.filter((n) => n !== number)
          : [...existingNotes, number],
      }));

      return;
    }

    if (board[row][col] === number) return;

    const updatedBoard = board.map((r) => [...r]);
    updatedBoard[row][col] = number;

    setBoard(updatedBoard);

    setNotes((prev) => ({
      ...prev,
      [key]: [],
    }));

    if (number !== solution[row][col]) {
      setWrongCells((prev) =>
        prev.includes(key) ? prev : [...prev, key]
      );

      const updatedMistakes = mistakes + 1;
      setMistakes(updatedMistakes);
      saveStats({
        ...stats,
        totalMistakes: stats.totalMistakes + 1,
      });

      if (gameMode !== "Zen" && updatedMistakes >= 3) {
        setGameOver(true);
      }
    } else {
      setWrongCells((prev) =>
        prev.filter((cell) => cell !== key)
      );
      checkVictory(updatedBoard);
    }
  }

  // ERASE NUMBER
  function eraseNumber() {
    if (!selectedCell || gameOver || isWon) return;

    const { row, col } = selectedCell;

    if (initialPuzzle[row][col] !== 0) return;

    const key = `${row}-${col}`;

    if (board[row][col] === 0 && !notes[key]?.length) return;

    const updatedBoard = board.map((r) => [...r]);
    updatedBoard[row][col] = 0;

    setBoard(updatedBoard);

    setNotes((prev) => ({
      ...prev,
      [key]: [],
    }));

    setWrongCells((prev) =>
      prev.filter((cell) => cell !== key)
    );
  }

  // GIVE HINT
  function giveHint() {
    if (!selectedCell || gameOver || isWon || hintsUsed >= 2) {
      return;
    }

    const { row, col } = selectedCell;

    if (initialPuzzle[row][col] !== 0) return;

    if (board[row][col] === solution[row][col]) return;

    const key = `${row}-${col}`;

    const updatedBoard = board.map((r) => [...r]);
    updatedBoard[row][col] = solution[row][col];

    setBoard(updatedBoard);

    setNotes((prev) => ({
      ...prev,
      [key]: [],
    }));

    setWrongCells((prev) =>
      prev.filter((cell) => cell !== key)
    );

    setHintsUsed((prev) => prev + 1);

    checkVictory(updatedBoard);
  }

  return (
    <div className="game-container">

      {/* HEADER */}
      <div className="game-header">
        <span>CLASSIC SUDOKU</span>
        <h1>Find your focus.</h1>
        <p>Take your time. One cell at a time.</p>
      </div>
      {/* GAME MODE SELECTOR */}
      <div className="game-mode-selector">
        {(["Classic", "Zen", "Time Attack", "Daily Challenge"] as GameMode[]).map((mode) => (
          <button
            key={mode}
            className={gameMode === mode ? "active-mode" : ""}
            onClick={() => setGameMode(mode)}
          >
            {mode}
          </button>
        ))}
      </div>
      {/* GAME INFORMATION */}
      <div className="game-info">
        <div className="difficulty-dropdown">
        <button
            className={`difficulty-trigger ${dropdownOpen ? "dropdown-active" : ""}`}
            onClick={() => setDropdownOpen(!dropdownOpen)}
        >
            {difficulty}
            <span className={dropdownOpen ? "arrow-up" : ""}>⌄</span>
        </button>

        {dropdownOpen && (
            <div className="difficulty-options">
            {(["Easy", "Medium", "Hard"] as Difficulty[]).map((level) => (
                <button
                key={level}
                className={difficulty === level ? "selected-difficulty" : ""}
                onClick={() => {
                    changeDifficulty(level);
                    setDropdownOpen(false);
                }}
                >
                {level}
                </button>
            ))}
            </div>
        )}
        </div>

        <div>
          <span>MISTAKES</span>
          <strong>{mistakes} / 3</strong>
        </div>

        <div>
          <span>{gameMode === "Time Attack" ? "TIME LEFT" : "TIME"}</span>
          <strong>
            {gameMode === "Time Attack"
              ? `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}`
              : formatTime()}
          </strong>
        </div>
      </div>

      {/* GAME STATISTICS */}
      <div className="game-statistics">
        <h2>Your Statistics</h2>
        <button
          className="reset-stats-button"
          onClick={() => {
            const emptyStats: GameStats = {
              gamesPlayed: 0,
              puzzlesCompleted: 0,
              bestTime: null,
              totalTime: 0,
              totalMistakes: 0,
              currentStreak: 0,
            };

            saveStats(emptyStats);
          }}
        >
          Reset Statistics
        </button>
        <div className="stats-grid">
          <div className="stat-card">
            <span>Games Played</span>
            <strong>{stats.gamesPlayed}</strong>
          </div>

          <div className="stat-card">
            <span>Puzzles Completed</span>
            <strong>{stats.puzzlesCompleted}</strong>
          </div>

          <div className="stat-card">
            <span>Best Time</span>
            <strong>
              {stats.bestTime !== null
                ? `${Math.floor(stats.bestTime / 60)}:${String(stats.bestTime % 60).padStart(2, "0")}`
                : "--:--"}
            </strong>
          </div>

          <div className="stat-card">
            <span>Average Time</span>
            <strong>
              {Math.floor(averageTime / 60)}:
              {String(averageTime % 60).padStart(2, "0")}
            </strong>
          </div>

          <div className="stat-card">
            <span>Total Mistakes</span>
            <strong>{stats.totalMistakes}</strong>
          </div>
        </div>
      </div>

      {/* SUDOKU BOARD */}
      <div className="sudoku-board">
        {board.map((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const key = `${rowIndex}-${colIndex}`;

            const isSelected =
              selectedCell?.row === rowIndex &&
              selectedCell?.col === colIndex;

            const isFixed =
              initialPuzzle[rowIndex][colIndex] !== 0;

            const isWrong = wrongCells.includes(key);

            const isSameNumber =
              selectedCell !== null &&
              cell !== 0 &&
              board[selectedCell.row][selectedCell.col] === cell;

            const cellNotes = notes[key] || [];

            const isDigitComplete =
              cell !== 0 && isDigitCompleted(cell);

            return (
              <button
                key={key}
                className={`
                  sudoku-cell
                  ${isFixed ? "fixed-cell" : ""}
                  ${isSelected ? "selected-cell" : ""}
                  ${isSameNumber ? "same-number" : ""}
                  ${isWrong ? "wrong-cell" : ""}
                  ${isDigitComplete ? "completed-digit" : ""}
                  ${
                    rowIndex % 3 === 2 && rowIndex !== 8
                      ? "bottom-border"
                      : ""
                  }
                  ${
                    colIndex % 3 === 2 && colIndex !== 8
                      ? "right-border"
                      : ""
                  }
                `}
                onClick={() =>
                  setSelectedCell({
                    row: rowIndex,
                    col: colIndex,
                  })
                }
              >
                {cell !== 0 ? (
                  cell
                ) : (
                  <span
                    className="cell-notes"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gridTemplateRows: "repeat(3, 1fr)",
                      width: "100%",
                      height: "100%",
                      alignItems: "center",
                      justifyItems: "center",
                      fontSize: "clamp(8px, 1.2vw, 12px)",
                      lineHeight: 1,
                      pointerEvents: "none",
                    }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(
                      (number) => (
                        <span key={number}>
                          {cellNotes.includes(number) ? number : ""}
                        </span>
                      )
                    )}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* NUMBER PAD */}
      <div className="number-pad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => {
          const completed = isDigitCompleted(number);

          return (
            <button
              key={number}
              className={completed ? "completed-number" : ""}
              onClick={() => enterNumber(number)}
              disabled={gameOver || isWon || completed}
            >
              {number}
            </button>
          );
        })}
      </div>

      {/* GAME CONTROLS */}
      <div className="game-controls">

        <button
          className={notesMode ? "active-control" : ""}
          onClick={() => setNotesMode(!notesMode)}
          disabled={gameOver || isWon}
        >
          Notes
        </button>

        <button
          className="restart-button"
          onClick={eraseNumber}
          disabled={gameOver || isWon}
        >
          Erase
        </button>

        <button
            className="hint-button"
            onClick={giveHint}
            disabled={gameOver || isWon || hintsRemaining === 0}
        >
            💡 Hint ({hintsRemaining} left)
        </button>

        <button
          className="restart-button"
          onClick={restartGame}
        >
          ↻ Restart
        </button>

        <button
          className="restart-button"
          onClick={newPuzzle}
        >
          + New Puzzle
        </button>

      </div>

      {/* GAME OVER */}
      {gameOver && (
        <div className="game-over-message">
          <h2>Game Over</h2>
          <p>
            {gameMode === "Time Attack"
              ? "Time is up!"
              : "You've reached your 3-mistake limit."}
          </p>
          <p>Time played: {formatTime()}</p>
          <button onClick={restartGame}>Try Again</button>
        </div>
      )}

      {/* VICTORY SCREEN */}
      {isWon && (
        <div className="victory-message">
          <div className="victory-icon">✦</div>
          <h2>Puzzle Complete!</h2>
          <p>Beautifully done. Every number found its place.</p>

          <div className="victory-time">
            <span>YOUR COMPLETION TIME</span>
            <strong>{formatTime()}</strong>
          </div>

          <button onClick={newPuzzle}>Play Another Puzzle</button>
        </div>
      )}

    </div>
  );
}