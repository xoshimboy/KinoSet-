import { Link } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { Logo } from "./Logo";
import { useXp } from "@/hooks/use-xp";

export function Header() {
  const { xp, ready, level } = useXp();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link to="/">
          <Logo />
        </Link>
        <Link
          to="/sozlamalar"
          className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 transition-colors hover:border-gold/50"
          aria-label="XP ballaringiz"
        >
          <Zap className="h-4 w-4 fill-gold text-gold" />
          <span className="text-sm font-bold tabular-nums text-foreground">{ready ? xp : 0} XP</span>
          <span className="rounded-full bg-muted px-1.5 text-[10px] font-bold text-gold">
            LVL {ready ? level : 1}
          </span>
        </Link>
      </div>
    </header>
  );
}
