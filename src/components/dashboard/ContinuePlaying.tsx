import { Play, Clock3, Grid3X3 } from "lucide-react";

export default function ContinuePlaying() {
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
          <span className="continue-label">YOUR LAST GAME</span>

          <h3>Classic Sudoku</h3>

          <div className="continue-details">
            <span>Medium</span>
            <span>
              <Clock3 size={14} /> 08:24
            </span>
            <span>65% completed</span>
          </div>

          <div className="progress-track">
            <div className="progress-fill"></div>
          </div>
        </div>

        <button className="continue-button">
          <Play size={16} fill="currentColor" />
          Continue
        </button>

      </div>
    </section>
  );
}