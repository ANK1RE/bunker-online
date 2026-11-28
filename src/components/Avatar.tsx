import {
  Anchor,
  Biohazard,
  Bird,
  Bot,
  Bug,
  Compass,
  Crosshair,
  Dog,
  Flame,
  FlaskConical,
  Ghost,
  Glasses,
  HardHat,
  KeyRound,
  Radiation,
  Rat,
  Satellite,
  Shield,
  Skull,
  Snowflake,
  Squirrel,
  Stethoscope,
  Swords,
  Tent,
  Tornado,
  UserRound,
  Worm,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { AVATARS } from "../data/cards";
import { cn } from "../lib/utils";

const AVATAR_ICONS: Record<string, LucideIcon> = {
  radiation: Radiation,
  biohazard: Biohazard,
  skull: Skull,
  flame: Flame,
  snowflake: Snowflake,
  tornado: Tornado,
  glasses: Glasses,
  hardhat: HardHat,
  wrench: Wrench,
  stethoscope: Stethoscope,
  flask: FlaskConical,
  satellite: Satellite,
  crosshair: Crosshair,
  key: KeyRound,
  rat: Rat,
  squirrel: Squirrel,
  dog: Dog,
  bird: Bird,
  worm: Worm,
  bug: Bug,
  ghost: Ghost,
  bot: Bot,
  sword: Swords,
  shield: Shield,
  anchor: Anchor,
  compass: Compass,
  tent: Tent,
  user: UserRound,
};

const SIZES = {
  xs: { box: "h-7 w-7 rounded-md", icon: 13 },
  sm: { box: "h-8 w-8 rounded-lg", icon: 15 },
  md: { box: "h-10 w-10 rounded-lg", icon: 18 },
  lg: { box: "h-12 w-12 rounded-xl", icon: 22 },
  xl: { box: "h-16 w-16 rounded-2xl", icon: 28 },
};

export function Avatar({
  avatar,
  color,
  size = "md",
  className,
  active = false,
  title,
}: {
  avatar: string;
  color?: string;
  size?: keyof typeof SIZES;
  className?: string;
  active?: boolean;
  title?: string;
}) {
  const def = AVATARS.find((item) => item.id === avatar);
  const Icon = AVATAR_ICONS[def?.icon ?? "user"] ?? UserRound;
  const tint = color ?? def?.color ?? "#a78bfa";
  const sizing = SIZES[size];

  return (
    <span
      title={title ?? def?.label}
      aria-label={title ?? def?.label}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden border transition-colors",
        sizing.box,
        className,
      )}
      style={{
        color: tint,
        backgroundColor: `${tint}12`,
        borderColor: active ? `${tint}cc` : `${tint}45`,
        boxShadow: active ? `0 0 22px ${tint}2e, inset 0 0 14px ${tint}12` : `inset 0 1px 0 rgba(255,255,255,.05)`,
      }}
    >
      <span
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(circle at 30% 0%, ${tint}22, transparent 62%)`,
        }}
      />
      <Icon size={sizing.icon} strokeWidth={1.7} className="relative" />
    </span>
  );
}
