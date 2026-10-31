const activity = [
  { day: "Mon", games: 3 },
  { day: "Tue", games: 5 },
  { day: "Wed", games: 2 },
  { day: "Thu", games: 4 },
  { day: "Fri", games: 6 },
  { day: "Sat", games: 3 },
  { day: "Sun", games: 1 }
];

export default function WeeklyActivity() {
  return (
    <section className="activity-card">

      <div className="section-heading">
        <h2>Weekly Activity</h2>
        <span>Your playing habits.</span>
      </div>

      <div className="activity-chart">
        {activity.map((item) => (
          <div className="activity-column" key={item.day}>

            <span className="activity-value">
              {item.games}
            </span>

            <div className="activity-bar-wrapper">
              <div
                className="activity-bar"
                style={{ height: `${(item.games / 6) * 100}%` }}
              />
            </div>

            <span className="activity-day">
              {item.day}
            </span>

          </div>
        ))}
      </div>

      <p className="activity-caption">
        You're making time for a little brain training every day.
      </p>

    </section>
  );
}