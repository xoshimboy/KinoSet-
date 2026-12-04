import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Film, Search, Settings, Shapes } from "lucide-react";
import { useI18n, type Key } from "@/lib/i18n";

const items = [
  { to: "/", icon: Home, key: "nav_home" },
  { to: "/kinolar", icon: Film, key: "nav_movies" },
  { to: "/janrlar", icon: Shapes, key: "nav_genres" },
  { to: "/qidirish", icon: Search, key: "nav_search" },
  { to: "/sozlamalar", icon: Settings, key: "nav_settings" },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useI18n();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),12px)]">
      <nav
        className="pointer-events-auto w-full max-w-md rounded-[28px] border border-white/25 bg-white/12 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.6)]"
        style={{
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
        }}
      >
        <ul className="flex items-stretch px-1.5 py-0.5">
          {items.map(({ to, icon: Icon, key }) => {
            const active = pathname === to;
            return (
              <li key={to} className="min-w-0 flex-1">
                <Link
                  to={to}
                  className={`group flex w-full flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold tracking-wide whitespace-nowrap transition-colors ${
                    active ? "text-white" : "text-white/50 hover:text-white/80"
                  }`}
                >
                  <span
                    className="flex h-8 w-full max-w-14 items-center justify-center rounded-full transition-all duration-300"
                    style={
                      active
                        ? {
                            background: "color-mix(in oklab, white 22%, transparent)",
                            boxShadow: "0 4px 16px color-mix(in oklab, white 22%, transparent)",
                          }
                        : undefined
                    }
                  >
                    <Icon
                      className="h-[18px] w-[18px] shrink-0"
                      strokeWidth={active ? 2.4 : 2}
                    />
                  </span>
                  <span className="truncate">{t(key as Key)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
