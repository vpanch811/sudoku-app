"use client";

import { useRouter } from "next/navigation";
import { Grid3X3, CalendarDays, Timer } from "lucide-react";
import { requestMode, type GameMode } from "@/lib/gameStorage";

const modes: {
  title: string;
  description: string;
  icon: typeof Grid3X3;
  mode: GameMode;
}[] = [
  {
    title: "Classic Sudoku",
    description: "Play at your own pace.",
    icon: Grid3X3,
    mode: "Classic",
  },
  {
    title: "Daily Challenge",
    description: "A new puzzle every day.",
    icon: CalendarDays,
    mode: "Daily Challenge",
  },
  {
    title: "Time Challenge",
    description: "Test your speed and focus.",
    icon: Timer,
    mode: "Time Attack",
  },
];

export default function GameModes() {
  const router = useRouter();

  function handleModeClick(mode: GameMode) {
    requestMode(mode);
    router.push("/game");
  }

  return (
    <section className="modes-section" id="modes">
      <div className="section-heading">
        <h2>Explore Game Modes</h2>
        <span>Choose your way to play.</span>
      </div>

      <div className="modes-grid">
        {modes.map((mode) => {
          const Icon = mode.icon;

          return (
            <div
              className="mode-card"
              key={mode.title}
              onClick={() => handleModeClick(mode.mode)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleModeClick(mode.mode);
                }
              }}
            >
              <div className="mode-icon">
                <Icon size={23} />
              </div>

              <h3>{mode.title}</h3>

              <p>{mode.description}</p>

              <span className="mode-arrow">↗</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}