import { Flame, Trophy } from "lucide-react";

const days = [
  { day: "Mon", boards: 3 },
  { day: "Tue", boards: 5 },
  { day: "Wed", boards: 2 },
  { day: "Thu", boards: 4 },
  { day: "Fri", boards: 6 },
  { day: "Sat", boards: 3 },
  { day: "Sun", boards: 1 }
];

export default function StreakCalendar() {
  return (
    <section className="weekly-progress-card">

      {/* Header */}
      <div className="weekly-progress-header">

        <div>
          <span className="streak-label">YOUR WEEKLY PROGRESS</span>

          <h2>
            5 Days
            <Flame size={23} />
          </h2>

          <p>You're building a wonderful habit. Keep going!</p>
        </div>

        <div className="streak-icon">
          <Flame size={23} />
        </div>

      </div>

      {/* Weekly Activity */}
      <div className="weekly-days">

        {days.map((item) => (
          <div className="weekly-day" key={item.day}>

            <span className="weekly-day-name">
              {item.day}
            </span>

            <div className="weekly-day-count">
              {item.boards}
            </div>

            <span className="boards-label">
              {item.boards === 1 ? "Board" : "Boards"}
            </span>

          </div>
        ))}

      </div>

      {/* Footer */}
      <div className="weekly-progress-footer">
        <Trophy size={17} />
        <span>
          You've solved {days.reduce((total, item) => total + item.boards, 0)} puzzles this week!
        </span>
      </div>

    </section>
  );
}