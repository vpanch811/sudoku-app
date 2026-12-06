import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import SudokuBoard from "@/components/game/SudokuBoard";

export default function GamePage() {
  return (
    <main className="game-page">
      <div className="game-topbar">
        <Link href="/" className="game-home-link">
          <ArrowLeft size={16} />
          Home
        </Link>
      </div>

      <SudokuBoard />
    </main>
  );
}
