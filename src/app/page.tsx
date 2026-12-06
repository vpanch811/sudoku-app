import Header from "@/components/dashboard/Header";
import Welcome from "@/components/dashboard/Welcome";
import DailyChallenge from "@/components/dashboard/DailyChallenge";
import StatsCard from "@/components/dashboard/StatsCard";
import GameModes from "@/components/dashboard/GameModes";
import ContinuePlaying from "@/components/dashboard/ContinuePlaying";

export default function Home() {
  return (
    <main className="dashboard">
      <Header />
      <div className="dashboard-content">
        <Welcome />
        <DailyChallenge />
        <ContinuePlaying />
        <GameModes />
        <StatsCard />
      </div>
    </main>
  );
}