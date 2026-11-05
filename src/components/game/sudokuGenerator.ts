export type SudokuGrid = number[][];

export type Difficulty = "Easy" | "Medium" | "Hard";

// Create an empty 9x9 Sudoku board
function createEmptyBoard(): SudokuGrid {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

// Create a deterministic random generator using a seed
function createSeededRandom(seed: string): () => number {
  let hash = 0;

  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }

  let state = hash >>> 0;

  return function () {
    state = (state + 0x6D2B79F5) | 0;

    let t = Math.imul(state ^ (state >>> 15), 1 | state);

    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Shuffle an array
function shuffleArray<T>(
  array: T[],
  random: () => number = Math.random
): T[] {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ];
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
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === number) return false;
    if (board[i][col] === number) return false;
  }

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
export function generateSolvedBoard(
  random: () => number = Math.random
): SudokuGrid {
  const board = createEmptyBoard();

  function solve(): boolean {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (board[row][col] === 0) {
          const numbers = shuffleArray(
            [1, 2, 3, 4, 5, 6, 7, 8, 9],
            random
          );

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

// Count possible solutions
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

// Remove numbers from the solved board
function createPuzzle(
  solvedBoard: SudokuGrid,
  cluesToKeep: number,
  random: () => number
): SudokuGrid {
  const puzzle = solvedBoard.map((row) => [...row]);

  const positions = shuffleArray(
    Array.from({ length: 81 }, (_, index) => index),
    random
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

// Generate Sudoku based on difficulty and optional seed
export function generateSudoku(
  difficulty: Difficulty = "Medium",
  seed?: string
): {
  puzzle: SudokuGrid;
  solution: SudokuGrid;
} {
  const random = seed
    ? createSeededRandom(seed)
    : Math.random;

  const solution = generateSolvedBoard(random);

  let cluesToKeep: number;

  switch (difficulty) {
    case "Easy":
      cluesToKeep = 38;
      break;

    case "Hard":
      cluesToKeep = 16;
      break;

    case "Medium":
      cluesToKeep = 30;
      break;

    default:
      cluesToKeep = 25;
  }

  const puzzle = createPuzzle(
    solution,
    cluesToKeep,
    random
  );

  return {
    puzzle,
    solution,
  };
}