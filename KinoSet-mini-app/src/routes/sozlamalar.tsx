import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Zap,
  Send,
  Trash2,
  Info,
  Clock,
  Tv,
  Share2,
  Film,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useXp } from "@/hooks/use-xp";
import { useHistory } from "@/hooks/use-history";
import { AdReward } from "@/components/AdReward";
import { getBotUsername } from "@/lib/movies.functions";
import { redeemPromo } from "@/lib/promo.functions";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useI18n, LANGS } from "@/lib/i18n";
import { AdBanner } from "@/components/AdBanner";

function deviceId() {
  const k = "tasvr_device";
  let v = window.localStorage.getItem(k);
  if (!v) {
    v = Math.random().toString(36).slice(2) + Date.now().toString(36);
    window.localStorage.setItem(k, v);
  }
  return v;
}

function PromoCard({ onReward }: { onReward: (xp: number) => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const m = useMutation({
    mutationFn: (c: string) => redeemPromo({ data: { code: c, deviceId: deviceId() } }),
    onSuccess: (r) => {
      if (r.ok) {
        onReward(r.movies + r.xp);
        setMsg({ ok: true, text: `🎁 +${r.movies + r.xp} ta kino qo'shildi!` });
        setCode("");
      } else setMsg({ ok: false, text: r.error });
    },
  });

  return (
    <section className="ios-card mt-4 p-5">
      <h2 className="text-base font-bold">🎟 Promokod</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Promokodni kiriting — bepul kino ko'rish imkoniyati qo'shiladi.
      </p>
      <div className="mt-3 flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="KINO2026"
          className="h-11 flex-1 rounded-xl border border-white/12 bg-white/5 px-3 text-sm font-bold tracking-widest outline-none focus:border-gold"
        />
        <button
          onClick={() => code.trim() && m.mutate(code.trim())}
          disabled={m.isPending}
          className="ios-btn ios-green h-11 px-4 text-sm disabled:opacity-50"
        >
          Faollashtirish
        </button>
      </div>
      {msg && (
        <p className={`mt-2 text-xs font-semibold ${msg.ok ? "text-brand-blue" : "text-destructive"}`}>
          {msg.text}
        </p>
      )}
    </section>
  );
}

export const Route = createFileRoute("/sozlamalar")({
  head: () => ({
    meta: [
      { title: "Sozlamalar — KinoSet" },
      {
        name: "description",
        content: "Til, XP ballari va kino ko'rish tarixi — KinoSet sozlamalari.",
      },
      { property: "og:title", content: "Sozlamalar — KinoSet" },
      { property: "og:description", content: "Til, XP va kino tarixi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { xp, level, reset, ready, awardAd, ads } = useXp();
  const { items: history, clear: clearHistory } = useHistory();
  const { data: bot } = useQuery({ queryKey: ["botUsername"], queryFn: () => getBotUsername() });
  const botLink = `https://t.me/${bot?.username ?? "KinoSet_bot"}`;
  const progress = ready ? xp % 10 : 0;
  const { t, lang, setLang } = useI18n();

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 pb-32">
      <h1 className="font-display text-3xl tracking-wide text-foreground">{t("settings")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t("settings_sub")}</p>

      {/* Til tanlash */}
      <section className="ios-card mt-5 p-4">
        <h2 className="text-sm font-bold">🌐 {t("language")}</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              className={`h-11 rounded-xl border text-sm font-bold transition-colors ${
                lang === l.code
                  ? "border-foreground bg-foreground text-background"
                  : "border-white/12 bg-white/5 text-foreground/80"
              }`}
            >
              {l.flag} {l.label}
            </button>
          ))}
        </div>
      </section>

      {/* XP */}
      <section className="ios-card mt-4 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
            <Zap className="h-5 w-5 fill-gold text-gold" />
          </div>
          <div>
            <p className="font-display text-2xl leading-none text-foreground tabular-nums">
              {ready ? xp : 0} XP · LVL {ready ? level : 1}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Har bir kino uchun +1 XP
            </p>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-gold" style={{ width: `${progress * 10}%` }} />
        </div>
      </section>

      {/* Reklama ko'rib XP olish */}
      <section className="ios-card mt-4 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10">
            <Tv className="h-5 w-5 text-foreground" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold">{t("ad_title")}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Har bir reklama uchun +2 XP — ya'ni 2 ta kino
            </p>
          </div>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold tabular-nums">
            {ads} ta
          </span>
        </div>
        <AdReward onReward={awardAd} />
      </section>

      <PromoCard onReward={awardAd} />

      <AdBanner placement="home" />

      {/* Tezkor havolalar */}
      <section className="ios-card mt-4 p-2">
        <ul className="divide-y divide-white/10">
          {[
            { to: "/kinolar", Icon: Film, label: "Barcha kinolar", hint: "Katalog" },
            { to: "/qidirish", Icon: Search, label: "Qidirish", hint: "Kino topish" },
          ].map(({ to, Icon, label, hint }) => (
            <li key={to}>
              <Link to={to} className="flex items-center gap-3 rounded-xl p-3 hover:bg-white/5">
                <Icon className="h-4 w-4 text-gold" />
                <span className="flex-1 text-sm font-semibold">{label}</span>
                <span className="text-xs text-muted-foreground">{hint} →</span>
              </Link>
            </li>
          ))}
          <li>
            <button
              onClick={() => {
                const url = window.location.origin;
                if (navigator.share) navigator.share({ title: "KinoSet", url }).catch(() => {});
                else navigator.clipboard.writeText(url);
              }}
              className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-white/5"
            >
              <Share2 className="h-4 w-4 text-foreground" />
              <span className="flex-1 text-sm font-semibold">Do'stlarga ulashish</span>
              <span className="text-xs text-muted-foreground">Havola →</span>
            </button>
          </li>
        </ul>
      </section>

      {/* Watch history */}
      <section className="ios-card mt-4 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-base font-bold">{t("history")}</h2>
            <span className="text-xs text-muted-foreground">({history.length})</span>
          </div>
          {history.length > 0 && (
            <button
              onClick={() => confirm("Tarixni tozalash?") && clearHistory()}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" /> {t("clear")}
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Hali kino ko'rmadingiz. Kinoni ochib "Telegram'da ko'rish" tugmasini bosing.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {history.slice(0, 20).map((h) => (
              <li key={h.id}>
                <Link
                  to="/kino/$id"
                  params={{ id: h.id }}
                  className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-white/5"
                >
                  <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-white/10">
                    {h.poster && (
                      <img src={h.poster} alt={h.title} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-semibold text-foreground">{h.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {new Date(h.ts).toLocaleString("uz-UZ")}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Bot */}
      <a
        href={botLink}
        target="_blank"
        rel="noopener noreferrer"
        className="ios-card mt-4 flex items-center gap-3 p-4"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#229ED9]">
          <Send className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold">Telegram bot</h2>
          <p className="text-xs text-muted-foreground">Kinolar to'g'ridan-to'g'ri botda yuboriladi</p>
        </div>
        <span className="text-xs font-bold text-[#229ED9]">Ochish →</span>
      </a>

      <div className="ios-card mt-4 p-4">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            KinoSet'dagi barcha kinolar bepul va cheksiz.
          </p>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-foreground" /> KinoSet · v2.1
        </div>
        <button
          onClick={() => confirm("XP ni tozalash?") && reset()}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
        >
          <Trash2 className="h-3.5 w-3.5" /> XP ni tozalash
        </button>
      </div>
    </div>
  );
}
