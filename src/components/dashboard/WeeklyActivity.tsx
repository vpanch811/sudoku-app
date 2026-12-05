"use client";

import { useEffect, useState } from "react";

type ActivityData = {
  [date: string]: number;
};

export default function WeeklyActivity() {
  const [activity, setActivity] = useState<ActivityData>({});

  useEffect(() => {
    function loadActivity() {
      try {
        const saved = localStorage.getItem(
          "sudokuWeeklyActivity"
        );

        setActivity(saved ? JSON.parse(saved) : {});
      } catch {
        setActivity({});
      }
    }

    loadActivity();

    window.addEventListener("focus", loadActivity);

    return () => {
      window.removeEventListener("focus", loadActivity);
    };
  }, []);

  // GET CURRENT WEEK (MONDAY TO SUNDAY)
  const today = new Date();
  const monday = new Date(today);

  const day = today.getDay();
  monday.setDate(today.getDate() - (day === 0 ? 6 : day - 1));

  const weeklyData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);

    date.setDate(monday.getDate() + index);

    const key = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");

    return {
      day: date.toLocaleDateString("en-US", {
        weekday: "short",
      }),
      games: activity[key] || 0,
    };
  });

  const maxGames = Math.max(
    1,
    ...weeklyData.map((item) => item.games)
  );

  const totalGames = weeklyData.reduce(
    (total, item) => total + item.games,
    0
  );

  return (
    <section className="activity-card">
      <div className="section-heading">
        <h2>Weekly Activity</h2>
        <span>Your playing habits.</span>
      </div>

      <div className="activity-chart">
        {weeklyData.map((item) => (
          <div className="activity-column" key={item.day}>
            <span className="activity-value">
              {item.games}
            </span>

            <div className="activity-bar-wrapper">
              <div
                className="activity-bar"
                style={{
                  height: `${(item.games / maxGames) * 100}%`,
                }}
              />
            </div>

            <span className="activity-day">
              {item.day}
            </span>
          </div>
        ))}
      </div>

      <p className="activity-caption">
        {totalGames > 0
          ? `You've completed ${totalGames} boards this week. Keep it going!`
          : "Complete a Sudoku board to start tracking your weekly activity."}
      </p>
    </section>
  );
}