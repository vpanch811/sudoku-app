"use client";

import { useSettings } from "@/components/SettingsContext";
import { useState, useEffect, useRef } from "react";

import {
  generateSudoku,
  type Difficulty,
  type SudokuGrid,
} from "./sudokuGenerator";

import {
  GAME_MODES,
  addDailyDone,
  emptyStats,
  getContinueGame,
  getLastMode,
  getLocalDate,
  hasProgress,
  isPlayable,
  loadDailyDone,
  loadGames,
  loadStats,
  nextStreak,
  saveGame,
  saveStats,
  takeRequestedMode,
  type GameMode,
  type GameStats,
  type SavedGame,
} from "@/lib/gameStorage";

// FALLBACK PUZZLE (only shown for a split second before the real game loads)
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

const TIME_ATTACK_SECONDS = 300;

const copyGrid = (grid: SudokuGrid): SudokuGrid =>
  grid.map((row) => [...row]);
// REMOVE A PLACED NUMBER FROM THE NOTES OF ITS ROW, COLUMN AND BOX
function removeFromPeerNotes(
  notes: Record<string, number[]>,
  row: number,
  col: number,
  digit: number
): Record<string, number[]> {
  const next = { ...notes };

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const sameBox =
        Math.floor(r / 3) === Math.floor(row / 3) &&
        Math.floor(c / 3) === Math.floor(col / 3);

      if (r === row || c === col || sameBox) {
        const key = `${r}-${c}`;

        if (next[key]?.includes(digit)) {
          next[key] = next[key].filter((n) => n !== digit);
        }
      }
    }
  }

  return next;
}
// MAIN COMPONENT
export default function SudokuBoard() {
  // GAME SETTINGS
  const { highlighting } = useSettings();

  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [gameMode, setGameMode] = useState<GameMode>("Classic");

  // DAILY SUDOKU
  const [dailyDate, setDailyDate] = useState<string | null>(null);
  const [dailyCompleted, setDailyCompleted] = useState(false);

  // PUZZLE
  const [initialPuzzle, setInitialPuzzle] = useState<SudokuGrid>(
    copyGrid(fallbackPuzzle)
  );
  const [solution, setSolution] = useState<SudokuGrid>(
    copyGrid(fallbackSolution)
  );
  const [board, setBoard] = useState<SudokuGrid>(copyGrid(fallbackPuzzle));

  // SELECTED CELL
  const [selectedCell, setSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);

  // GAME PROGRESS
  const [notesMode, setNotesMode] = useState(false);
  const [notes, setNotes] = useState<Record<string, number[]>>({});
  const [mistakes, setMistakes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_ATTACK_SECONDS);
  const [gameOver, setGameOver] = useState(false);
  const [wrongCells, setWrongCells] = useState<string[]>([]);
  const [isWon, setIsWon] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const hintsRemaining = 2 - hintsUsed;
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // INITIALIZATION
  const [isGameLoaded, setIsGameLoaded] = useState(false);
  const hasInitialized = useRef(false);
  const hasRecordedCompletion = useRef(false);

  // Refs so callbacks never read stale values
  const statsRef = useRef<GameStats>({ ...emptyStats });
  const lastMoveRef = useRef(0);
  const gameCountedRef = useRef(false);

  // STATISTICS (always read/written through the ref + localStorage)
  function updateStats(change: (current: GameStats) => GameStats) {
    const next = change(statsRef.current);
    statsRef.current = next;
    saveStats(next);
  }

  // Called whenever the player actually changes the board
  function registerMove() {
    lastMoveRef.current = Date.now();

    if (!gameCountedRef.current) {
      gameCountedRef.current = true;
      updateStats((s) => ({ ...s, gamesPlayed: s.gamesPlayed + 1 }));
    }
  }

  // RESET GAME PROGRESS (new puzzle or restart)
  function resetProgress(newPuzzle: SudokuGrid, keepCounted = false) {
    hasRecordedCompletion.current = false;
    lastMoveRef.current = 0;
    if (!keepCounted) gameCountedRef.current = false;

    setBoard(copyGrid(newPuzzle));
    setSelectedCell(null);
    setNotesMode(false);
    setNotes({});
    setMistakes(0);
    setSeconds(0);
    setTimeLeft(TIME_ATTACK_SECONDS);
    setGameOver(false);
    setWrongCells([]);
    setIsWon(false);
    setHintsUsed(0);
  }

  // SHOW A SAVED GAME
  function applySavedGame(saved: SavedGame) {
    setGameMode(saved.gameMode);
    setDifficulty(saved.difficulty ?? "Medium");
    setDailyDate(saved.dailyDate ?? null);
    setInitialPuzzle(copyGrid(saved.initialPuzzle));
    setSolution(copyGrid(saved.solution));
    setBoard(copyGrid(saved.board));
    setNotes(saved.notes ?? {});
    setSeconds(saved.seconds ?? 0);
    setTimeLeft(saved.timeLeft ?? TIME_ATTACK_SECONDS);
    setMistakes(saved.mistakes ?? 0);
    setGameOver(saved.gameOver ?? false);
    setWrongCells(saved.wrongCells ?? []);
    setIsWon(saved.isWon ?? false);
    setHintsUsed(saved.hintsUsed ?? 0);
    setNotesMode(saved.notesMode ?? false);
    setSelectedCell(null);
    setDailyCompleted(
      saved.gameMode === "Daily Challenge" &&
        loadDailyDone().includes(saved.dailyDate ?? "")
    );

    hasRecordedCompletion.current = saved.isWon ?? false;
    lastMoveRef.current = saved.lastMoveAt ?? 0;
    gameCountedRef.current = hasProgress(saved);
  }

  // START A BRAND NEW GAME IN A MODE
  function startNewGame(mode: GameMode, level: Difficulty = difficulty) {
    if (mode === "Daily Challenge") {
      openDaily();
      return;
    }

    const generated = generateSudoku(level);

    setGameMode(mode);
    setDifficulty(level);
    setDailyDate(null);
    setDailyCompleted(false);
    setInitialPuzzle(copyGrid(generated.puzzle));
    setSolution(copyGrid(generated.solution));
    resetProgress(generated.puzzle);
  }

  // OPEN TODAY'S DAILY PUZZLE
  function openDaily() {
    const today = getLocalDate();
    const saved = loadGames()["Daily Challenge"];

    // Resume today's unfinished daily
    if (saved && saved.dailyDate === today) {
      applySavedGame(saved);
      return;
    }

    const generated = generateSudoku("Medium", `daily-${today}`);
    const alreadyCompleted = loadDailyDone().includes(today);

    setGameMode("Daily Challenge");
    setDifficulty("Medium");
    setDailyDate(today);
    setDailyCompleted(alreadyCompleted);
    setInitialPuzzle(copyGrid(generated.puzzle));
    setSolution(copyGrid(generated.solution));

    if (alreadyCompleted) {
      // Show today's solved puzzle
      resetProgress(generated.puzzle);
      setBoard(copyGrid(generated.solution));
      setIsWon(true);
      hasRecordedCompletion.current = true;
      gameCountedRef.current = true;
    } else {
      resetProgress(generated.puzzle);
    }
  }

  // OPEN A MODE: resume its saved game if it is still playable, else start fresh
  function openMode(mode: GameMode) {
    if (mode === "Daily Challenge") {
      openDaily();
      return;
    }

    const saved = loadGames()[mode];

    if (saved && isPlayable(saved)) {
      applySavedGame(saved);
    } else {
      startNewGame(mode, saved?.difficulty ?? difficulty);
    }
  }

  // SNAPSHOT OF THE CURRENT GAME
  function snapshot(): SavedGame {
    return {
      board,
      initialPuzzle,
      solution,
      notes,
      seconds,
      timeLeft,
      mistakes,
      difficulty,
      gameOver,
      wrongCells,
      isWon,
      hintsUsed,
      notesMode,
      gameMode,
      dailyDate,
      lastMoveAt: lastMoveRef.current,
      updatedAt: Date.now(),
    };
  }

  // LOAD STATS + DECIDE WHICH GAME TO OPEN
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    statsRef.current = loadStats();

    // 1) a mode picked on the dashboard, 2) the game the player was
    // in the middle of, 3) the last mode opened, 4) Classic
    const requested = takeRequestedMode();
    const target =
      requested ??
      getContinueGame()?.gameMode ??
      getLastMode() ??
      "Classic";

    openMode(target);
    setIsGameLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // SAVE GAME AUTOMATICALLY (into this mode's own slot)
  useEffect(() => {
    if (!isGameLoaded) return;
    saveGame(snapshot());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isGameLoaded,
    board,
    initialPuzzle,
    solution,
    notes,
    seconds,
    timeLeft,
    mistakes,
    difficulty,
    gameOver,
    wrongCells,
    isWon,
    hintsUsed,
    notesMode,
    gameMode,
    dailyDate,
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
    if (
      !isGameLoaded ||
      gameMode !== "Time Attack" ||
      gameOver ||
      isWon
    ) {
      return;
    }

    if (timeLeft <= 0) {
      setGameOver(true);
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isGameLoaded, gameMode, gameOver, isWon, timeLeft]);

  // CHECK FOR A NEW DAILY PUZZLE (after midnight)
  useEffect(() => {
    if (!isGameLoaded || gameMode !== "Daily Challenge") return;

    const interval = setInterval(() => {
      if (dailyDate !== getLocalDate()) {
        openDaily();
      }
    }, 30000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGameLoaded, gameMode, dailyDate]);

  // FORMAT TIME
  function formatTime() {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  // SWITCH MODE (the current game stays saved in its own slot)
  function switchMode(mode: GameMode) {
    if (mode === gameMode) return;

    // make sure the game we're leaving is saved with its latest state
    saveGame(snapshot());
    openMode(mode);
  }

  // RESTART CURRENT PUZZLE
  function restartGame() {
    resetProgress(initialPuzzle, true);
  }

  // GENERATE NEW PUZZLE
  function newPuzzle() {
    // Daily Sudoku cannot generate another puzzle
    if (gameMode === "Daily Challenge") {
      restartGame();
      return;
    }

    const generated = generateSudoku(difficulty);

    setInitialPuzzle(copyGrid(generated.puzzle));
    setSolution(copyGrid(generated.solution));
    resetProgress(generated.puzzle);
  }

  // CHANGE DIFFICULTY
  function changeDifficulty(value: Difficulty) {
    if (gameMode === "Daily Challenge") return;

    setDifficulty(value);

    const generated = generateSudoku(value);

    setInitialPuzzle(copyGrid(generated.puzzle));
    setSolution(copyGrid(generated.solution));
    resetProgress(generated.puzzle);
  }

  // CHECK IF DIGIT IS COMPLETED
  function isDigitCompleted(digit: number) {
    let count = 0;

    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (board[row][col] === digit && solution[row][col] === digit) {
          count++;
        }
      }
    }

    return count === 9;
  }

  // CHECK VICTORY
  function checkVictory(updatedBoard: SudokuGrid, mistakeCount = mistakes) {
    if (
      gameOver ||
      hasRecordedCompletion.current ||
      (gameMode !== "Zen" && mistakeCount >= 3)
    ) {
      return;
    }

    const completed = updatedBoard.every((row, rowIndex) =>
      row.every(
        (cell, colIndex) =>
          cell !== 0 && cell === solution[rowIndex][colIndex]
      )
    );

    if (!completed) return;

    hasRecordedCompletion.current = true;
    setIsWon(true);

    const isDaily = gameMode === "Daily Challenge";
    const today = dailyDate || getLocalDate();
    const alreadyCompleted = isDaily && loadDailyDone().includes(today);

    if (isDaily) {
      addDailyDone(today);
      setDailyCompleted(true);
    }

    if (alreadyCompleted) return;

    updateStats((s) => ({
      ...s,
      ...nextStreak(s),
      puzzlesCompleted: s.puzzlesCompleted + 1,
      dailyPuzzlesCompleted: (s.dailyPuzzlesCompleted || 0) + (isDaily ? 1 : 0),
      bestTime: s.bestTime === null ? seconds : Math.min(s.bestTime, seconds),
      totalTime: s.totalTime + seconds,
    }));
  }

  // ENTER NUMBER
  function enterNumber(number: number) {
    if (!selectedCell || gameOver || isWon) return;

    const { row, col } = selectedCell;

    if (initialPuzzle[row][col] !== 0) return;

    const key = `${row}-${col}`;

    // NOTES MODE
    if (notesMode) {
            setNotes((prev) => {
              const existingNotes = prev[key] || [];

              return {
                ...prev,
                [key]: existingNotes.includes(number)
                  ? existingNotes.filter((n) => n !== number)
                  : [...existingNotes, number],
              };
            });

      lastMoveRef.current = Date.now();
      return;
    }

    if (board[row][col] === number) return;

    registerMove();

    const updatedBoard = board.map((r) => [...r]);
    updatedBoard[row][col] = number;
    setBoard(updatedBoard);

    // a correct number also disappears from the notes in its row, column and box
    setNotes((prev) =>
      number === solution[row][col]
        ? removeFromPeerNotes({ ...prev, [key]: [] }, row, col, number)
        : { ...prev, [key]: [] }
    );

    // CHECK MISTAKES
    if (number !== solution[row][col]) {
      setWrongCells((prev) => (prev.includes(key) ? prev : [...prev, key]));

      const updatedMistakes = mistakes + 1;
      setMistakes(updatedMistakes);

      updateStats((s) => ({ ...s, totalMistakes: s.totalMistakes + 1 }));

      if (gameMode !== "Zen" && updatedMistakes >= 3) {
        setGameOver(true);
      }
    } else {
      setWrongCells((prev) => prev.filter((cell) => cell !== key));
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

    lastMoveRef.current = Date.now();

    const updatedBoard = board.map((r) => [...r]);
    updatedBoard[row][col] = 0;
    setBoard(updatedBoard);

    setNotes((prev) => ({ ...prev, [key]: [] }));
    setWrongCells((prev) => prev.filter((cell) => cell !== key));
  }

  // GIVE HINT
  function giveHint() {
    if (!selectedCell || gameOver || isWon || hintsUsed >= 2) return;

    const { row, col } = selectedCell;

    if (initialPuzzle[row][col] !== 0) return;
    if (board[row][col] === solution[row][col]) return;

    const key = `${row}-${col}`;

    registerMove();

    const updatedBoard = board.map((r) => [...r]);
    updatedBoard[row][col] = solution[row][col];
    setBoard(updatedBoard);

    setNotes((prev) =>
      removeFromPeerNotes({ ...prev, [key]: [] }, row, col, solution[row][col])
    );
    setWrongCells((prev) => prev.filter((cell) => cell !== key));
    setHintsUsed((prev) => prev + 1);

    checkVictory(updatedBoard);
  }
    // KEYBOARD INPUT (laptops / desktops only)
  useEffect(() => {
    if (!isGameLoaded) return;

    // skip touch devices (phones/tablets)
    if (!window.matchMedia("(pointer: fine)").matches) return;
    
    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      // 1-9 (top row or numpad)
      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault();
        const digit = Number(event.key);
        if (!isDigitCompleted(digit)) enterNumber(digit);
        return;
      }

      // Backspace / Delete erase the selected cell
      if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        eraseNumber();
        return;
      }

      // Arrow keys move the selection
      const moves: Record<string, [number, number]> = {
        ArrowUp: [-1, 0],
        ArrowDown: [1, 0],
        ArrowLeft: [0, -1],
        ArrowRight: [0, 1],
      };

      const move = moves[event.key];
      if (!move) return;

      event.preventDefault();

      setSelectedCell((current) => {
        if (!current) return { row: 0, col: 0 };

        return {
          row: Math.min(8, Math.max(0, current.row + move[0])),
          col: Math.min(8, Math.max(0, current.col + move[1])),
        };
      });
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  });
  // RENDER
return (
  <div
    className="game-container"
    style={{ visibility: isGameLoaded ? "visible" : "hidden" }}
  >

    {/* LEFT SIDE - SUDOKU BOARD */}
    <div className="game-left">

      <div className="sudoku-board">
        {board.map((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const key = `${rowIndex}-${colIndex}`;

            const isSelected =
              selectedCell?.row === rowIndex &&
              selectedCell?.col === colIndex;

            const isFixed =
              initialPuzzle[rowIndex][colIndex] !== 0;

            const isWrong =
              wrongCells.includes(key);

            const isSameNumber =
              highlighting &&
              selectedCell !== null &&
              cell !== 0 &&
              board[selectedCell.row][selectedCell.col] === cell;

            const isRelated =
              highlighting &&
              selectedCell !== null &&
              (
                rowIndex === selectedCell.row ||
                colIndex === selectedCell.col ||
                (
                  Math.floor(rowIndex / 3) === Math.floor(selectedCell.row / 3) &&
                  Math.floor(colIndex / 3) === Math.floor(selectedCell.col / 3)
                )
              );

            const showSelected = highlighting && isSelected;

            const cellNotes = notes[key] || [];

            const isDigitComplete =
              cell !== 0 && isDigitCompleted(cell);

            return (
              <button
                key={key}
                className={`
                  sudoku-cell
                  ${isFixed ? "fixed-cell" : ""}
                  ${showSelected ? "selected-cell" : ""}
                  ${isRelated && !isSelected && !isSameNumber ? "related-cell" : ""}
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
                  <span className="cell-notes">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => (
                      <span key={number}>
                        {cellNotes.includes(number) ? number : ""}
                      </span>
                    ))}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

    </div>


    {/* RIGHT SIDE - GAME ELEMENTS */}
    <div className="game-right">

      {/* HEADER */}
      <div className="game-header">
        <span>
          {gameMode === "Daily Challenge"
            ? "DAILY CHALLENGE"
            : `${gameMode.toUpperCase()} SUDOKU`}
        </span>
        <h1>Find your focus.</h1>
        <p>Take your time. One cell at a time.</p>
      </div>


      {/* GAME INFORMATION */}
      <div className="game-info">

        {/* DIFFICULTY DROPDOWN */}
        <div className="difficulty-dropdown">
          <button
            className={`difficulty-trigger ${
              dropdownOpen ? "dropdown-active" : ""
            }`}
            onClick={() => setDropdownOpen(!dropdownOpen)}
            disabled={gameMode === "Daily Challenge"}
          >
            {gameMode === "Daily Challenge" ? "Medium" : difficulty}

            <span className={dropdownOpen ? "arrow-up" : ""}>
              ⌄
            </span>
          </button>

          {dropdownOpen && gameMode !== "Daily Challenge" && (
            <div className="difficulty-options">
              {(["Easy", "Medium", "Hard"] as Difficulty[]).map((level) => (
                <button
                  key={level}
                  className={
                    difficulty === level ? "selected-difficulty" : ""
                  }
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

        {/* MISTAKES */}
        <div>
          <span>MISTAKES</span>
          <strong>
            {mistakes}
            {gameMode !== "Zen" ? " / 3" : ""}
          </strong>
        </div>

        {/* TIMER */}
        <div>
          <span>
            {gameMode === "Time Attack" ? "TIME LEFT" : "TIME"}
          </span>

          <strong>
            {gameMode === "Time Attack"
              ? `${Math.floor(timeLeft / 60)}:${String(
                  timeLeft % 60
                ).padStart(2, "0")}`
              : formatTime()}
          </strong>
        </div>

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
          💡({hintsRemaining})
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
          New Puzzle
        </button>

      </div>


      {/* GAME MODE SELECTOR */}
      <div className="game-mode-selector">
        {GAME_MODES.map((mode) => (
          <button
            key={mode}
            className={gameMode === mode ? "active-mode" : ""}
            onClick={() => switchMode(mode)}
          >
            {mode}
          </button>
        ))}
      </div>


      {/* DAILY SUDOKU INFORMATION */}
      {gameMode === "Daily Challenge" && (
        <div className="daily-info">
          <h3>✦ Daily Sudoku</h3>
          <p>{dailyDate}</p>

          <span>
            {dailyCompleted
              ? "✓ Today's puzzle completed"
              : "Complete today's challenge!"}
          </span>
        </div>
      )}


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

          <button onClick={restartGame}>
            Try Again
          </button>
        </div>
      )}


      {/* VICTORY SCREEN */}
      {isWon && (
        <div className="victory-message">

          <div className="victory-icon">✦</div>

          <h2>Puzzle Complete!</h2>

          <p>Every number found its place</p>

          {gameMode === "Daily Challenge" && (
            <p>✦ Daily challenge completed!</p>
          )}

        </div>
      )}

    </div>
  </div>
);
}