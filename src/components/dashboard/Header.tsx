import { Grid3X3, Settings, UserRound } from "lucide-react";

export default function Header() {
  return (
    <header className="header">
      <div className="logo">
        <Grid3X3 size={28} />
        <span>sudoku.</span>
      </div>

      <nav className="navigation">
        <a href="/">Home</a>
        <a href="#daily">Daily Challenge</a>
        <a href="#modes">Game Modes</a>
      </nav>

      <div className="header-actions">
        <button aria-label="Settings">
          <Settings size={20} />
        </button>
        <button aria-label="Profile">
          <UserRound size={20} />
        </button>
      </div>
    </header>
  );
}