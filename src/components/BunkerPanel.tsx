import { DoorClosed, Users } from "lucide-react";
import type { BunkerCard, RoomState } from "../types";
import { cn } from "../lib/utils";
import { CategoryIcon } from "./CategoryIcon";

const toneClass = {
  good: "text-emerald-200 border-emerald-500/30 bg-emerald-500/[0.06]",
  bad: "text-rose-200 border-rose-500/30 bg-rose-500/[0.06]",
  neutral: "text-bunker-100 border-bunker-500/60 bg-bunker-700/40",
};

export function BunkerPanel({ room }: { room: RoomState }) {
  const alive = room.players.filter((player) => player.isAlive).length;
  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <DoorClosed size={15} className="text-toxic" />
          <h3 className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">
            Бункер
          </h3>
        </div>
        <span className="font-mono text-[10px] text-bunker-400">№ {room.code}</span>
      </div>

      <div className="mb-3 flex items-center gap-2 rounded-lg border border-bunker-600/60 bg-bunker-900/60 px-2.5 py-2 text-xs text-bunker-300">
        <Users size={14} className="text-amber-300" />
        <span>
          Мест: <b className="text-bunker-100">{room.settings.bunkerSlots}</b>
        </span>
        <span className="text-bunker-600">/</span>
        <span>
          Живых: <b className="text-bunker-100">{alive}</b>
        </span>
      </div>

      <div className="scrollbar-none flex-1 space-y-1.5 overflow-y-auto pr-0.5">
        {room.bunkerCards.map((card: BunkerCard) => (
          <div
            key={card.id}
            className={cn(
              "flex items-start gap-2 rounded-lg border px-2.5 py-2",
              toneClass[card.tone ?? "neutral"],
            )}
          >
            <CategoryIcon name={card.icon} size={14} className="mt-0.5 shrink-0 opacity-80" />
            <div className="min-w-0">
              <div className="text-[9px] uppercase tracking-[0.14em] opacity-60">{card.label}</div>
              <div className="text-xs font-medium leading-snug">{card.value}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
