import { DoorClosed, LogOut, RefreshCw, Skull, Trophy } from "lucide-react";
import type { RoomState } from "../types";
import { cn } from "../lib/utils";
import { CardView } from "./CardView";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";

export function EndScreen({
  room,
  myId,
  isHost,
  onRestart,
  onLeave,
}: {
  room: RoomState;
  myId: string | null;
  isHost: boolean;
  onRestart: () => void;
  onLeave: () => void;
}) {
  const winners = room.players.filter((player) => room.winnerIds.includes(player.id));
  const losers = room.players.filter((player) => !room.winnerIds.includes(player.id));
  const iWon = myId ? room.winnerIds.includes(myId) : false;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bunker-grid opacity-40" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-[700px] -translate-x-1/2 rounded-full bg-toxic/5 blur-[120px]" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Logo />
        <Button variant="ghost" size="sm" onClick={onLeave}>
          <LogOut size={14} /> Выйти
        </Button>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="animate-fade-up text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-toxic/40 bg-toxic/10 text-toxic shadow-glow">
            <DoorClosed size={28} />
          </div>
          <Badge tone="good" className="mb-3">
            <span className="h-1.5 w-1.5 rounded-full bg-toxic" /> партия завершена
          </Badge>
          <h1 className="font-display text-[clamp(2.6rem,8vw,5rem)] font-bold uppercase leading-none tracking-tight text-bunker-100">
            Бункер закрыт
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-bunker-300">
            {iWon
              ? "Вы внутри. Двери загерметизированы, воздух очищается, а снаружи всё ещё плохо. Поздравляем."
              : "Вы остались снаружи. Возможно, в следующий раз стоит врать убедительнее."}
          </p>
        </section>

        <section className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/80 p-4 text-center">
            <Trophy size={18} className="mx-auto mb-1 text-amber-300" />
            <div className="font-display text-2xl text-bunker-100">{winners.length}</div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-bunker-500">выживших</div>
          </div>
          <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/80 p-4 text-center">
            <Skull size={18} className="mx-auto mb-1 text-rose-300" />
            <div className="font-display text-2xl text-bunker-100">{losers.length}</div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-bunker-500">снаружи</div>
          </div>
          <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/80 p-4 text-center">
            <DoorClosed size={18} className="mx-auto mb-1 text-toxic" />
            <div className="font-display text-2xl text-bunker-100">{room.settings.bunkerSlots}</div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-bunker-500">мест в бункере</div>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-toxic/25 bg-toxic/[0.04] p-4">
          <h2 className="mb-3 font-display text-sm uppercase tracking-[0.2em] text-toxic">
            Выжившие
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {winners.map((player) => (
              <div
                key={player.id}
                className="rounded-xl border border-bunker-500/60 bg-bunker-900/70 p-3"
              >
                <div className="mb-2 flex items-center gap-2">
                  <Avatar avatar={player.avatar} color={player.color} size="md" />
                  <div>
                    <div className="text-sm font-semibold text-bunker-100">
                      {player.name} {player.id === myId && <span className="text-toxic">(вы)</span>}
                    </div>
                    <div className="text-[9px] uppercase tracking-[0.14em] text-bunker-500">
                      {player.isHost ? "хост · " : ""}в бункере
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {player.cards.map((card) => (
                    <CardView key={card.id} card={card} compact />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-bunker-600/70 bg-bunker-850/70 p-4">
          <h2 className="mb-3 font-display text-sm uppercase tracking-[0.2em] text-bunker-300">
            Остались снаружи
          </h2>
          <div className="space-y-2">
            {losers.map((player) => (
              <details
                key={player.id}
                className="group rounded-xl border border-bunker-600/60 bg-bunker-900/50"
              >
                <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5">
                  <Avatar avatar={player.avatar} color={player.color} size="sm" className="opacity-60 grayscale" />
                  <span className="text-sm font-medium text-bunker-200">{player.name}</span>
                  {player.id === myId && (
                    <span className="rounded bg-blood/15 px-1 text-[9px] font-bold uppercase text-rose-300">
                      вы
                    </span>
                  )}
                  <span className="ml-auto text-[9px] uppercase tracking-[0.14em] text-bunker-500">
                    {player.eliminatedRound ? `раунд ${player.eliminatedRound}` : "не вошёл"}
                  </span>
                </summary>
                <div className="grid grid-cols-2 gap-1.5 border-t border-bunker-700/50 p-2.5 sm:grid-cols-3 lg:grid-cols-5">
                  {player.cards.map((card) => (
                    <CardView key={card.id} card={card} compact />
                  ))}
                </div>
              </details>
            ))}
          </div>
        </section>

        <div className="mt-8 flex flex-col items-center justify-center gap-2 sm:flex-row">
          {isHost ? (
            <Button size="lg" onClick={onRestart}>
              <RefreshCw size={16} /> Играть снова
            </Button>
          ) : (
            <p className={cn("text-center text-xs text-bunker-400")}>
              Хост может запустить новую партию. Оставайтесь в комнате.
            </p>
          )}
          <Button size="lg" variant="outline" onClick={onLeave}>
            <LogOut size={16} /> Выйти
          </Button>
        </div>
      </main>
    </div>
  );
}
