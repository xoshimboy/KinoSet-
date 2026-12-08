import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Play, Star, Loader2 } from "lucide-react";
import { getPlayback, createSubscriptionInvoice } from "@/lib/subscription.functions";
import { demoUnlocked, getInitData, getTelegram, unlockDemo } from "@/hooks/use-telegram";

export function MoviePlayer({
  movieId,
  part = 0,
  poster,
  title,
}: {
  movieId: string;
  part?: number;
  poster?: string | null;
  title: string;
}) {
  const qc = useQueryClient();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = ["playback", movieId, part];

  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () =>
      getPlayback({
        data: { movieId, part, initData: getInitData(), demoUnlocked: demoUnlocked() },
      }),
    staleTime: 5 * 60_000,
  });

  async function subscribe() {
    setError(null);
    setPaying(true);
    try {
      const res = await createSubscriptionInvoice({ data: { initData: getInitData() } });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.demo) {
        unlockDemo();
        await qc.invalidateQueries({ queryKey: ["playback"] });
        return;
      }
      const tg = getTelegram();
      if (!tg?.openInvoice || !res.link) {
        setError("To'lov faqat Telegram ichida ishlaydi");
        return;
      }
      tg.openInvoice(res.link, (status) => {
        if (status === "paid") {
          setTimeout(() => qc.invalidateQueries({ queryKey: ["playback"] }), 1500);
        } else if (status === "failed") {
          setError("To'lov amalga oshmadi");
        }
      });
    } finally {
      setPaying(false);
    }
  }

  if (isLoading || !data) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-border bg-card">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Yuklanmoqda" />
      </div>
    );
  }

  if (data.status === "ok") {
    return (
      <div className="overflow-hidden rounded-2xl border border-border bg-black">
        <video
          key={data.url}
          src={data.url}
          poster={poster ?? undefined}
          controls
          playsInline
          preload="metadata"
          className="aspect-video w-full"
          aria-label={title}
        />
        {data.demo && (
          <p className="bg-card px-3 py-2 text-xs text-muted-foreground">
            Demo rejim: namuna video ko'rsatilmoqda
          </p>
        )}
      </div>
    );
  }

  if (data.status === "no-video") {
    return <p className="text-sm text-muted-foreground">Video hali qo'shilmagan</p>;
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border">
      {poster && (
        <img
          src={poster}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-md"
        />
      )}
      <div className="relative flex aspect-video w-full flex-col items-center justify-center gap-3 bg-background/60 px-6 text-center">
        <Lock className="h-7 w-7 text-gold" />
        <p className="text-balance text-base font-bold text-foreground">
          Tomosha qilish uchun obuna bo'ling
        </p>
        <p className="text-pretty text-xs text-muted-foreground">
          30 kun davomida barcha kinolar — atigi {data.price} Telegram Stars
        </p>
        {data.status === "no-telegram" ? (
          <p className="text-xs text-muted-foreground">Ilovani Telegram ichida oching</p>
        ) : (
          <button
            type="button"
            onClick={subscribe}
            disabled={paying}
            className="flex h-12 items-center gap-2 rounded-xl bg-telegram px-6 text-sm font-bold text-telegram-foreground transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : data.demo ? <Play className="h-4 w-4" /> : <Star className="h-4 w-4" />}
            {data.demo ? "Demo obunani yoqish" : `${data.price} Stars / oy`}
          </button>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
