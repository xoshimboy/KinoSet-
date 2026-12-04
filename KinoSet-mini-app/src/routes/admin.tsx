import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  Lock,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  LayoutDashboard,
  Film,
  Image as ImageIcon,
  Users,
  CreditCard,
  Settings as SettingsIcon,
  Upload,
  Send,
  Zap,
  ChevronDown,
  Search,
  Megaphone,
  Layers,
} from "lucide-react";
import {
  adminLogin,
  adminLogout,
  adminStatus,
  adminStats,
  saveMovie,
  deleteMovie,
  saveBanner,
  deleteBanner,
  listParts,
  savePart,
  deletePart,
  listAdsAdmin,
  saveAd,
  deleteAd,
  listPromos,
  savePromo,
  deletePromo,
  sendMovieToBot,
  postToChannel,
} from "@/lib/admin.functions";
import {
  listBotUsers,
  getBotUser,
  updateBotUser,
  messageUser,
  broadcast,
  listPayments,
  decidePayment,
  paymentPhotoUrl,
  getAppSettings,
  saveAppSettings,
  botStats,
  setupWebhook,
  uploadImage,
  saveGenreImage,
  aiAddMovieFn,
} from "@/lib/admin-bot.functions";
import { listMovies, listBanners, listGenreImages } from "@/lib/movies.functions";
import { GENRES } from "@/lib/genres";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Panel — KinoSet" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const status = useQuery({ queryKey: ["adminStatus"], queryFn: () => adminStatus() });
  if (status.isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Yuklanmoqda...</div>;
  }
  if (!status.data?.isAdmin) return <LoginForm />;
  return <AdminDashboard />;
}

function LoginForm() {
  const qc = useQueryClient();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const m = useMutation({
    mutationFn: (password: string) => adminLogin({ data: { password } }),
    onSuccess: (r) => {
      if (!r.ok) return setErr(r.error);
      qc.invalidateQueries({ queryKey: ["adminStatus"] });
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setErr(null);
          m.mutate(pw);
        }}
        className="w-full max-w-sm ios-card p-6"
      >
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/15">
            <Lock className="h-5 w-5 text-gold" />
          </div>
          <Logo />
          <h1 className="text-lg font-bold">Admin panel</h1>
        </div>
        <label className="text-xs font-semibold uppercase text-muted-foreground">Parol</label>
        <input
          type="password"
          autoFocus
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          className="mt-1 h-11 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm outline-none focus:border-gold"
        />
        {err && <p className="mt-2 text-xs text-destructive">{err}</p>}
        <button
          type="submit"
          disabled={m.isPending}
          className="mt-4 h-11 w-full rounded-lg bg-gold text-sm font-bold text-gold-foreground disabled:opacity-50"
        >
          Kirish
        </button>
      </form>
    </div>
  );
}

type Tab = "dash" | "movies" | "banners" | "ads" | "promo" | "users" | "payments" | "settings";

function AdminDashboard() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("dash");

  return (
    <div className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-4 sm:py-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="rounded-md bg-gold/15 px-2 py-0.5 text-xs font-bold text-gold">ADMIN</span>
        </div>
        <button
          onClick={async () => {
            await adminLogout();
            qc.invalidateQueries();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold"
        >
          <LogOut className="h-3.5 w-3.5" /> Chiqish
        </button>
      </div>

      <nav className="no-scrollbar ios-segment sticky top-2 z-30 mb-5 flex gap-1 overflow-x-auto p-1">
        {[
          { k: "dash", label: "Statistika", Icon: LayoutDashboard },
          { k: "movies", label: "Kinolar", Icon: Film },
          { k: "banners", label: "Bannerlar", Icon: ImageIcon },
          { k: "ads", label: "Reklama", Icon: Megaphone },
          { k: "promo", label: "Promokod", Icon: Zap },
          { k: "users", label: "Foydalanuvchilar", Icon: Users },
          { k: "settings", label: "Sozlamalar", Icon: SettingsIcon },
        ].map(({ k, label, Icon }) => (
          <button
            key={k}
            onClick={() => setTab(k as Tab)}
            className={`flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2.5 text-xs font-semibold transition-colors sm:flex-1 ${
              tab === k ? "bg-brand-gradient text-black" : "text-muted-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </nav>

      <div key={tab} className="animate-rise-in">
        {tab === "dash" && <StatsPanel />}
        {tab === "movies" && <MoviesPanel />}
        {tab === "banners" && <BannersPanel />}
        {tab === "ads" && <AdsPanel />}
        {tab === "promo" && <PromoPanel />}
        {tab === "users" && <UsersPanel />}
        {tab === "payments" && <PaymentsPanel />}
        {tab === "settings" && <SettingsPanel />}
      </div>
    </div>
  );
}

/* -------------------- STATS -------------------- */

function StatsPanel() {
  const { data } = useQuery({ queryKey: ["adminStats"], queryFn: () => adminStats() });
  const { data: bot } = useQuery({ queryKey: ["botStats"], queryFn: () => botStats() });
  if (!data) return <p className="text-muted-foreground">Yuklanmoqda...</p>;

  const cards = [
    { l: "Kinolar", v: data.movies },
    { l: "Bannerlar", v: data.banners },
    { l: "Bot foydalanuvchi", v: bot?.users ?? 0 },
    { l: "Bugungi bosishlar", v: data.clicksToday },
    { l: "Bugun ko'rilgan (bot)", v: bot?.watchedToday ?? 0 },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((s) => (
          <div key={s.l} className="ios-card p-4">
            <p className="text-xs uppercase text-muted-foreground">{s.l}</p>
            <p className="mt-1 text-xl font-black text-gold">{s.v}</p>
          </div>
        ))}
      </div>
      <div className="ios-card p-4">
        <h3 className="mb-3 text-sm font-bold">Eng ko'p ko'rilgan</h3>
        <ul className="space-y-2">
          {data.top.map((m) => (
            <li key={m.id} className="flex justify-between border-b border-border/50 pb-2 text-sm">
              <span>{m.title_uz}</span>
              <span className="text-muted-foreground">{m.views_count ?? 0}</span>
            </li>
          ))}
          {data.top.length === 0 && <li className="text-xs text-muted-foreground">Ma'lumot yo'q</li>}
        </ul>
      </div>
    </div>
  );
}

/* -------------------- shared: image picker -------------------- */

function ImagePicker({
  label,
  value,
  onChange,
  aspect = "aspect-[2/3]",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  aspect?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function pick(file: File) {
    setBusy(true);
    setErr(null);
    try {
      const buf = await file.arrayBuffer();
      let binary = "";
      const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      const r = await uploadImage({
        data: { name: file.name, contentType: file.type || "image/jpeg", base64: btoa(binary) },
      });
      onChange(r.url);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">{label}</span>
      <div className="flex gap-3">
        <div className={`${aspect} w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted`}>
          {value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-[10px] text-muted-foreground">
              rasm yo'q
            </div>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-gold px-3 text-sm font-bold text-gold-foreground disabled:opacity-50"
          >
            <Upload className="h-4 w-4" /> {busy ? "Yuklanmoqda..." : "Galereyadan yuklash"}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])}
          />
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="yoki rasm havolasi (URL)"
            className="h-9 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-xs outline-none focus:border-gold"
          />
          {err && <p className="text-xs text-destructive">{err}</p>}
        </div>
      </div>
    </div>
  );
}

/* -------------------- MOVIES -------------------- */

type MovieForm = {
  id?: string;
  title_uz: string;
  title_original: string;
  poster_url: string;
  banner_url: string;
  genre: string;
  year: string;
  country: string;
  duration: string;
  rating: string;
  description: string;
  telegram_url: string;
  tg_file_id: string;
  quality: string;
  category: string;
  is_featured: boolean;
};

const emptyMovie: MovieForm = {
  title_uz: "",
  title_original: "",
  poster_url: "",
  banner_url: "",
  genre: "",
  year: "",
  country: "",
  duration: "",
  rating: "",
  description: "",
  telegram_url: "",
  tg_file_id: "",
  quality: "HD",
  category: "kino",
  is_featured: false,
};

function MoviesPanel() {
  return (
    <div className="space-y-4">
      <AiAddCard />
      <MoviesPanelInner />
    </div>
  );
}

function AiAddCard() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [fileId, setFileId] = useState("");
  const [title, setTitle] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const m = useMutation({
    mutationFn: () => aiAddMovieFn({ data: { fileId: fileId.trim(), title: title.trim() || undefined } }),
    onSuccess: (r: any) => {
      if (r.ok) {
        setMsg({ ok: true, text: `✅ «${r.title}» qo'shildi${r.hasPoster ? "" : " — poster topilmadi, o'zingiz qo'ying"}` });
        setFileId("");
        setTitle("");
        qc.invalidateQueries({ queryKey: ["movies"] });
      } else setMsg({ ok: false, text: `${r.reason}. Kino nomini yozib qayta bosing.` });
    },
    onError: (e: Error) => setMsg({ ok: false, text: e.message }),
  });
  return (
    <div className="ios-card p-4">
      <button
        onClick={() => setOpen(!open)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient text-sm font-black text-primary-foreground"
      >
        🤖 AI avtomatik kino qo'shish
      </button>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">
        Eng oson yo'l: videoni botga yuboring — AI o'zi taniydi, poster va ma'lumotlarni qo'yadi.
      </p>
      {open && (
        <div className="mt-3 space-y-2">
          <input
            value={fileId}
            onChange={(e) => setFileId(e.target.value)}
            placeholder="Video file_id"
            className="h-11 w-full rounded-xl border border-border bg-muted px-3 text-sm outline-none focus:border-ring"
          />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Kino nomi (ixtiyoriy)"
            className="h-11 w-full rounded-xl border border-border bg-muted px-3 text-sm outline-none focus:border-ring"
          />
          <button
            onClick={() => fileId.trim() && m.mutate()}
            disabled={m.isPending || !fileId.trim()}
            className="h-11 w-full rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-50"
          >
            {m.isPending ? "AI tanimoqda…" : "Qo'shish"}
          </button>
        </div>
      )}
      {msg && <p className={`mt-2 text-xs font-semibold ${msg.ok ? "text-foreground" : "text-destructive"}`}>{msg.text}</p>}
    </div>
  );
}

function SentToast() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div className="animate-rise-in ios-card flex items-center gap-3 px-4 py-3">
        <span className="animate-glow-pulse flex h-9 w-9 items-center justify-center rounded-full bg-telegram text-white">
          <Send className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-bold text-foreground">Botga yuborildi 🎉</p>
          <p className="text-[11px] text-muted-foreground">Kino KinoSet botida tayyor</p>
        </div>
      </div>
    </div>
  );
}

function MoviesPanelInner() {
  const qc = useQueryClient();
  const { data: movies } = useQuery({ queryKey: ["movies", "all"], queryFn: () => listMovies() });
  const [form, setForm] = useState<MovieForm | null>(null);
  const [more, setMore] = useState(false);
  const [q, setQ] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 2600);
    return () => clearTimeout(t);
  }, [sent]);

  const notify = useMutation({
    mutationFn: (id: string) => sendMovieToBot({ data: { id } }),
    onSuccess: (r: any) => {
      if (r?.ok) setSent(true);
      else alert(`Yuborilmadi: ${r?.error ?? ""}`);
    },
  });

  const channel = useMutation({
    mutationFn: (id: string) => postToChannel({ data: { id } }),
    onSuccess: (r: any) => {
      if (r?.ok) setSent(true);
      else alert(`Kanalga joylanmadi: ${r?.error ?? ""}`);
    },
  });

  const save = useMutation({
    mutationFn: (f: MovieForm) =>
      saveMovie({
        data: {
          id: f.id,
          title_uz: f.title_uz,
          title_original: f.title_original || null,
          poster_url: f.poster_url || null,
          banner_url: f.banner_url || null,
          genre: f.genre.split(",").map((s) => s.trim()).filter(Boolean),
          year: f.year ? Number(f.year) : null,
          country: f.country || null,
          duration: f.duration ? Number(f.duration) : null,
          rating: f.rating ? Number(f.rating) : null,
          description: f.description || null,
          telegram_url: f.telegram_url || null,
          tg_file_id: f.tg_file_id || null,
          quality: f.quality || null,
          category: (f.category || "kino") as "kino" | "serial" | "multfilm" | "anime",
          is_featured: f.is_featured,
        },
      }),
    onSuccess: (r: any) => {
      qc.invalidateQueries();
      if (r?.id) notify.mutate(r.id);
      setForm(null);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => deleteMovie({ data: { id } }),
    onSuccess: () => qc.invalidateQueries(),
  });

  if (form) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(form);
        }}
        className="space-y-4 ios-card p-4"
      >
        <h3 className="text-lg font-bold">{form.id ? "Kinoni tahrirlash" : "Yangi kino"}</h3>

        <Field label="Kino nomi *">
          <Input required value={form.title_uz} onChange={(v) => setForm({ ...form, title_uz: v })} />
        </Field>

        <Field label="Turkum">
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="h-10 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm outline-none focus:border-gold"
          >
            <option value="kino">🎬 Kino</option>
            <option value="serial">📺 Serial</option>
            <option value="multfilm">🧸 Multfilm</option>
            <option value="anime">🌸 Anime</option>
          </select>
        </Field>

        <ImagePicker
          label="Afisha (poster)"
          value={form.poster_url}
          onChange={(v) => setForm({ ...form, poster_url: v })}
        />

        <GenrePicker
          value={form.genre}
          onChange={(v) => setForm({ ...form, genre: v })}
        />

        {form.id ? (
          <PartsEditor movieId={form.id} />
        ) : (
          <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] text-muted-foreground">
            📺 Qismlar (1-qism, 2-qism...) qo'shish uchun avval kinoni saqlang, keyin tahrirlashga
            kiring.
          </p>
        )}

        <Field label="🎞 Kino video file_id (1-qism / to'liq kino)">
          <Input
            value={form.tg_file_id}
            onChange={(v) => setForm({ ...form, tg_file_id: v })}
          />
        </Field>
        <p className="-mt-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] leading-relaxed text-muted-foreground">
          Videoni botga <b>forward</b> qiling — bot sizga <code>file_id</code> beradi. Shu kodni
          bu maydonga qo'ysangiz, bot kinoni to'g'ridan-to'g'ri yuboradi. Ko'p qismli kino bo'lsa
          «Qismlar» bo'limidan har bir qismga alohida file_id qo'shing.
        </p>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_featured}
            onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
          />
          Mashhur (bosh sahifada ko'rsatilsin)
        </label>

        <button
          type="button"
          onClick={() => setMore((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2 text-sm font-semibold"
        >
          Qo'shimcha ma'lumotlar
          <ChevronDown className={`h-4 w-4 transition-transform ${more ? "rotate-180" : ""}`} />
        </button>

        {more && (
          <div className="space-y-3 rounded-lg border border-border/60 p-3">
            <Field label="Original nomi">
              <Input value={form.title_original} onChange={(v) => setForm({ ...form, title_original: v })} />
            </Field>
            <ImagePicker
              label="Banner rasmi"
              aspect="aspect-video"
              value={form.banner_url}
              onChange={(v) => setForm({ ...form, banner_url: v })}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="Yil"><Input type="number" value={form.year} onChange={(v) => setForm({ ...form, year: v })} /></Field>
              <Field label="Mamlakat"><Input value={form.country} onChange={(v) => setForm({ ...form, country: v })} /></Field>
              <Field label="Daqiqa"><Input type="number" value={form.duration} onChange={(v) => setForm({ ...form, duration: v })} /></Field>
              <Field label="Reyting"><Input type="number" value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} /></Field>
            </div>
            <Field label="Sifat">
              <Input value={form.quality} onChange={(v) => setForm({ ...form, quality: v })} />
            </Field>
            <Field label="Telegram havolasi (ixtiyoriy, file_id bo'lmasa)">
              <Input
                value={form.telegram_url}
                onChange={(v) => setForm({ ...form, telegram_url: v })}
              />
            </Field>
            <Field label="Tavsif">
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-sm outline-none focus:border-gold"
              />
            </Field>
          </div>
        )}

        {save.error && <p className="text-xs text-destructive">{(save.error as Error).message}</p>}
        <div className="flex gap-2 pt-1">
          <button type="submit" disabled={save.isPending} className="h-11 flex-1 rounded-lg bg-gold text-sm font-bold text-gold-foreground disabled:opacity-50">
            Saqlash
          </button>
          <button type="button" onClick={() => setForm(null)} className="h-11 rounded-lg border border-border px-4 text-sm">
            Bekor
          </button>
        </div>
        {form.id && (
          <button
            type="button"
            onClick={() => notify.mutate(form.id!)}
            disabled={notify.isPending}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-telegram text-sm font-bold text-white disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {notify.isPending ? "Yuborilmoqda..." : "Telegram botga yuborish"}
          </button>
        )}
        {form.id && (
          <button
            type="button"
            onClick={() => channel.mutate(form.id!)}
            disabled={channel.isPending}
            className="ios-btn ios-blue inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold text-white disabled:opacity-50"
          >
            📡 {channel.isPending ? "Joylanmoqda..." : "Kanalga chiroyli post qilish"}
          </button>
        )}
      </form>
    );
  }

  const filtered = (movies ?? []).filter((m) =>
    m.title_uz.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-3">
      {sent && <SentToast />}
      <div className="flex gap-2">
        <button
          onClick={() => {
            setMore(false);
            setForm({ ...emptyMovie });
          }}
          className="flex items-center gap-1.5 rounded-lg bg-brand-gradient px-3 py-2 text-sm font-bold text-black"
        >
          <Plus className="h-4 w-4" /> Yangi kino
        </button>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Qidirish..."
            className="h-10 w-full rounded-xl border border-white/12 bg-white/5 pl-9 pr-3 text-sm outline-none focus:border-gold"
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Jami: {filtered.length} ta kino</p>
      <ul className="divide-y divide-border ios-card">
        {filtered.map((m) => (
          <li key={m.id} className="flex items-center gap-3 p-3">
            <div className="h-14 w-10 shrink-0 overflow-hidden rounded bg-muted">
              {m.poster_url && <img src={m.poster_url} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{m.title_uz}</p>
              <p className="truncate text-xs text-muted-foreground">
                {m.year ?? ""} ·{" "}
                {(m as any).tg_file_id
                  ? "🎞 video bor"
                  : m.telegram_url
                    ? "🔗 link bor"
                    : "⚠️ video yo'q"}{" "}
                · {m.views_count ?? 0} ko'rish
              </p>
            </div>
            <button
              onClick={() => {
                setMore(false);
                setForm({
                  id: m.id,
                  title_uz: m.title_uz,
                  title_original: m.title_original ?? "",
                  poster_url: m.poster_url ?? "",
                  banner_url: m.banner_url ?? "",
                  genre: (m.genre ?? []).join(", "),
                  year: m.year?.toString() ?? "",
                  country: m.country ?? "",
                  duration: m.duration?.toString() ?? "",
                  rating: m.rating?.toString() ?? "",
                  description: m.description ?? "",
                  telegram_url: m.telegram_url ?? "",
                  tg_file_id: (m as any).tg_file_id ?? "",
                  quality: m.quality ?? "HD",
                  category: (m as any).category ?? "kino",
                  is_featured: !!m.is_featured,
                });
              }}
              className="rounded-md p-2 hover:bg-muted"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              onClick={() => confirm("O'chirishni tasdiqlang?") && del.mutate(m.id)}
              className="rounded-md p-2 text-destructive hover:bg-muted"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="p-6 text-center text-sm text-muted-foreground">Kinolar yo'q</li>
        )}
      </ul>
    </div>
  );
}

/* -------------------- BANNERS -------------------- */

type BannerForm = {
  id?: string;
  image_url: string;
  title: string;
  subtitle: string;
  sort_order: string;
  movie_id: string;
};

function BannersPanel() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["banners"], queryFn: () => listBanners() });
  const { data: movies } = useQuery({ queryKey: ["movies", "all"], queryFn: () => listMovies() });
  const [form, setForm] = useState<BannerForm | null>(null);

  const save = useMutation({
    mutationFn: (f: BannerForm) =>
      saveBanner({
        data: {
          id: f.id,
          image_url: f.image_url,
          title: f.title || null,
          subtitle: f.subtitle || null,
          sort_order: f.sort_order ? Number(f.sort_order) : 0,
          movie_id: f.movie_id || null,
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries();
      setForm(null);
    },
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteBanner({ data: { id } }),
    onSuccess: () => qc.invalidateQueries(),
  });

  if (form) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(form);
        }}
        className="space-y-4 ios-card p-4"
      >
        <h3 className="text-lg font-bold">{form.id ? "Banner tahrirlash" : "Yangi banner"}</h3>
        <ImagePicker
          label="Banner rasmi *"
          aspect="aspect-video"
          value={form.image_url}
          onChange={(v) => setForm({ ...form, image_url: v })}
        />
        <Field label="Sarlavha"><Input value={form.title} onChange={(v) => setForm({ ...form, title: v })} /></Field>
        <Field label="Kichik matn"><Input value={form.subtitle} onChange={(v) => setForm({ ...form, subtitle: v })} /></Field>
        <Field label="Qaysi kinoga bog'lansin (bosilganda ochiladi)">
          <select
            value={form.movie_id}
            onChange={(e) => setForm({ ...form, movie_id: e.target.value })}
            className="h-10 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm outline-none focus:border-gold"
          >
            <option value="">— tanlanmagan —</option>
            {movies?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title_uz}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tartib raqami"><Input type="number" value={form.sort_order} onChange={(v) => setForm({ ...form, sort_order: v })} /></Field>
        {save.error && <p className="text-xs text-destructive">{(save.error as Error).message}</p>}
        <div className="flex gap-2 pt-1">
          <button type="submit" className="h-11 flex-1 rounded-lg bg-gold text-sm font-bold text-gold-foreground">Saqlash</button>
          <button type="button" onClick={() => setForm(null)} className="h-11 rounded-lg border border-border px-4 text-sm">Bekor</button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <button
        onClick={() => setForm({ image_url: "", title: "", subtitle: "", sort_order: "0", movie_id: "" })}
        className="flex items-center gap-1.5 rounded-lg bg-brand-gradient px-3 py-2 text-sm font-bold text-black"
      >
        <Plus className="h-4 w-4" /> Yangi banner
      </button>
      <ul className="grid gap-3 sm:grid-cols-2">
        {data?.map((b) => (
          <li key={b.id} className="overflow-hidden ios-card">
            <div className="relative aspect-[16/9] bg-muted">
              <img src={b.image_url} alt="" className="h-full w-full object-cover" />
              <div className="absolute right-2 top-2 flex gap-1">
                <button
                  onClick={() =>
                    setForm({
                      id: b.id,
                      image_url: b.image_url,
                      title: b.title ?? "",
                      subtitle: b.subtitle ?? "",
                      sort_order: (b.sort_order ?? 0).toString(),
                      movie_id: b.movie_id ?? "",
                    })
                  }
                  className="rounded-md bg-black/60 p-1.5 text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => confirm("O'chirilsinmi?") && del.mutate(b.id)}
                  className="rounded-md bg-black/60 p-1.5 text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="p-3">
              <p className="text-sm font-semibold">{b.title || "—"}</p>
              <p className="text-xs text-muted-foreground">
                {b.movie_id ? "Kinoga bog'langan" : "Bog'lanmagan"}
              </p>
            </div>
          </li>
        ))}
        {(!data || data.length === 0) && (
          <li className="col-span-full p-6 text-center text-sm text-muted-foreground">Banner yo'q</li>
        )}
      </ul>
    </div>
  );
}

/* -------------------- USERS -------------------- */

function UsersPanel() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [bc, setBc] = useState("");
  const { data: users } = useQuery({
    queryKey: ["botUsers", q],
    queryFn: () => listBotUsers({ data: { q } }),
  });

  const send = useMutation({
    mutationFn: (text: string) => broadcast({ data: { text } }),
    onSuccess: (r) => {
      alert(`Yuborildi: ${r.sent}/${r.total}`);
      setBc("");
      qc.invalidateQueries({ queryKey: ["botUsers"] });
    },
  });

  if (openId) return <UserDetail id={openId} onBack={() => setOpenId(null)} />;

  return (
    <div className="space-y-3">
      <div className="ios-card p-4">
        <h3 className="mb-2 text-sm font-bold">Hammaga xabar yuborish</h3>
        <textarea
          rows={2}
          value={bc}
          onChange={(e) => setBc(e.target.value)}
          placeholder="Xabar matni..."
          className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-sm outline-none focus:border-gold"
        />
        <button
          onClick={() => bc.trim() && confirm("Hamma foydalanuvchiga yuborilsinmi?") && send.mutate(bc)}
          disabled={send.isPending}
          className="mt-2 inline-flex h-10 items-center gap-1.5 rounded-lg bg-gold px-4 text-sm font-bold text-gold-foreground disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> {send.isPending ? "Yuborilmoqda..." : "Yuborish"}
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ism, username yoki ID bo'yicha qidirish"
          className="h-10 w-full rounded-xl border border-white/12 bg-white/5 pl-9 pr-3 text-sm outline-none focus:border-gold"
        />
      </div>

      <ul className="divide-y divide-border ios-card">
        {users?.map((u) => (
          <li key={u.telegram_id}>
            <button
              onClick={() => setOpenId(u.telegram_id)}
              className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted/40"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/15 text-xs font-bold text-gold">
                {(u.first_name ?? "?").slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {u.first_name || "—"} {u.username && <span className="text-muted-foreground">@{u.username}</span>}
                  {u.is_vip && <span className="ml-1.5 rounded bg-gold/20 px-1.5 text-[10px] font-bold text-gold">VIP</span>}
                  {u.is_blocked && <span className="ml-1.5 rounded bg-destructive/20 px-1.5 text-[10px] font-bold text-destructive">BLOK</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  🎬 {u.watched_count}/{u.limit_count} · ⭐ {u.xp} XP{u.vip_expires_at ? ` · 💎 ${new Date(u.vip_expires_at).toLocaleDateString("uz-UZ")}` : ""}
                </p>
              </div>
            </button>
          </li>
        ))}
        {(!users || users.length === 0) && (
          <li className="p-6 text-center text-sm text-muted-foreground">Foydalanuvchi yo'q</li>
        )}
      </ul>
    </div>
  );
}

function UserDetail({ id, onBack }: { id: number; onBack: () => void }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["botUser", id], queryFn: () => getBotUser({ data: { id } }) });
  const [msg, setMsg] = useState("");

  const upd = useMutation({
    mutationFn: (patch: { addXp?: number; addLimit?: number; is_vip?: boolean; is_blocked?: boolean }) =>
      updateBotUser({ data: { id, ...patch } }),
    onSuccess: () => qc.invalidateQueries(),
  });
  const send = useMutation({
    mutationFn: (text: string) => messageUser({ data: { id, text } }),
    onSuccess: (r) => {
      alert(r.ok ? "Yuborildi" : "Yuborilmadi");
      setMsg("");
    },
  });

  if (!data?.user) return <p className="text-muted-foreground">Yuklanmoqda...</p>;
  const u = data.user;

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-sm text-gold">← Ro'yxatga qaytish</button>

      <div className="ios-card p-4">
        <h3 className="text-lg font-bold">
          {u.first_name || "—"} {u.username && <span className="text-muted-foreground">@{u.username}</span>}
        </h3>
        <p className="text-xs text-muted-foreground">ID: {u.telegram_id}</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { l: "XP", v: u.xp },
            { l: "Ko'rgan", v: `${u.watched_count}/${u.limit_count}` },
            { l: "Jami to'lovlar", v: data.payments.length },
          ].map((s) => (
            <div key={s.l} className="rounded-lg bg-background p-3">
              <p className="text-[10px] uppercase text-muted-foreground">{s.l}</p>
              <p className="text-base font-bold text-gold">{s.v}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <ActionBtn onClick={() => upd.mutate({ addXp: 10 })} icon={<Zap className="h-3.5 w-3.5" />}>+10 XP</ActionBtn>
          <ActionBtn onClick={() => upd.mutate({ addLimit: 10 })}>+10 kino</ActionBtn>
          <ActionBtn onClick={() => upd.mutate({ is_blocked: !u.is_blocked })}>
            {u.is_blocked ? "Blokdan chiqarish" : "Bloklash"}
          </ActionBtn>
        </div>
      </div>

      <div className="ios-card p-4">
        <h3 className="mb-2 text-sm font-bold">Shaxsiy xabar yuborish</h3>
        <textarea
          rows={3}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-sm outline-none focus:border-gold"
        />
        <button
          onClick={() => msg.trim() && send.mutate(msg)}
          disabled={send.isPending}
          className="mt-2 inline-flex h-10 items-center gap-1.5 rounded-lg bg-telegram px-4 text-sm font-bold text-white disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> Yuborish
        </button>
      </div>

      <div className="ios-card p-4">
        <h3 className="mb-2 text-sm font-bold">Ko'rgan kinolari ({data.watched.length})</h3>
        <ul className="max-h-72 space-y-1.5 overflow-y-auto">
          {data.watched.map((w) => (
            <li key={w.id} className="flex justify-between border-b border-border/40 pb-1 text-sm">
              <span className="truncate">{w.title ?? "—"}</span>
              <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                {new Date(w.watched_at).toLocaleString("uz-UZ")}
              </span>
            </li>
          ))}
          {data.watched.length === 0 && (
            <li className="text-xs text-muted-foreground">Hali kino ko'rmagan</li>
          )}
        </ul>
      </div>

    </div>
  );
}

function ActionBtn({
  onClick,
  children,
  icon,
}: {
  onClick: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
    >
      {icon} {children}
    </button>
  );
}

/* -------------------- PAYMENTS -------------------- */

function PaymentsPanel() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["payments"], queryFn: () => listPayments() });
  const decide = useMutation({
    mutationFn: (v: { id: string; approve: boolean }) => decidePayment({ data: v }),
    onSuccess: () => qc.invalidateQueries(),
  });

  return (
    <ul className="space-y-3">
      {data?.map((p) => (
        <li key={p.id} className="ios-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">
                {p.user?.first_name ?? "—"}{" "}
                {p.user?.username && <span className="text-muted-foreground">@{p.user.username}</span>}
              </p>
              <p className="text-xs text-muted-foreground">
                ID {p.telegram_id} · {p.amount.toLocaleString("ru-RU")} so'm · +{p.months_granted} oy VIP ·{" "}
                {new Date(p.created_at).toLocaleString("uz-UZ")}
              </p>
            </div>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                p.status === "approved"
                  ? "bg-gold/20 text-gold"
                  : p.status === "rejected"
                    ? "bg-destructive/20 text-destructive"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {p.status === "approved" ? "Tasdiqlangan" : p.status === "rejected" ? "Rad etilgan" : "Kutilmoqda"}
            </span>
          </div>

          {p.file_id && <ReceiptImage fileId={p.file_id} />}

          {p.status === "pending" && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => decide.mutate({ id: p.id, approve: true })}
                className="h-10 flex-1 rounded-lg bg-gold text-sm font-bold text-gold-foreground"
              >
                ✅ Tasdiqlash
              </button>
              <button
                onClick={() => decide.mutate({ id: p.id, approve: false })}
                className="h-10 flex-1 rounded-lg border border-destructive text-sm font-bold text-destructive"
              >
                ❌ Rad etish
              </button>
            </div>
          )}
        </li>
      ))}
      {(!data || data.length === 0) && (
        <li className="ios-card p-6 text-center text-sm text-muted-foreground">
          To'lovlar yo'q
        </li>
      )}
    </ul>
  );
}

function ReceiptImage({ fileId }: { fileId: string }) {
  const { data } = useQuery({
    queryKey: ["receipt", fileId],
    queryFn: () => paymentPhotoUrl({ data: { file_id: fileId } }),
    staleTime: 30 * 60 * 1000,
  });
  if (!data?.url) return null;
  return <img src={data.url} alt="Chek" className="mt-3 max-h-64 rounded-lg border border-border object-contain" />;
}

/* -------------------- SETTINGS -------------------- */

function SettingsPanel() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["appSettings"], queryFn: () => getAppSettings() });
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const s = draft ?? data ?? {};

  const save = useMutation({
    mutationFn: (v: Record<string, string>) => saveAppSettings({ data: v }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["appSettings"] });
      alert("Saqlandi");
    },
  });

  const hook = useMutation({
    mutationFn: () =>
      setupWebhook({ data: { url: `${window.location.origin}/api/public/telegram/webhook` } }),
    onSuccess: (r) => alert(r.ok ? "Bot ulandi ✅" : `Xatolik: ${r.error}`),
  });

  const fields: Array<[string, string, string?]> = [
    ["bot_username", "Bot username (@siz)"],
    ["brand_name", "Brend nomi (kanal postida chiqadi)"],
    ["channel_id", "Kanal (@kanal yoki -100... ID) — postlar shu kanalga"],
    ["channel_autopost", "Kino qo'shilsa kanalga avtomatik post? (1/0)"],
    ["protect_content", "Videoni ko'chirishdan himoya? (1/0)"],
    ["ai_auto_add", "Botga video yuborsangiz AI avtomatik qo'shsinmi? (1/0)"],
    ["admin_telegram_id", "Admin Telegram ID (vergul bilan bir nechta)"],
    ["site_url", "Sayt manzili (https://kinoset.lovable.app)"],
    ["required_channels", "Majburiy obuna kanallari (@kanal1, @kanal2)"],
    ["force_sub_enabled", "Majburiy obuna yoqilsinmi? (1 = ha, 0 = yo'q)"],
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-3 ios-card p-4">
        <h3 className="text-sm font-bold">Bot sozlamalari</h3>
        {fields.map(([key, label, type]) => (
          <Field key={key} label={label}>
            <Input
              type={type}
              value={s[key] ?? ""}
              onChange={(v) => setDraft({ ...s, [key]: v })}
            />
          </Field>
        ))}
        <button
          onClick={() => save.mutate(s)}
          disabled={save.isPending}
          className="h-11 w-full rounded-lg bg-gold text-sm font-bold text-gold-foreground disabled:opacity-50"
        >
          Saqlash
        </button>
      </div>

      <div className="ios-card p-4">
        <h3 className="text-sm font-bold">Telegram botni ulash</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Sayt nashr qilingandan keyin bir marta bosing — bot shu saytga ulanadi.
        </p>
        <button
          onClick={() => hook.mutate()}
          disabled={hook.isPending}
          className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-lg bg-telegram px-4 text-sm font-bold text-white disabled:opacity-50"
        >
          <Send className="h-4 w-4" /> Botni ulash (webhook)
        </button>
      </div>

      <GenreImagesPanel />
    </div>
  );
}

/* -------------------- helpers -------------------- */

function GenrePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const picked = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const toggle = (label: string) => {
    const has = picked.some((p) => p.toLowerCase() === label.toLowerCase());
    const next = has
      ? picked.filter((p) => p.toLowerCase() !== label.toLowerCase())
      : [...picked, label];
    onChange(next.join(", "));
  };
  return (
    <div>
      <span className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">
        Janrlar (bir nechtasini tanlang)
      </span>
      <div className="flex flex-wrap gap-2">
        {GENRES.map((g) => {
          const active = picked.some((p) => p.toLowerCase() === g.label.toLowerCase());
          return (
            <button
              key={g.slug}
              type="button"
              onClick={() => toggle(g.label)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition-transform active:scale-95 ${
                active ? "text-white" : "border border-white/12 bg-white/5 text-muted-foreground"
              }`}
              style={active ? { background: `linear-gradient(135deg, ${g.from}, ${g.to})` } : undefined}
            >
              {g.emoji} {g.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GenreImagesPanel() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["genreImages"], queryFn: () => listGenreImages() });
  const save = useMutation({
    mutationFn: (v: { slug: string; image_url: string }) => saveGenreImage({ data: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["genreImages"] }),
  });
  return (
    <div className="ios-card space-y-4 p-4">
      <div>
        <h3 className="text-sm font-bold">Janr rasmlari</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Har bir janr uchun rasm qo'ysangiz, «Janrlar» sahifasida shu rasm ko'rinadi.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {GENRES.map((g) => (
          <div key={g.slug} className="rounded-2xl border border-white/10 bg-white/5 p-3">
            <ImagePicker
              label={`${g.emoji} ${g.label}`}
              aspect="aspect-video"
              value={(data ?? {})[g.slug] ?? ""}
              onChange={(v) => save.mutate({ slug: g.slug, image_url: v })}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Input(props: {
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <input
      type={props.type ?? "text"}
      required={props.required}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      className="h-10 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm outline-none focus:border-gold"
    />
  );
}

/* -------------------- MOVIE PARTS (qismlar) -------------------- */

function PartsEditor({ movieId }: { movieId: string }) {
  const qc = useQueryClient();
  const { data: parts } = useQuery({
    queryKey: ["parts", movieId],
    queryFn: () => listParts({ data: { movieId } }),
  });
  const [num, setNum] = useState("");
  const [title, setTitle] = useState("");
  const [fileId, setFileId] = useState("");
  const [url, setUrl] = useState("");

  const save = useMutation({
    mutationFn: () =>
      savePart({
        data: {
          movie_id: movieId,
          part_number: Number(num) || (parts?.length ?? 0) + 1,
          title: title || null,
          tg_file_id: fileId || null,
          video_url: url || null,
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["parts", movieId] });
      setNum("");
      setTitle("");
      setFileId("");
      setUrl("");
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => deletePart({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["parts", movieId] }),
  });

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center gap-2">
        <Layers className="h-4 w-4 text-brand-blue" />
        <h4 className="text-sm font-bold">Qismlar (serial / ko'p qismli kino)</h4>
        <span className="text-xs text-muted-foreground">{parts?.length ?? 0} ta</span>
      </div>

      {(parts?.length ?? 0) > 0 && (
        <ul className="mt-2 divide-y divide-white/10">
          {parts!.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-2">
              <span className="rounded-full bg-brand-gradient px-2 py-0.5 text-[11px] font-black text-black">
                {p.part_number}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs">
                {p.title || `${p.part_number}-qism`} ·{" "}
                {p.tg_file_id ? "🎞 file_id" : p.video_url ? "🔗 link" : "⚠️ bo'sh"}
              </span>
              <button
                type="button"
                onClick={() => confirm("Qism o'chirilsinmi?") && del.mutate(p.id)}
                className="rounded-lg p-1.5 text-destructive"
                aria-label="O'chirish"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <input
          value={num}
          onChange={(e) => setNum(e.target.value)}
          type="number"
          placeholder="Qism raqami"
          className="h-9 rounded-xl border border-white/12 bg-white/5 px-3 text-xs outline-none focus:border-gold"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nomi (ixtiyoriy)"
          className="h-9 rounded-xl border border-white/12 bg-white/5 px-3 text-xs outline-none focus:border-gold"
        />
        <input
          value={fileId}
          onChange={(e) => setFileId(e.target.value)}
          placeholder="Telegram file_id"
          className="col-span-2 h-9 rounded-xl border border-white/12 bg-white/5 px-3 text-xs outline-none focus:border-gold"
        />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="yoki video havolasi"
          className="col-span-2 h-9 rounded-xl border border-white/12 bg-white/5 px-3 text-xs outline-none focus:border-gold"
        />
      </div>
      {save.error && <p className="mt-1 text-xs text-destructive">{(save.error as Error).message}</p>}
      <button
        type="button"
        disabled={save.isPending}
        onClick={() => save.mutate()}
        className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-gradient px-4 text-xs font-bold text-black disabled:opacity-50"
      >
        <Plus className="h-3.5 w-3.5" /> Qism qo'shish
      </button>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        Videoni botga forward qiling — bot file_id ni chiqaradi, shuni bu yerga qo'ying. Botda
        foydalanuvchiga "1-qism, 2-qism..." tugmalari chiqadi.
      </p>
    </div>
  );
}

/* -------------------- ADS (reklama) -------------------- */

type AdForm = {
  id?: string;
  title: string;
  image_url: string;
  video_url: string;
  link_url: string;
  duration_seconds: string;
  reward_xp: string;
  is_active: boolean;
  sort_order: string;
  starts_at: string;
  ends_at: string;
  placement: string;
};

const emptyAd: AdForm = {
  title: "",
  image_url: "",
  video_url: "",
  link_url: "",
  duration_seconds: "15",
  reward_xp: "2",
  is_active: true,
  sort_order: "0",
  starts_at: "",
  ends_at: "",
  placement: "both",
};

function AdsPanel() {
  const qc = useQueryClient();
  const { data: ads } = useQuery({ queryKey: ["adsAdmin"], queryFn: () => listAdsAdmin() });
  const [form, setForm] = useState<AdForm | null>(null);

  const save = useMutation({
    mutationFn: (f: AdForm) =>
      saveAd({
        data: {
          id: f.id,
          title: f.title,
          image_url: f.image_url || null,
          video_url: f.video_url || null,
          link_url: f.link_url || null,
          duration_seconds: Number(f.duration_seconds) || 15,
          reward_xp: Number(f.reward_xp) || 2,
          is_active: f.is_active,
          sort_order: Number(f.sort_order) || 0,
          starts_at: f.starts_at ? new Date(f.starts_at).toISOString() : null,
          ends_at: f.ends_at ? new Date(f.ends_at).toISOString() : null,
          placement: (f.placement || "both") as "settings" | "movie" | "both",
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries();
      setForm(null);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => deleteAd({ data: { id } }),
    onSuccess: () => qc.invalidateQueries(),
  });

  if (form) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(form);
        }}
        className="space-y-4 ios-card p-4"
      >
        <h3 className="text-lg font-bold">{form.id ? "Reklamani tahrirlash" : "Yangi reklama"}</h3>
        <Field label="Reklama nomi *">
          <Input required value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
        </Field>
        <ImagePicker
          label="Reklama rasmi"
          aspect="aspect-video"
          value={form.image_url}
          onChange={(v) => setForm({ ...form, image_url: v })}
        />
        <Field label="Video havolasi (ixtiyoriy, mp4)">
          <Input value={form.video_url} onChange={(v) => setForm({ ...form, video_url: v })} />
        </Field>
        <Field label="Bosilganda ochiladigan havola">
          <Input value={form.link_url} onChange={(v) => setForm({ ...form, link_url: v })} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Soniya">
            <Input
              type="number"
              value={form.duration_seconds}
              onChange={(v) => setForm({ ...form, duration_seconds: v })}
            />
          </Field>
          <Field label="Mukofot XP">
            <Input
              type="number"
              value={form.reward_xp}
              onChange={(v) => setForm({ ...form, reward_xp: v })}
            />
          </Field>
          <Field label="Tartib">
            <Input
              type="number"
              value={form.sort_order}
              onChange={(v) => setForm({ ...form, sort_order: v })}
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />
          Faol (saytda ko'rsatilsin)
        </label>
        <Field label="Qayerda ko'rsatilsin">
          <select
            value={form.placement}
            onChange={(e) => setForm({ ...form, placement: e.target.value })}
            className="h-10 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm outline-none focus:border-gold"
          >
            <option value="both">Hamma joyda</option>
            <option value="settings">Faqat Sozlamalar sahifasida</option>
            <option value="movie">Faqat kino sahifasida</option>
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Boshlanish (rejalash)">
            <input
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
              className="h-10 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm outline-none focus:border-gold"
            />
          </Field>
          <Field label="Tugash">
            <input
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
              className="h-10 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm outline-none focus:border-gold"
            />
          </Field>
        </div>
        {save.error && <p className="text-xs text-destructive">{(save.error as Error).message}</p>}
        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={save.isPending}
            className="h-11 flex-1 rounded-full bg-brand-gradient text-sm font-bold text-black disabled:opacity-50"
          >
            Saqlash
          </button>
          <button
            type="button"
            onClick={() => setForm(null)}
            className="h-11 rounded-full border border-border px-4 text-sm"
          >
            Bekor
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <button
        onClick={() => setForm({ ...emptyAd })}
        className="flex items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-2 text-sm font-bold text-black"
      >
        <Plus className="h-4 w-4" /> Yangi reklama
      </button>
      <p className="text-xs text-muted-foreground">
        Foydalanuvchi Sozlamalar sahifasida shu reklamalarni ko'radi — soniya va XP mukofoti shu
        yerdan boshqariladi.
      </p>
      <ul className="divide-y divide-border ios-card">
        {(ads ?? []).map((a) => (
          <li key={a.id} className="flex items-center gap-3 p-3">
            <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
              {a.image_url && <img src={a.image_url} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{a.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {a.duration_seconds}s · +{a.reward_xp} XP · {a.is_active ? "✅ faol" : "⏸ o'chiq"}
              </p>
            </div>
            <button
              onClick={() =>
                setForm({
                  id: a.id,
                  title: a.title,
                  image_url: a.image_url ?? "",
                  video_url: a.video_url ?? "",
                  link_url: a.link_url ?? "",
                  duration_seconds: String(a.duration_seconds ?? 15),
                  reward_xp: String(a.reward_xp ?? 2),
                  is_active: a.is_active,
                  sort_order: String(a.sort_order ?? 0),
                  starts_at: (a as any).starts_at ? String((a as any).starts_at).slice(0, 16) : "",
                  ends_at: (a as any).ends_at ? String((a as any).ends_at).slice(0, 16) : "",
                  placement: (a as any).placement ?? "both",
                })
              }
              className="rounded-lg border border-border p-2"
              aria-label="Tahrirlash"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => confirm("Reklama o'chirilsinmi?") && del.mutate(a.id)}
              className="rounded-lg border border-border p-2 text-destructive"
              aria-label="O'chirish"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------- PROMOKODLAR -------------------- */

type PromoForm = {
  id?: string;
  code: string;
  reward_movies: string;
  reward_xp: string;
  max_uses: string;
  expires_at: string;
  is_active: boolean;
  note: string;
};

const emptyPromo: PromoForm = {
  code: "",
  reward_movies: "5",
  reward_xp: "0",
  max_uses: "100",
  expires_at: "",
  is_active: true,
  note: "",
};

function PromoPanel() {
  const qc = useQueryClient();
  const { data: promos } = useQuery({ queryKey: ["promos"], queryFn: () => listPromos() });
  const [form, setForm] = useState<PromoForm | null>(null);

  const save = useMutation({
    mutationFn: (f: PromoForm) =>
      savePromo({
        data: {
          id: f.id,
          code: f.code,
          reward_movies: Number(f.reward_movies) || 0,
          reward_xp: Number(f.reward_xp) || 0,
          max_uses: Number(f.max_uses) || 1,
          expires_at: f.expires_at ? new Date(f.expires_at).toISOString() : null,
          is_active: f.is_active,
          note: f.note || null,
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["promos"] });
      setForm(null);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => deletePromo({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["promos"] }),
  });

  if (form) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(form);
        }}
        className="space-y-4 ios-card p-4"
      >
        <h3 className="text-lg font-bold">{form.id ? "Promokodni tahrirlash" : "Yangi promokod"}</h3>
        <Field label="Kod * (masalan KINO2026)">
          <Input required value={form.code} onChange={(v) => setForm({ ...form, code: v.toUpperCase() })} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Bepul kino">
            <Input type="number" value={form.reward_movies} onChange={(v) => setForm({ ...form, reward_movies: v })} />
          </Field>
          <Field label="Qo'shimcha XP">
            <Input type="number" value={form.reward_xp} onChange={(v) => setForm({ ...form, reward_xp: v })} />
          </Field>
          <Field label="Necha kishi">
            <Input type="number" value={form.max_uses} onChange={(v) => setForm({ ...form, max_uses: v })} />
          </Field>
        </div>
        <Field label="Amal qilish muddati (ixtiyoriy)">
          <input
            type="datetime-local"
            value={form.expires_at}
            onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
            className="h-10 w-full rounded-xl border border-white/12 bg-white/5 px-3 text-sm outline-none focus:border-gold"
          />
        </Field>
        <Field label="Izoh">
          <Input value={form.note} onChange={(v) => setForm({ ...form, note: v })} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />
          Faol
        </label>
        {save.error && <p className="text-xs text-destructive">{(save.error as Error).message}</p>}
        <div className="flex gap-2 pt-1">
          <button type="submit" disabled={save.isPending} className="h-11 flex-1 rounded-full bg-brand-gradient text-sm font-bold text-black disabled:opacity-50">
            Saqlash
          </button>
          <button type="button" onClick={() => setForm(null)} className="h-11 rounded-full border border-border px-4 text-sm">
            Bekor
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <button
        onClick={() => setForm({ ...emptyPromo })}
        className="flex items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-2 text-sm font-bold text-black"
      >
        <Plus className="h-4 w-4" /> Yangi promokod
      </button>
      <p className="text-xs text-muted-foreground">
        Foydalanuvchi kodni saytdagi Sozlamalar sahifasida yoki botda yozadi — bepul kino qo'shiladi.
      </p>
      <ul className="divide-y divide-border ios-card">
        {(promos ?? []).map((p: any) => (
          <li key={p.id} className="flex items-center gap-3 p-3">
            <span className="rounded-lg bg-brand-gradient px-2.5 py-1 text-xs font-black text-black">
              {p.code}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-muted-foreground">
                🎬 +{p.reward_movies} · ⭐ +{p.reward_xp} XP · {p.used_count}/{p.max_uses} · {p.is_active ? "✅ faol" : "⏸ o'chiq"}
              </p>
            </div>
            <button
              onClick={() =>
                setForm({
                  id: p.id,
                  code: p.code,
                  reward_movies: String(p.reward_movies),
                  reward_xp: String(p.reward_xp),
                  max_uses: String(p.max_uses),
                  expires_at: p.expires_at ? String(p.expires_at).slice(0, 16) : "",
                  is_active: p.is_active,
                  note: p.note ?? "",
                })
              }
              className="rounded-lg border border-border p-2"
              aria-label="Tahrirlash"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => confirm("Promokod o'chirilsinmi?") && del.mutate(p.id)}
              className="rounded-lg border border-border p-2 text-destructive"
              aria-label="O'chirish"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
        {(promos ?? []).length === 0 && (
          <li className="p-6 text-center text-sm text-muted-foreground">Promokodlar yo'q</li>
        )}
      </ul>
    </div>
  );
}
