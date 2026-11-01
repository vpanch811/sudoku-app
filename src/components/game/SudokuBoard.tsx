"use client";

import { useState, useEffect } from "react";

const initialBoard = [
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

const solution = [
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

type GameSnapshot = {
  board: number[][];
  notes: Record<string, number[]>;
  mistakes: number;
  wrongCells: string[];
};

export default function SudokuBoard() {

  const [board, setBoard] = useState(
    initialBoard.map(row => [...row])
  );

  const [selectedCell, setSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);

  const [notesMode, setNotesMode] = useState(false);

  const [notes, setNotes] = useState<Record<string, number[]>>({});

  const [mistakes, setMistakes] = useState(0);

  const [seconds, setSeconds] = useState(0);

  const [gameOver, setGameOver] = useState(false);

  const [wrongCells, setWrongCells] = useState<string[]>([]);

  const [checkMessage, setCheckMessage] = useState("");

  const [history, setHistory] = useState<GameSnapshot[]>([]);


  // TIMER

  useEffect(() => {

    if (gameOver) return;

    const interval = setInterval(() => {
      setSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);

  }, [gameOver]);


  // FORMAT TIME

  function formatTime() {

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;

  }


  // SAVE HISTORY

  function saveHistory() {

    setHistory(prev => [
      ...prev,
      {
        board: board.map(row => [...row]),
        notes: { ...notes },
        mistakes,
        wrongCells: [...wrongCells],
      },
    ]);

  }


  // ENTER NUMBER

  function enterNumber(number: number) {

    if (!selectedCell || gameOver) return;

    const { row, col } = selectedCell;

    if (initialBoard[row][col] !== 0) return;

    const key = `${row}-${col}`;

    // NOTES MODE

    if (notesMode) {

      saveHistory();

      const existingNotes = notes[key] || [];

      setNotes(prev => ({
        ...prev,
        [key]: existingNotes.includes(number)
          ? existingNotes.filter(n => n !== number)
          : [...existingNotes, number],
      }));

      return;
    }

    if (board[row][col] === number) return;

    saveHistory();

    const updatedBoard = board.map(r => [...r]);

    updatedBoard[row][col] = number;

    setBoard(updatedBoard);

    setNotes(prev => ({
      ...prev,
      [key]: [],
    }));

    setCheckMessage("");

    // CHECK ANSWER

    if (number !== solution[row][col]) {

      setWrongCells(prev =>
        prev.includes(key) ? prev : [...prev, key]
      );

      const updatedMistakes = mistakes + 1;

      setMistakes(updatedMistakes);

      if (updatedMistakes >= 3) {
        setGameOver(true);
      }

    } else {

      setWrongCells(prev =>
        prev.filter(cell => cell !== key)
      );

    }

  }


  // ERASE NUMBER

  function eraseNumber() {

    if (!selectedCell || gameOver) return;

    const { row, col } = selectedCell;

    if (initialBoard[row][col] !== 0) return;

    const key = `${row}-${col}`;

    if (board[row][col] === 0 && !(notes[key]?.length)) return;

    saveHistory();

    const updatedBoard = board.map(r => [...r]);

    updatedBoard[row][col] = 0;

    setBoard(updatedBoard);

    setNotes(prev => ({
      ...prev,
      [key]: [],
    }));

    setWrongCells(prev =>
      prev.filter(cell => cell !== key)
    );

    setCheckMessage("");

  }


  // UNDO

  function undoMove() {

    if (history.length === 0 || gameOver) return;

    const previous = history[history.length - 1];

    setBoard(previous.board);

    setNotes(previous.notes);

    setMistakes(previous.mistakes);

    setWrongCells(previous.wrongCells);

    setHistory(prev => prev.slice(0, -1));

    setCheckMessage("");

  }


  // HINT

  function giveHint() {

    if (!selectedCell || gameOver) return;

    const { row, col } = selectedCell;

    if (initialBoard[row][col] !== 0) return;

    if (board[row][col] === solution[row][col]) return;

    saveHistory();

    const key = `${row}-${col}`;

    const updatedBoard = board.map(r => [...r]);

    updatedBoard[row][col] = solution[row][col];

    setBoard(updatedBoard);

    setNotes(prev => ({
      ...prev,
      [key]: [],
    }));

    setWrongCells(prev =>
      prev.filter(cell => cell !== key)
    );

    setCheckMessage("");

  }


  // CHECK BOARD

  function checkBoard() {

    if (gameOver) return;

    const incorrectCells: string[] = [];

    board.forEach((row, rowIndex) => {

      row.forEach((cell, colIndex) => {

        if (
          cell !== 0 &&
          initialBoard[rowIndex][colIndex] === 0 &&
          cell !== solution[rowIndex][colIndex]
        ) {

          incorrectCells.push(`${rowIndex}-${colIndex}`);

        }

      });

    });

    setWrongCells(incorrectCells);

    if (incorrectCells.length > 0) {

      setCheckMessage(
        `${incorrectCells.length} incorrect entries found.`
      );

    } else {

      setCheckMessage("Everything looks correct so far!");

    }

  }


  // GAME SCREEN

  return (

    <div className="game-container">

      {/* HEADER */}

      <div className="game-header">

        <span>CLASSIC SUDOKU</span>

        <h1>Find your focus.</h1>

        <p>Take your time. One cell at a time.</p>

      </div>


      {/* GAME INFORMATION */}

      <div className="game-info">

        <div>
          <span>DIFFICULTY</span>
          <strong>Medium</strong>
        </div>

        <div>
          <span>MISTAKES</span>
          <strong>{mistakes} / 3</strong>
        </div>

        <div>
          <span>TIME</span>
          <strong>{formatTime()}</strong>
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
              initialBoard[rowIndex][colIndex] !== 0;

            const isWrong = wrongCells.includes(key);

            const isSameNumber =
              selectedCell !== null &&
              cell !== 0 &&
              board[selectedCell.row][selectedCell.col] === cell;

            return (

              <button

                key={key}

                className={`
                  sudoku-cell
                  ${isFixed ? "fixed-cell" : ""}
                  ${isSelected ? "selected-cell" : ""}
                  ${isSameNumber ? "same-number" : ""}
                  ${isWrong ? "wrong-cell" : ""}
                  ${rowIndex % 3 === 2 && rowIndex !== 8 ? "bottom-border" : ""}
                  ${colIndex % 3 === 2 && colIndex !== 8 ? "right-border" : ""}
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
                    {(notes[key] || []).sort().join(" ")}
                  </span>

                )}

              </button>

            );

          })

        )}

      </div>


      {/* NUMBER PAD */}

      <div className="number-pad">

        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(number => (

          <button
            key={number}
            onClick={() => enterNumber(number)}
            disabled={gameOver}
          >
            {number}
          </button>

        ))}

      </div>


      {/* GAME CONTROLS */}

      <div className="game-controls">

        <button
          className={notesMode ? "active-control" : ""}
          onClick={() => setNotesMode(!notesMode)}
          disabled={gameOver}
        >
          Notes
        </button>

        <button
          onClick={eraseNumber}
          disabled={gameOver}
        >
          Erase
        </button>

        <button
          onClick={undoMove}
          disabled={history.length === 0 || gameOver}
        >
          ↶ Undo
        </button>

        <button
          onClick={giveHint}
          disabled={gameOver}
        >
          💡 Hint
        </button>
      </div>

      {/* CHECK MESSAGE */}

      {checkMessage && (

        <p className="check-message">
          {checkMessage}
        </p>

      )}


      {/* GAME OVER */}

      {gameOver && (

        <div className="game-over-message">

          <h2>Game Over</h2>

          <p>You've reached your 3-mistake limit.</p>

          <p>Time played: {formatTime()}</p>

        </div>

      )}

    </div>

  );

}