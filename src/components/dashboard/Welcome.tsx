"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthContext";

export default function Welcome() {
  const [greeting, setGreeting] = useState("Hello");
  const { displayName } = useAuth();

  useEffect(() => {
    function updateGreeting() {
      const hour = new Date().getHours();

      if (hour >= 5 && hour < 12) {
        setGreeting("Good morning");
      } else if (hour >= 12 && hour < 17) {
        setGreeting("Good afternoon");
      } else if (hour >= 17 && hour < 22) {
        setGreeting("Good evening");
      } else {
        setGreeting("Hello Moonchild");
      }
    }

    updateGreeting();

    const interval = setInterval(updateGreeting, 60000);

    return () => clearInterval(interval);
  }, []);

  return (
    <section className="welcome">
      <div>
        <p className="eyebrow">YOUR DAILY MOMENT OF CALM</p>

        <h1>
          {greeting}
          {displayName ? `, ${displayName}` : ""}
        </h1>

        <p className="welcome-subtitle">
          A little focus goes a long way. Ready for today&apos;s puzzle?
        </p>
      </div>

      <div className="welcome-decoration">✳</div>
    </section>
  );
}