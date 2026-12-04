
CREATE TABLE public.movies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title_uz TEXT NOT NULL,
  title_original TEXT,
  poster_url TEXT,
  banner_url TEXT,
  genre TEXT[] DEFAULT '{}',
  year INTEGER,
  country TEXT,
  duration INTEGER,
  rating NUMERIC(3,1) DEFAULT 0,
  description TEXT,
  telegram_url TEXT,
  quality TEXT DEFAULT 'HD',
  is_featured BOOLEAN DEFAULT false,
  views_count INTEGER DEFAULT 0,
  tg_file_id TEXT,
  video_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.movies TO anon, authenticated;
GRANT ALL ON public.movies TO service_role;
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Movies are public" ON public.movies FOR SELECT USING (true);

CREATE TABLE public.reels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  movie_id UUID REFERENCES public.movies(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reels TO anon, authenticated;
GRANT ALL ON public.reels TO service_role;
ALTER TABLE public.reels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reels are public" ON public.reels FOR SELECT USING (true);

CREATE TABLE public.banners (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  image_url TEXT NOT NULL,
  title TEXT,
  subtitle TEXT,
  movie_id UUID REFERENCES public.movies(id) ON DELETE SET NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.banners TO anon, authenticated;
GRANT ALL ON public.banners TO service_role;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Banners are public" ON public.banners FOR SELECT USING (true);

CREATE TABLE public.click_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  movie_id UUID REFERENCES public.movies(id) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.click_stats TO anon, authenticated;
GRANT ALL ON public.click_stats TO service_role;
ALTER TABLE public.click_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Stats are public" ON public.click_stats FOR SELECT USING (true);

CREATE TABLE public.bot_users (
  telegram_id bigint PRIMARY KEY,
  username text,
  first_name text,
  watched_count integer NOT NULL DEFAULT 0,
  limit_count integer NOT NULL DEFAULT 10,
  xp integer NOT NULL DEFAULT 0,
  is_vip boolean NOT NULL DEFAULT false,
  vip_purchased_at timestamptz,
  vip_expires_at timestamptz,
  referred_by bigint,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_active_at timestamptz NOT NULL DEFAULT now(),
  is_blocked boolean NOT NULL DEFAULT false,
  awaiting_receipt boolean NOT NULL DEFAULT false,
  admin_state text
);
GRANT ALL ON public.bot_users TO service_role;
ALTER TABLE public.bot_users ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id bigint NOT NULL,
  referred_id bigint NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending',
  day10_check_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.referrals TO service_role;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL,
  file_id text,
  amount integer NOT NULL DEFAULT 49900,
  months_granted integer NOT NULL DEFAULT 3,
  status text NOT NULL DEFAULT 'pending',
  reviewed_at timestamptz,
  reviewed_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.watch_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL,
  movie_id uuid REFERENCES public.movies(id) ON DELETE SET NULL,
  title text,
  watched_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.watch_log TO service_role;
ALTER TABLE public.watch_log ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value text
);
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO public.app_settings(key, value) VALUES
  ('vip_price', '49900'),
  ('vip_price_label', '4.99$ / 3 oy'),
  ('vip_months', '3'),
  ('free_limit', '10'),
  ('card_number', '8600 0000 0000 0000'),
  ('card_owner', 'TASVR ONLINE'),
  ('admin_telegram_id', '7432319028'),
  ('bot_username', 'KinoSet_bot');

CREATE INDEX idx_movies_featured ON public.movies(is_featured) WHERE is_featured = true;
CREATE INDEX idx_movies_created ON public.movies(created_at DESC);
CREATE INDEX idx_click_stats_movie ON public.click_stats(movie_id);
CREATE INDEX idx_watch_log_user ON public.watch_log(telegram_id, watched_at DESC);
CREATE INDEX idx_payments_status ON public.payments(status, created_at DESC);
