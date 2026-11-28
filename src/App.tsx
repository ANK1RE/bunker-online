import { ConnectionBanner } from "./components/ConnectionBanner";
import { GameTable } from "./components/GameTable";
import { Landing } from "./components/Landing";
import { Lobby } from "./components/Lobby";
import { useGameStore } from "./store/useGameStore";

export default function App() {
  const room = useGameStore((state) => state.room);

  return (
    <>
      <ConnectionBanner />
      {!room ? <Landing /> : room.phase === "lobby" ? <Lobby /> : <GameTable />}
    </>
  );
}
