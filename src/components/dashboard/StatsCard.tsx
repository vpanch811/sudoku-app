import { Flame, Gamepad2, Target } from "lucide-react";

const stats = [
  {
    label: "Current Streak",
    value: "5 Days",
    icon: Flame,
    detail: "Keep it going!"
  },
  {
    label: "Games Played",
    value: "24",
    icon: Gamepad2,
    detail: "You're improving!"
  },
  {
    label: "Win Rate",
    value: "92%",
    icon: Target,
    detail: "Great consistency!"
  }
];

export default function StatsCard() {
  return (
    <section className="stats-section">
      <div className="section-heading">
        <h2>Your Progress</h2>
        <span>A little progress every day.</span>
      </div>

      <div className="modes-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="mode-card" key={stat.label}>
              <div className="stat-icon">
                <Icon size={21} />
              </div>

              <p>{stat.label}</p>
              <h3>{stat.value}</h3>
              <span>{stat.detail}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}