import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronRight,
  DoorClosed,
  Eye,
  LogOut,
  MessageSquare,
  Play,
  Skull,
  SkipForward,
  Timer,
  Users,
  Vote,
  X,
} from "lucide-react";
import type { Phase, RoomState } from "../types";
import { useGameStore } from "../store/useGameStore";
import { currentPlayer } from "../lib/game";
import { cn, formatTime } from "../lib/utils";
import { useCountdown } from "../lib/useCountdown";
import { Avatar } from "./Avatar";
import { BunkerPanel } from "./BunkerPanel";
import { CardView } from "./CardView";
import { Chat } from "./Chat";
import { EndScreen } from "./EndScreen";
import { Logo } from "./Logo";
import { PlayerSeat } from "./PlayerSeat";
import { RulesModal } from "./RulesModal";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

const PHASES: Array<{ key: Phase; label: string; short: string }> = [
  { key: "lobby", label: "Лобби", short: "ЛОББИ" },
  { key: "dealing", label: "Раздача", short: "РАЗДАЧА" },
  { key: "reveal", label: "Раскрытие", short: "КАРТЫ" },
  { key: "discussion", label: "Обсуждение", short: "ЧАТ" },
  { key: "voting", label: "Голосование", short: "ГОЛОС" },
  { key: "elimination", label: "Изгнание", short: "ИТОГ" },
  { key: "end", label: "Финал", short: "ФИНАЛ" },
];

const PHASE_HINT: Record<Phase, string> = {
  lobby: "Комната открыта",
  dealing: "Сервер раздаёт карты. Никому не показывайте экран.",
  reveal: "По кругу раскрывайте по одной карте. Всего пять раундов.",
  discussion: "Докажите, что вы нужны бункеру. Слушайте и ловите противоречия.",
  voting: "Тайное голосование. Выберите, кто покинет бункер.",
  elimination: "Голоса подсчитаны. Выбывший раскрывает все карты.",
  end: "Двери закрыты. Партия завершена.",
};

function TimerBadge({ endsAt }: { endsAt: number | null }) {
  const seconds = useCountdown(endsAt);
  if (seconds === null) return null;
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-sm",
        seconds <= 10
          ? "animate-pulse-soft border-rose-500/50 bg-rose-500/10 text-rose-200"
          : "border-amber-500/30 bg-amber-500/[0.06] text-amber-200",
      )}
    >
      <Timer size={14} />
      {formatTime(seconds)}
    </div>
  );
}

function PhaseStepper({ phase }: { phase: Phase }) {
  const currentIndex = PHASES.findIndex((item) => item.key === phase);
  return (
    <div className="scrollbar-none flex items-center gap-1 overflow-x-auto rounded-xl border border-bunker-600/60 bg-bunker-900/60 p-1">
      {PHASES.map((item, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <div key={item.key} className="flex shrink-0 items-center gap-1">
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] transition",
                active && "bg-toxic text-bunker-950",
                done && "text-toxic/80",
                !active && !done && "text-bunker-500",
              )}
            >
              {done ? <Check size={10} /> : <span className="font-mono">{index + 1}</span>}
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.short}</span>
            </div>
            {index < PHASES.length - 1 && <ChevronRight size={10} className="text-bunker-600" />}
          </div>
        );
      })}
    </div>
  );
}

function VoteBars({ room }: { room: RoomState }) {
  const result = room.lastVoteResult;
  if (!result) return null;
  const max = Math.max(1, ...result.tally.map((entry) => entry.votes));
  return (
    <div className="space-y-1.5">
      {result.tally.map((entry) => {
        const player = room.players.find((item) => item.id === entry.playerId);
        if (!player) return null;
        const eliminated = result.eliminatedId === entry.playerId;
        return (
          <div key={entry.playerId} className="flex items-center gap-2">
            <span className="w-24 truncate text-xs text-bunker-300">{player.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-bunker-700">
              <div
                className={cn("h-full rounded-full", eliminated ? "bg-blood" : "bg-bunker-400")}
                style={{ width: `${(entry.votes / max) * 100}%` }}
              />
            </div>
            <span
              className={cn(
                "w-5 text-right font-mono text-xs",
                eliminated ? "text-rose-300" : "text-bunker-400",
              )}
            >
              {entry.votes}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function GameTable() {
  const room = useGameStore((state) => state.room)!;
  const myId = useGameStore((state) => state.myId);
  const isHost = useGameStore((state) => state.isHost);
  const dispatch = useGameStore((state) => state.dispatch);
  const sendChat = useGameStore((state) => state.sendChat);
  const leave = useGameStore((state) => state.leave);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"table" | "chat">("table");
  // На узких экранах стол и чат живут на двух вкладках: в режиме чата
  // колонка растягивается на всё свободное место под шапкой.
  const chatView = mobileTab === "chat";

  const me = room.players.find((player) => player.id === myId);
  const current = currentPlayer(room);
  const alive = room.players.filter((player) => player.isAlive);
  const isMyTurn = current?.id === myId;
  const hasVoted = myId ? room.votesCast.includes(myId) : false;
  const revealProgress = room.turnOrder.length
    ? `${Math.min(room.turnIndex + 1, room.turnOrder.length)}/${room.turnOrder.length}`
    : "—";
  const phaseIndex = PHASES.findIndex((item) => item.key === room.phase);
  const selected = me?.cards.find((card) => card.id === selectedCard);

  const targetPlayers = useMemo(() => {
    if (room.phase !== "voting") return [];
    if (room.tieCandidates) {
      return alive.filter((player) => room.tieCandidates?.includes(player.id));
    }
    return alive;
  }, [room.phase, room.tieCandidates, alive]);

  if (room.phase === "end") {
    return (
      <EndScreen
        room={room}
        myId={myId}
        isHost={isHost}
        onRestart={() => dispatch({ type: "restart" })}
        onLeave={leave}
      />
    );
  }

  const revealCard = () => {
    if (!selectedCard) return;
    dispatch({ type: "reveal", cardId: selectedCard });
    setSelectedCard(null);
  };

  const castVote = (targetId: string) => {
    dispatch({ type: "castVote", targetId });
  };

  const chatPanel = (
    <Chat
      messages={room.chat}
      myId={myId}
      onSend={sendChat}
      className={cn("h-full", chatView && "min-h-0 flex-1 lg:h-full")}
      disabled={!me}
    />
  );

  return (
    <div
      className={cn(
        "relative min-h-dvh",
        chatView && "flex h-dvh flex-col lg:block lg:h-auto",
      )}
    >
      <div className="pointer-events-none absolute inset-0 bunker-grid opacity-30" />

      <header className="sticky top-0 z-30 shrink-0 border-b border-bunker-700/60 bg-bunker-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Logo compact />
            <div className="hidden sm:block">
              <div className="font-display text-xs uppercase tracking-[0.2em] text-bunker-200">
                Комната {room.code}
              </div>
              <div className="font-mono text-[8px] uppercase tracking-[0.18em] text-bunker-500">
                {PHASE_HINT[room.phase]}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Badge tone="info" className="hidden sm:inline-flex">
              раунд {room.round}
            </Badge>
            <TimerBadge endsAt={room.phaseEndsAt} />
            <Button variant="ghost" size="sm" onClick={() => setRulesOpen(true)}>
              <BookOpen size={14} /> <span className="hidden sm:inline">Правила</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={leave}>
              <LogOut size={14} /> <span className="hidden sm:inline">Выйти</span>
            </Button>
          </div>
        </div>
      </header>

      <main
        className={cn(
          "relative z-10 mx-auto max-w-[1500px] px-3 py-3 sm:px-5",
          chatView && "flex min-h-0 flex-1 flex-col lg:block",
        )}
      >
        <div className={cn("mb-3", chatView && "hidden lg:block")}>
          <PhaseStepper phase={room.phase} />
        </div>

        <div className="mb-3 flex shrink-0 items-center gap-1 rounded-xl border border-bunker-600/60 bg-bunker-900/60 p-1 lg:hidden">
          <button
            onClick={() => setMobileTab("table")}
            className={cn(
              "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider transition",
              mobileTab === "table" ? "bg-toxic text-bunker-950" : "text-bunker-300",
            )}
          >
            <Users size={13} /> Стол
          </button>
          <button
            onClick={() => setMobileTab("chat")}
            className={cn(
              "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-wider transition",
              mobileTab === "chat" ? "bg-toxic text-bunker-950" : "text-bunker-300",
            )}
          >
            <MessageSquare size={13} /> Связь
            {room.chat.length > 0 && (
              <span className="rounded bg-bunker-950/20 px-1 font-mono text-[9px]">
                {room.chat.length}
              </span>
            )}
          </button>
        </div>

        <div
          className={cn(
            "grid gap-3 lg:grid-cols-[250px_minmax(0,1fr)_330px]",
            chatView && "min-h-0 flex-1 lg:block",
          )}
        >
          <aside className="hidden lg:block">
            <div className="sticky top-[72px] rounded-2xl border border-bunker-600/70 bg-bunker-850/70 p-3.5">
              <BunkerPanel room={room} />
            </div>
          </aside>

          <section className={cn("min-w-0 space-y-3", mobileTab === "chat" && "hidden lg:block")}>
            <details className="rounded-2xl border border-bunker-600/70 bg-bunker-850/70 p-3 lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-bunker-200">
                <span className="flex items-center gap-1.5">
                  <DoorClosed size={14} className="text-toxic" /> Бункер · {room.code}
                </span>
                <span className="font-mono text-[10px] text-bunker-500">
                  {alive.length} живых / {room.settings.bunkerSlots} мест
                </span>
              </summary>
              <div className="mt-3 border-t border-bunker-700/50 pt-3">
                <BunkerPanel room={room} />
              </div>
            </details>

            <div className="overflow-hidden rounded-2xl border border-bunker-500/70 bg-bunker-850/80 shadow-card">
              <div className="hazard-stripes flex flex-wrap items-center justify-between gap-2 border-b border-bunker-600/60 px-4 py-2">
                <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-amber-200/80">
                  фаза {phaseIndex + 1}/{PHASES.length} · {PHASES[phaseIndex]?.label}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-bunker-400">
                  живых {alive.length} · мест {room.settings.bunkerSlots}
                </span>
              </div>

              <div className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl uppercase leading-none tracking-wide text-bunker-100">
                      {PHASES[phaseIndex]?.label}
                    </h1>
                    <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-bunker-400">
                      {PHASE_HINT[room.phase]}
                    </p>
                  </div>
                  {room.phase === "reveal" && (
                    <div className="flex items-center gap-2 rounded-lg border border-bunker-600/60 bg-bunker-900/60 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.12em] text-bunker-300">
                      <Eye size={12} className="text-toxic" />
                      раунд {room.revealRound}/{room.settings.categories.length} · ход {revealProgress}
                    </div>
                  )}
                </div>

                {room.phase === "dealing" && (
                  <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-bunker-500/60 bg-bunker-900/40 py-10">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-toxic/30 bg-toxic/10 text-toxic">
                      <Timer size={24} className="animate-pulse" />
                    </div>
                    <div className="font-display text-lg uppercase tracking-wider text-bunker-100">
                      Раздача карт
                    </div>
                    <p className="mt-1 text-xs text-bunker-400">
                      Каждому — 5 личных карт и общий бункер. Приготовьтесь.
                    </p>
                  </div>
                )}

                {room.phase === "reveal" && (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-bunker-600/60 bg-bunker-900/50 px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        {current ? (
                          <Avatar
                            avatar={current.avatar}
                            color={current.color}
                            size="sm"
                            active={isMyTurn}
                          />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-bunker-500/50 bg-bunker-800 text-bunker-500">
                            —
                          </span>
                        )}
                        <div>
                          <div className="text-xs font-semibold text-bunker-100">
                            {isMyTurn ? "Ваш ход" : `Ход: ${current?.name ?? "—"}`}
                          </div>
                          <div className="text-[10px] text-bunker-500">
                            {isMyTurn
                              ? "Выберите одну карту, чтобы раскрыть её всем."
                              : "Подождите, пока игрок раскроет карту."}
                          </div>
                        </div>
                      </div>
                      {isHost && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => dispatch({ type: "skipReveal" })}
                          disabled={!current}
                        >
                          <SkipForward size={13} /> Пропустить
                        </Button>
                      )}
                    </div>

                    {isMyTurn && (
                      <div className="rounded-xl border border-toxic/25 bg-toxic/[0.04] p-3">
                        <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-toxic">
                          Ваша карта на раскрытие
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                          {me?.cards.map((card) => (
                            <CardView
                              key={card.id}
                              card={card}
                              compact
                              selectable={!card.revealed}
                              selected={selectedCard === card.id}
                              onClick={() => setSelectedCard(card.id)}
                            />
                          ))}
                        </div>
                        <Button
                          className="mt-2 w-full"
                          size="sm"
                          disabled={!selected}
                          onClick={revealCard}
                        >
                          <Eye size={14} />
                          {selected ? `Раскрыть: ${selected.value}` : "Выберите карту"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {room.phase === "discussion" && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-bunker-600/60 bg-bunker-900/50 p-3">
                    <div className="flex items-center gap-2 text-xs text-bunker-300">
                      <MessageSquare size={15} className="text-amber-300" />
                      Обсуждайте в чате. Хост перейдёт к голосованию, когда все выскажутся.
                    </div>
                    {isHost ? (
                      <Button size="sm" onClick={() => dispatch({ type: "startVoting" })}>
                        <Vote size={14} /> К голосованию
                      </Button>
                    ) : (
                      <Badge tone="warn">ждём хоста</Badge>
                    )}
                  </div>
                )}

                {room.phase === "voting" && (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-bunker-600/60 bg-bunker-900/50 px-3 py-2.5">
                      <div className="flex items-center gap-2 text-xs text-bunker-300">
                        <Vote size={15} className="text-fuchsia-300" />
                        {room.runoff ? "Повторное голосование: только кандидаты" : "Тайное голосование"}
                        <span className="font-mono text-[10px] text-bunker-500">
                          {room.votesCast.length}/{alive.length}
                        </span>
                      </div>
                      {isHost && (
                        <Button size="sm" variant="outline" onClick={() => dispatch({ type: "finishVoting" })}>
                          Подсчитать
                        </Button>
                      )}
                    </div>

                    {!me?.isAlive ? (
                      <div className="rounded-xl border border-bunker-600/60 bg-bunker-900/50 p-4 text-center text-xs text-bunker-400">
                        Вы наблюдаете. Голосуют только живые.
                      </div>
                    ) : hasVoted ? (
                      <div className="flex flex-col items-center justify-center rounded-xl border border-toxic/25 bg-toxic/[0.04] py-8 text-center">
                        <Check size={24} className="mb-2 text-toxic" />
                        <div className="font-display text-base uppercase tracking-wide text-bunker-100">
                          Голос принят
                        </div>
                        <p className="mt-1 text-xs text-bunker-400">
                          Ждём остальных: {room.votesCast.length}/{alive.length}
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                        {targetPlayers.map((player) => {
                          const disabled = player.id === myId;
                          return (
                            <button
                              key={player.id}
                              disabled={disabled}
                              onClick={() => castVote(player.id)}
                              className={cn(
                                "flex items-center gap-2 rounded-xl border border-bunker-600/70 bg-bunker-900/60 p-2.5 text-left transition",
                                !disabled && "hover:border-blood/60 hover:bg-blood/[0.06]",
                                disabled && "cursor-not-allowed opacity-40",
                              )}
                            >
                              <Avatar avatar={player.avatar} color={player.color} size="sm" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-semibold text-bunker-100">
                                  {player.name}
                                </span>
                                <span className="block text-[9px] uppercase tracking-[0.12em] text-bunker-500">
                                  {player.id === myId ? "это вы" : "изгнать"}
                                </span>
                              </span>
                              {!disabled && <X size={13} className="text-bunker-500" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {room.phase === "elimination" && (
                  <div className="mt-4 space-y-3">
                    <div className="rounded-xl border border-blood/30 bg-blood/[0.06] p-3">
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200">
                        <Skull size={15} /> Результат голосования
                        {room.lastVoteResult?.randomTiebreak && (
                          <Badge tone="warn">ничья · случайный выбор</Badge>
                        )}
                      </div>
                      <VoteBars room={room} />
                    </div>
                    {room.lastVoteResult?.eliminatedId && (
                      <div className="rounded-xl border border-bunker-600/60 bg-bunker-900/50 p-3">
                        <div className="mb-2 flex items-center gap-2">
                          {(() => {
                            const eliminated = room.players.find(
                              (player) => player.id === room.lastVoteResult?.eliminatedId,
                            );
                            return eliminated ? (
                              <>
                                <Avatar
                                  avatar={eliminated.avatar}
                                  color={eliminated.color}
                                  size="md"
                                  className="grayscale opacity-70"
                                />
                                <div>
                                  <div className="text-sm font-semibold text-bunker-100">
                                    {eliminated.name} покидает бункер
                                  </div>
                                  <div className="text-[10px] uppercase tracking-[0.12em] text-bunker-500">
                                    все карты раскрыты
                                  </div>
                                </div>
                              </>
                            ) : null;
                          })()}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                          {room.players
                            .find((player) => player.id === room.lastVoteResult?.eliminatedId)
                            ?.cards.map((card) => (
                              <CardView key={card.id} card={card} compact />
                            ))}
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] text-bunker-500">
                        Следующий раунд начнётся автоматически. Хост может ускорить.
                      </p>
                      {isHost && (
                        <Button size="sm" onClick={() => dispatch({ type: "finishElimination" })}>
                          <Play size={13} /> Дальше
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/80 p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users size={14} className="text-toxic" />
                  <h2 className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">
                    Выжившие
                  </h2>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-bunker-500">
                  {alive.length} в игре · {room.players.length - alive.length} снаружи
                </span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                {room.players.map((player) => (
                  <PlayerSeat
                    key={player.id}
                    player={player}
                    isMe={player.id === myId}
                    isCurrent={current?.id === player.id}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/80 p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye size={14} className="text-toxic" />
                  <h2 className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">
                    Ваши карты
                  </h2>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-bunker-500">
                  {me?.cards.filter((card) => card.revealed).length ?? 0}/5 раскрыто
                </span>
              </div>
              {me?.isAlive === false && (
                <div className="mb-2 rounded-lg border border-bunker-600/60 bg-bunker-900/60 px-3 py-2 text-[10px] text-bunker-400">
                  Вы наблюдаете. Ваши карты раскрыты для всех.
                </div>
              )}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
                {me?.cards.map((card) => (
                  <CardView
                    key={card.id}
                    card={card}
                    compact
                    selectable={room.phase === "reveal" && isMyTurn && !card.revealed}
                    selected={selectedCard === card.id}
                    onClick={() => setSelectedCard(card.id)}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-bunker-600/60 bg-bunker-900/40 p-3 text-[10px] leading-relaxed text-bunker-500">
              <div className="mb-1 flex items-center gap-1.5 font-semibold uppercase tracking-[0.14em] text-bunker-300">
                <AlertTriangle size={12} className="text-amber-300" /> как победить
              </div>
              Когда живых станет не больше, чем мест в бункере, игра закончится. Выжившие победят.
              Выбывшие раскрывают все карты и остаются зрителями.
            </div>
          </section>

          <aside
            className={cn(
              "min-w-0",
              mobileTab === "table" && "hidden lg:block",
              chatView && "flex min-h-0 flex-col lg:block",
            )}
          >
            <div
              className={cn(
                "rounded-2xl border border-bunker-600/70 bg-bunker-850/70 p-3.5",
                chatView
                  ? "flex min-h-0 flex-1 flex-col border-0 bg-transparent p-2 lg:sticky lg:top-[72px] lg:block lg:h-[calc(100vh-92px)] lg:min-h-[420px] lg:border lg:bg-bunker-850/70 lg:p-3.5"
                  : "sticky top-[72px] h-[calc(100vh-92px)] min-h-[420px]",
              )}
            >
              {chatPanel}
            </div>
          </aside>
        </div>
      </main>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}
