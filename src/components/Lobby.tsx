import { useMemo, useState } from "react";
import {
  Bot,
  Check,
  Copy,
  DoorOpen,
  Link2,
  LogOut,
  Play,
  Settings2,
  Share2,
  Shield,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { CATEGORY_META, PERSONAL_CATEGORIES } from "../data/cards";
import { useGameStore } from "../store/useGameStore";
import { cn } from "../lib/utils";
import { MIN_PLAYERS } from "../lib/game";
import type { Category } from "../types";
import { Button } from "./ui/button";
import { Logo } from "./Logo";
import { PlayerSeat } from "./PlayerSeat";
import { RulesModal } from "./RulesModal";
import { Badge } from "./ui/badge";

function SettingRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-bunker-700/50 py-2.5 last:border-0">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-bunker-200">{label}</div>
        {hint && <div className="mt-0.5 text-[10px] leading-relaxed text-bunker-500">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  options: Array<{ value: number; label: string }>;
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(Number(event.target.value))}
      className="h-10 rounded-lg border border-bunker-500/70 bg-bunker-900 px-2 text-base text-bunker-100 focus:border-toxic/60 focus:outline-none disabled:opacity-50 sm:h-8 sm:text-xs"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function Lobby() {
  const room = useGameStore((state) => state.room)!;
  const myId = useGameStore((state) => state.myId);
  const isHost = useGameStore((state) => state.isHost);
  const dispatch = useGameStore((state) => state.dispatch);
  const leave = useGameStore((state) => state.leave);
  const addBots = useGameStore((state) => state.addBots);
  const [copied, setCopied] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const shareLink = useMemo(() => {
    const url = new URL(window.location.href);
    url.search = `?room=${room.code}`;
    return url.toString();
  }, [room.code]);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const updateSettings = (settings: Partial<typeof room.settings>) => {
    dispatch({ type: "updateSettings", settings });
  };

  const toggleCategory = (category: Category) => {
    const current = room.settings.categories;
    if (current.includes(category) && current.length === 1) return;
    const next = current.includes(category)
      ? current.filter((item) => item !== category)
      : [...current, category];
    updateSettings({ categories: next });
  };

  const connected = room.players.filter((player) => player.connected || player.isBot).length;
  const canStart = room.players.length >= MIN_PLAYERS && isHost;

  return (
    <div className="relative min-h-dvh">
      <div className="pointer-events-none absolute inset-0 bunker-grid opacity-40" />
      <header className="relative z-10 border-b border-bunker-700/50 bg-bunker-950/60 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo compact />
            <div>
              <div className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">
                Лобби
              </div>
              <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-bunker-500">
                комната {room.code}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => setRulesOpen(true)}>
              <Shield size={14} /> <span className="hidden sm:inline">Правила</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={leave}>
              <LogOut size={14} /> <span className="hidden sm:inline">Выйти</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:px-6 lg:grid-cols-[1.25fr_.75fr]">
        <section className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-bunker-500/70 bg-bunker-850/85 shadow-card">
            <div className="hazard-stripes flex flex-wrap items-center justify-between gap-2 border-b border-bunker-600/60 px-4 py-2.5">
              <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-amber-200/80">
                room access code
              </span>
              <Badge tone="good">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-toxic" /> {connected} online
              </Badge>
            </div>
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-16 min-w-[9rem] items-center justify-center rounded-xl border border-toxic/30 bg-toxic/[0.06] px-4 font-mono text-2xl tracking-[0.22em] text-toxic glow-text">
                  {room.code}
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.16em] text-bunker-200">
                    Поделитесь кодом
                  </div>
                  <p className="mt-0.5 max-w-xs text-[11px] leading-relaxed text-bunker-400">
                    Друзья вводят код на главной или открывают ссылку. Без установки и регистрации.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => copy(room.code)}>
                  {copied ? <Check size={14} className="text-toxic" /> : <Copy size={14} />}
                  {copied ? "Скопировано" : "Код"}
                </Button>
                <Button variant="outline" size="sm" onClick={() => copy(shareLink)}>
                  <Link2 size={14} /> Ссылка
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/70">
            <div className="flex items-center justify-between border-b border-bunker-700/50 px-4 py-3">
              <div className="flex items-center gap-2">
                <Users size={15} className="text-toxic" />
                <h2 className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">
                  Выжившие
                </h2>
                <span className="font-mono text-[10px] text-bunker-500">
                  {room.players.length}/{room.settings.maxPlayers}
                </span>
              </div>
              <span className="text-[10px] uppercase tracking-[0.14em] text-bunker-500">
                {room.players.length < MIN_PLAYERS
                  ? `нужно ещё ${MIN_PLAYERS - room.players.length}`
                  : "готово к старту"}
              </span>
            </div>
            <div className="grid gap-2 p-3 sm:grid-cols-2">
              {room.players.map((player) => (
                <PlayerSeat
                  key={player.id}
                  player={player}
                  isMe={player.id === myId}
                  canKick={isHost && player.id !== myId}
                  onKick={() => dispatch({ type: "kick", playerId: player.id })}
                />
              ))}
              {Array.from({ length: Math.max(0, Math.min(4, room.settings.maxPlayers - room.players.length)) }).map(
                (_, index) => (
                  <div
                    key={`empty-${index}`}
                    className="flex min-h-[62px] items-center justify-center gap-2 rounded-xl border border-dashed border-bunker-600/50 text-[10px] uppercase tracking-[0.16em] text-bunker-600"
                  >
                    <DoorOpen size={14} /> свободное место
                  </div>
                ),
              )}
            </div>
            {isHost && (
              <div className="flex flex-wrap items-center gap-2 border-t border-bunker-700/50 px-3 py-3">
                <span className="text-[10px] uppercase tracking-[0.14em] text-bunker-500">
                  добавить ботов
                </span>
                {[1, 2, 3, 5].map((count) => (
                  <Button
                    key={count}
                    size="sm"
                    variant="outline"
                    onClick={() => addBots(count)}
                    disabled={room.players.length + count > room.settings.maxPlayers}
                  >
                    <Bot size={13} /> +{count}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/70 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Share2 size={14} className="text-amber-300" />
              <h2 className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">
                Как это работает
              </h2>
            </div>
            <div className="grid gap-2 text-[11px] leading-relaxed text-bunker-400 sm:grid-cols-3">
              <p>
                <b className="text-bunker-200">1.</b> Хост запускает партию. Каждому — 5 карт:
                профессия, здоровье, навык, багаж, факт.
              </p>
              <p>
                <b className="text-bunker-200">2.</b> По кругу раскрывайте карты. Пять раундов —
                и начинается обсуждение.
              </p>
              <p>
                <b className="text-bunker-200">3.</b> Тайное голосование. Выбывший раскрывает всё
                и становится зрителем.
              </p>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/80">
            <div className="flex items-center gap-2 border-b border-bunker-700/50 px-4 py-3">
              <Settings2 size={15} className="text-amber-300" />
              <h2 className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">
                Настройки
              </h2>
              {!isHost && <Badge className="ml-auto">только хост</Badge>}
            </div>
            <div className="px-4 py-1">
              <SettingRow label="Максимум игроков" hint="4–16, включая ботов">
                <Select
                  value={room.settings.maxPlayers}
                  onChange={(value) => updateSettings({ maxPlayers: value })}
                  disabled={!isHost}
                  options={[4, 6, 8, 10, 12, 14, 16].map((value) => ({
                    value,
                    label: String(value),
                  }))}
                />
              </SettingRow>
              <SettingRow label="Мест в бункере" hint="Сколько выживших в финале">
                <Select
                  value={room.settings.bunkerSlots || Math.max(1, Math.ceil(room.players.length / 2) - 1)}
                  onChange={(value) => updateSettings({ bunkerSlots: value })}
                  disabled={!isHost}
                  options={Array.from(
                    { length: Math.max(1, room.players.length - 1) },
                    (_, index) => index + 1,
                  ).map((value) => ({ value, label: String(value) }))}
                />
              </SettingRow>
              <SettingRow label="Обсуждение" hint="Таймер раунда">
                <Select
                  value={room.settings.discussionTimer}
                  onChange={(value) => updateSettings({ discussionTimer: value })}
                  disabled={!isHost}
                  options={[
                    { value: 60, label: "1 мин" },
                    { value: 120, label: "2 мин" },
                    { value: 180, label: "3 мин" },
                    { value: 300, label: "5 мин" },
                    { value: 600, label: "10 мин" },
                    { value: 0, label: "без лимита" },
                  ]}
                />
              </SettingRow>
              <SettingRow label="Голосование" hint="Таймер до подсчёта">
                <Select
                  value={room.settings.votingTimer}
                  onChange={(value) => updateSettings({ votingTimer: value })}
                  disabled={!isHost}
                  options={[
                    { value: 30, label: "30 сек" },
                    { value: 60, label: "1 мин" },
                    { value: 90, label: "1.5 мин" },
                    { value: 120, label: "2 мин" },
                    { value: 0, label: "без лимита" },
                  ]}
                />
              </SettingRow>
            </div>
          </div>

          <div className="rounded-2xl border border-bunker-600/70 bg-bunker-850/80 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Sparkles size={14} className="text-fuchsia-300" />
              <h2 className="font-display text-sm uppercase tracking-[0.18em] text-bunker-100">
                Категории карт
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PERSONAL_CATEGORIES.map((category) => {
                const active = room.settings.categories.includes(category);
                const meta = CATEGORY_META[category];
                return (
                  <button
                    key={category}
                    onClick={() => isHost && toggleCategory(category)}
                    disabled={!isHost}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition",
                      active
                        ? "border-toxic/40 bg-toxic/[0.08] text-toxic"
                        : "border-bunker-600/60 bg-bunker-900/50 text-bunker-500",
                      isHost && "hover:border-bunker-400",
                      !isHost && "cursor-default",
                    )}
                  >
                    {active ? <Check size={11} /> : <X size={11} />}
                    {meta.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-bunker-500">
              Каждая активная категория добавляет раунд раскрытия. Минимум одна.
            </p>
          </div>

          <div className="rounded-2xl border border-bunker-500/70 bg-bunker-850/90 p-4 shadow-card">
            {isHost ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <div className="font-display text-base uppercase tracking-wide text-bunker-100">
                      Готовы?
                    </div>
                    <p className="mt-0.5 text-[10px] text-bunker-400">
                      {room.players.length < MIN_PLAYERS
                        ? `Нужно минимум ${MIN_PLAYERS} игрока`
                        : `${room.players.length} игроков · ${room.settings.bunkerSlots || Math.max(1, Math.ceil(room.players.length / 2) - 1)} мест`}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-toxic/30 bg-toxic/10 text-toxic">
                    <Play size={18} />
                  </div>
                </div>
                <Button
                  className="w-full"
                  size="lg"
                  disabled={!canStart}
                  onClick={() => dispatch({ type: "startGame" })}
                >
                  <Play size={16} /> Начать партию
                </Button>
                {!canStart && (
                  <p className="mt-2 text-center text-[10px] text-bunker-500">
                    Пригласите друзей или добавьте ботов
                  </p>
                )}
              </>
            ) : (
              <div className="text-center">
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300">
                  <Users size={18} />
                </div>
                <div className="font-display text-sm uppercase tracking-wide text-bunker-100">
                  Ждём хоста
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-bunker-400">
                  Хост настроит комнату и запустит партию. Можно писать в чат ниже.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-bunker-600/60 bg-bunker-900/50 p-3 text-[10px] leading-relaxed text-bunker-500">
            <div className="mb-1 flex items-center gap-1.5 font-semibold uppercase tracking-[0.14em] text-bunker-300">
              <Shield size={12} /> приватность
            </div>
            Игровое соединение — P2P через WebRTC. Для рукопожатия используется публичный
            сервер Supabase Realtime, но карты, чат и голоса идут напрямую между браузерами. Хост
            хранит состояние партии у себя.
          </div>
        </aside>
      </main>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}
