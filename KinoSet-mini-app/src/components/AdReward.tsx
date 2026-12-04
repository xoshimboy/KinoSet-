import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play, X, Gift, Loader2, ExternalLink } from "lucide-react";
import { listAds } from "@/lib/movies.functions";

export function AdReward({
  onReward,
  placement = "settings",
  label,
}: {
  onReward: (xp: number) => void;
  placement?: "settings" | "movie";
  label?: string;
}) {
  const { data: ads } = useQuery({ queryKey: ["ads"], queryFn: () => listAds() });
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(15);
  const [done, setDone] = useState(false);

  const list = (ads ?? []).filter(
    (a: any) => a.placement === "both" || a.placement === placement || !a.placement,
  );
  const ad = list[index % Math.max(1, list.length)];
  const seconds = ad?.duration_seconds ?? 15;
  const reward = ad?.reward_xp ?? 2;

  useEffect(() => {
    if (!open || done) return;
    if (left <= 0) {
      setDone(true);
      onReward(reward);
      return;
    }
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [open, left, done, onReward, reward]);

  function start() {
    if (list.length === 0) return;
    setIndex(Math.floor(Math.random() * list.length));
    setLeft(seconds);
    setDone(false);
    setOpen(true);
  }

  return (
    <>
      <button
        onClick={start}
        disabled={list.length === 0}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 ios-btn ios-blue text-sm disabled:opacity-40"
      >
        <Play className="h-4 w-4 fill-black" />
        {list.length === 0
          ? "Hozircha reklama yo'q"
          : (label ?? `Reklama ko'rish · +${reward} XP`)}
      </button>

      {open && ad && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="ios-card w-full max-w-sm p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Reklama · {ad.title}
              </span>
              <button
                onClick={() => setOpen(false)}
                disabled={!done}
                className="rounded-full p-1 text-muted-foreground disabled:opacity-30"
                aria-label="Yopish"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-brand-gradient">
              {ad.video_url ? (
                <video
                  src={ad.video_url}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              ) : ad.image_url ? (
                <img src={ad.image_url} alt={ad.title} className="h-full w-full object-cover" />
              ) : done ? (
                <Gift className="h-12 w-12 text-black" />
              ) : (
                <Loader2 className="h-10 w-10 animate-spin text-black/70" />
              )}
            </div>

            {ad.link_url && (
              <a
                href={ad.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-brand-blue"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Reklamani ochish
              </a>
            )}

            {done ? (
              <>
                <p className="mt-4 text-center text-sm font-bold text-foreground">
                  +{reward} XP qo'shildi — {reward} ta kino ko'rishingiz mumkin!
                </p>
                <button
                  onClick={() => setOpen(false)}
                  className="mt-4 h-11 w-full rounded-xl bg-white text-sm font-bold text-black"
                >
                  Yopish
                </button>
              </>
            ) : (
              <>
                <p className="mt-4 text-center text-sm text-muted-foreground">
                  Mukofot uchun {left} soniya kuting...
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-brand-gradient transition-all duration-1000"
                    style={{ width: `${((seconds - left) / seconds) * 100}%` }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
