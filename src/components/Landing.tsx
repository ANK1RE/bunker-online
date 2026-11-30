import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  DoorOpen,
  Github,
  Loader2,
  LogIn,
  Plus,
  Radiation,
  ShieldCheck,
  Sparkles,
  Users,
  Wifi,
} from "lucide-react";
import { AVATARS } from "../data/cards";
import { useGameStore } from "../store/useGameStore";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Logo } from "./Logo";
import { RulesModal } from "./RulesModal";
import { Badge } from "./ui/badge";
import { Avatar } from "./Avatar";

export function Landing() {
  const createRoom = useGameStore((state) => state.createRoom);
  const joinRoom = useGameStore((state) => state.joinRoom);
  const status = useGameStore((state) => state.status);
  const error = useGameStore((state) => state.error);

  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0].id);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get("room");
    if (room) {
      setMode("join");
      setCode(room.toUpperCase());
    }
  }, []);

  const nameValid = name.trim().length >= 2 && name.trim().length <= 16;
  const codeValid = /^[A-Z0-9]{4,6}$/.test(code.trim().toUpperCase());

  const submit = () => {
    setTouched(true);
    if (!nameValid) return;
    if (mode === "create") {
      createRoom(name.trim(), avatar);
    } else {
      if (!codeValid) return;
      joinRoom(code.trim().toUpperCase(), name.trim(), avatar);
    }
  };

  const solo = () => {
    setTouched(true);
    if (!nameValid) return;
    createRoom(name.trim(), avatar, true);
    window.setTimeout(() => {
      useGameStore.getState().dispatch({ type: "startGame" });
    }, 350);
  };

  const busy = status === "creating" || status === "joining";

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bunker-grid opacity-60" />
      <div className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-toxic/5 blur-[120px]" />
      <div className="pointer-events-none absolute -right-32 top-10 h-80 w-80 rounded-full bg-amber-500/5 blur-[100px]" />

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setRulesOpen(true)}>
            <BookOpen size={14} /> Правила
          </Button>
          <a
            href="https://github.com/ANK1RE/bunker-online"
            target="_blank"
            rel="noreferrer"
            className="hidden h-8 items-center gap-1.5 rounded-lg px-3 text-xs text-bunker-300 transition hover:bg-bunker-800 hover:text-bunker-100 sm:flex"
          >
            <Github size={14} /> GitHub
          </a>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:pt-12">
        <section className="animate-fade-up">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <Badge tone="good">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-toxic" /> realtime
            </Badge>
            <Badge tone="warn">4–16 игроков</Badge>
            <Badge>270+ карт</Badge>
          </div>

          <h1 className="font-display text-[clamp(2.75rem,13vw,6.5rem)] font-bold uppercase leading-[0.9] tracking-tight text-bunker-100 lg:text-[clamp(3rem,9vw,6.5rem)]">
            Выживи.
            <br />
            <span className="text-toxic glow-text">Или останься</span>
            <br />
            снаружи.
          </h1>

          <p className="mt-5 max-w-lg text-balance text-sm leading-relaxed text-bunker-300 sm:text-base">
            Социальная игра на выживание для компании друзей. Одна ссылка, код комнаты,
            пять карт и одно место в бункере. Договаривайтесь. Блефуйте. Голосуйте.
          </p>

          <div className="mt-7 grid max-w-lg grid-cols-3 gap-2.5">
            {[
              { icon: Users, label: "4–16", text: "игроков", short: "игроков" },
              { icon: Wifi, label: "live", text: "синхронизация", short: "по сети" },
              { icon: ShieldCheck, label: "0", text: "установок", short: "установок" },
            ].map((item) => (
              <div
                key={item.label}
                className="min-w-0 rounded-xl border border-bunker-600/60 bg-bunker-850/50 px-2.5 py-2.5 sm:px-3"
              >
                <item.icon size={15} className="mb-1 text-toxic" />
                <div className="font-display text-lg uppercase text-bunker-100">{item.label}</div>
                <div className="text-[9px] uppercase tracking-[0.04em] text-bunker-400 sm:text-[10px] sm:tracking-[0.12em]">
                  <span className="sm:hidden">{item.short}</span>
                  <span className="hidden sm:inline">{item.text}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3 text-xs text-bunker-400">
            <span className="flex items-center gap-1.5">
              <Radiation size={13} className="text-amber-300" /> Сценарий: катастрофа
            </span>
            <span className="hidden h-3 w-px bg-bunker-600 sm:block" />
            <span>Партия 20–40 минут</span>
            <span className="hidden h-3 w-px bg-bunker-600 sm:block" />
            <span>Без регистрации</span>
          </div>
        </section>

        <section className="animate-fade-up [animation-delay:120ms]">
          <div className="relative overflow-hidden rounded-2xl border border-bunker-500/70 bg-bunker-850/90 shadow-card backdrop-blur">
            <div className="hazard-stripes flex items-center justify-between border-b border-bunker-600/60 px-4 py-2">
              <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-amber-200/80">
                access terminal
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-bunker-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-toxic" /> online
              </span>
            </div>

            <div className="p-4 sm:p-5">
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-bunker-600/60 bg-bunker-900/70 p-1">
                <button
                  onClick={() => setMode("create")}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition",
                    mode === "create"
                      ? "bg-toxic text-bunker-950"
                      : "text-bunker-300 hover:text-bunker-100",
                  )}
                >
                  <Plus size={14} /> Создать
                </button>
                <button
                  onClick={() => setMode("join")}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition",
                    mode === "join"
                      ? "bg-toxic text-bunker-950"
                      : "text-bunker-300 hover:text-bunker-100",
                  )}
                >
                  <LogIn size={14} /> Войти
                </button>
              </div>

              <div className="space-y-3.5">
                {mode === "join" && (
                  <Input
                    label="Код комнаты"
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase().slice(0, 6))}
                    placeholder="K7F2QX"
                    icon={<DoorOpen size={15} />}
                    maxLength={6}
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    className="font-mono text-lg tracking-[0.35em]"
                    error={touched && !codeValid ? "Введите 4–6 символов кода" : undefined}
                  />
                )}

                <Input
                  label="Ваш позывной"
                  value={name}
                  onChange={(event) => setName(event.target.value.slice(0, 16))}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      submit();
                    }
                  }}
                  placeholder="Например, Пепел"
                  icon={<Radiation size={15} />}
                  maxLength={16}
                  autoComplete="nickname"
                  enterKeyHint="go"
                  error={touched && !nameValid ? "Ник: от 2 до 16 символов" : undefined}
                />

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-bunker-300">
                      Аватар
                    </span>
                    <span className="text-[10px] text-bunker-500">выберите знак</span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 sm:gap-1">
                    {AVATARS.slice(0, 16).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        title={item.label}
                        onClick={() => setAvatar(item.id)}
                        className={cn(
                          "flex h-11 items-center justify-center rounded-lg border transition sm:h-8",
                          avatar === item.id
                            ? "border-toxic/70 bg-toxic/10 shadow-glow"
                            : "border-bunker-600/60 bg-bunker-900/60 hover:border-bunker-400",
                        )}
                      >
                        <Avatar avatar={item.id} size="xs" active={avatar === item.id} />
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  loading={busy}
                  onClick={submit}
                  disabled={!nameValid || (mode === "join" && !codeValid)}
                >
                  {mode === "create" ? (
                    <>
                      Создать комнату <ArrowRight size={16} />
                    </>
                  ) : (
                    <>
                      Подключиться <LogIn size={16} />
                    </>
                  )}
                </Button>

                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-bunker-600/60" />
                  <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-bunker-500">
                    или
                  </span>
                  <span className="h-px flex-1 bg-bunker-600/60" />
                </div>

                <Button variant="outline" className="w-full" onClick={solo} disabled={busy || !nameValid}>
                  <Sparkles size={15} className="text-amber-300" />
                  Соло-демо с ботами
                </Button>

                {error && (
                  <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {error}
                  </p>
                )}

                <p className="text-center text-[10px] leading-relaxed text-bunker-500">
                  Создавая комнату, вы становитесь хостом. Ссылку и код можно передать друзьям.
                  <br />
                  Рукопожатие идёт через Supabase Realtime, игровые данные — напрямую между браузерами.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between px-1 text-[10px] text-bunker-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={12} /> P2P WebRTC · Supabase Realtime
            </span>
            <span>v1.0 · RU</span>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-bunker-700/50 px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-[10px] uppercase tracking-[0.16em] text-bunker-500">
          <span>Bunker Online · social survival protocol</span>
          <span className="flex items-center gap-3">
            <button onClick={() => setRulesOpen(true)} className="hover:text-bunker-200">
              правила
            </button>
            <span>·</span>
            <span>сделано для друзей</span>
          </span>
        </div>
      </footer>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {busy && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-bunker-950/70 backdrop-blur-sm">
          <div className="flex items-center gap-3 rounded-xl border border-bunker-500/60 bg-bunker-850 px-5 py-4 text-sm text-bunker-200">
            <Loader2 size={18} className="animate-spin text-toxic" />
            {status === "creating" ? "Открываем бункер…" : "Подключаемся к комнате…"}
          </div>
        </div>
      )}
    </div>
  );
}
