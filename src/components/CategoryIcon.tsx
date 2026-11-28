import {
  Backpack,
  Biohazard,
  BriefcaseBusiness,
  Cross,
  Droplets,
  HeartPulse,
  Puzzle,
  Radio,
  Ruler,
  Shield,
  Sparkles,
  Wheat,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  briefcase: BriefcaseBusiness,
  heart: HeartPulse,
  puzzle: Puzzle,
  backpack: Backpack,
  sparkles: Sparkles,
  ruler: Ruler,
  wheat: Wheat,
  droplets: Droplets,
  cross: Cross,
  zap: Zap,
  radio: Radio,
  shield: Shield,
  biohazard: Biohazard,
};

export function CategoryIcon({
  name,
  size = 16,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon size={size} className={className} strokeWidth={1.8} />;
}
