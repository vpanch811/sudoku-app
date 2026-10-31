import { Grid3X3, CalendarDays, Timer } from "lucide-react";

const modes = [
  {
    title: "Classic Sudoku",
    description: "Play at your own pace.",
    icon: Grid3X3
  },
  {
    title: "Daily Challenge",
    description: "A new puzzle every day.",
    icon: CalendarDays
  },
  {
    title: "Time Challenge",
    description: "Test your speed and focus.",
    icon: Timer
  }
];

export default function GameModes() {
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
            <div className="mode-card" key={mode.title}>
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