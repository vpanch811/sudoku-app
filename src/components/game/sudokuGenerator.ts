// src/components/game/sudokuGenerator.ts

export type SudokuGrid = number[][];

export type Difficulty = "Easy" | "Medium" | "Hard";

// Create an empty 9x9 Sudoku board
function createEmptyBoard(): SudokuGrid {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

// Shuffle an array randomly
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

// Check whether a number can be placed in a cell
function isValid(
  board: SudokuGrid,
  row: number,
  col: number,
  number: number
): boolean {
  // Check row
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === number) return false;
  }

  // Check column
  for (let i = 0; i < 9; i++) {
    if (board[i][col] === number) return false;
  }

  // Check 3x3 box
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;

  for (let r = startRow; r < startRow + 3; r++) {
    for (let c = startCol; c < startCol + 3; c++) {
      if (board[r][c] === number) return false;
    }
  }

  return true;
}

// Generate a complete valid Sudoku solution
export function generateSolvedBoard(): SudokuGrid {
  const board = createEmptyBoard();

  function solve(): boolean {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (board[row][col] === 0) {
          const numbers = shuffleArray([
            1, 2, 3, 4, 5, 6, 7, 8, 9,
          ]);

          for (const number of numbers) {
            if (isValid(board, row, col, number)) {
              board[row][col] = number;

              if (solve()) return true;

              board[row][col] = 0;
            }
          }

          return false;
        }
      }
    }

    return true;
  }

  solve();

  return board;
}

// Count the number of possible solutions
function countSolutions(
  board: SudokuGrid,
  limit = 2
): number {
  let count = 0;

  function solve(): boolean {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (board[row][col] === 0) {
          for (let number = 1; number <= 9; number++) {
            if (isValid(board, row, col, number)) {
              board[row][col] = number;

              if (solve()) {
                board[row][col] = 0;
                return true;
              }

              board[row][col] = 0;
            }
          }

          return false;
        }
      }
    }

    count++;

    return count >= limit;
  }

  solve();

  return count;
}

// Remove numbers while keeping one unique solution
function createPuzzle(
  solvedBoard: SudokuGrid,
  cluesToKeep: number
): SudokuGrid {
  const puzzle = solvedBoard.map((row) => [...row]);

  const positions = shuffleArray(
    Array.from({ length: 81 }, (_, index) => index)
  );

  const cluesToRemove = 81 - cluesToKeep;

  for (let i = 0; i < cluesToRemove; i++) {
    const position = positions[i];

    const row = Math.floor(position / 9);
    const col = position % 9;

    puzzle[row][col] = 0;
  }

  return puzzle;
}

// Generate a new puzzle based on difficulty
export function generateSudoku(
  difficulty: Difficulty = "Medium"
): {
  puzzle: SudokuGrid;
  solution: SudokuGrid;
} {
  const solution = generateSolvedBoard();

  let cluesToKeep: number;

  switch (difficulty) {
    case "Easy":
      cluesToKeep = 38;
      break;

    case "Hard":
      cluesToKeep = 16;
      break;

    default:
      cluesToKeep = 25;
  }

  const puzzle = createPuzzle(solution, cluesToKeep);

  return {
    puzzle,
    solution,
  };
}