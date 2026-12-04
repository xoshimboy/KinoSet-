CREATE TABLE public.bot_users (
  telegram_id bigint PRIMARY KEY,
  username text,
  first_name text,
  watched_count integer NOT NULL DEFAULT 0,
  limit_count integer NOT NULL DEFAULT 10,
  xp integer NOT NULL DEFAULT 0,
  is_vip boolean NOT NULL DEFAULT false,
  vip_purchased_at timestamptz,
  referred_by bigint,
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_active_at timestamptz NOT NULL DEFAULT now(),
  is_blocked boolean NOT NULL DEFAULT false,
  awaiting_receipt boolean NOT NULL DEFAULT false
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
  amount integer NOT NULL DEFAULT 8000,
  movies_granted integer NOT NULL DEFAULT 100,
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
  ('vip_price', '8000'),
  ('vip_movies', '100'),
  ('free_limit', '10'),
  ('referral_bonus', '2'),
  ('card_number', '8600 0000 0000 0000'),
  ('card_owner', 'TASVR ONLINE'),
  ('admin_telegram_id', ''),
  ('bot_username', 'KinoSet_bot');

ALTER TABLE public.movies ADD COLUMN IF NOT EXISTS tg_file_id text;

CREATE INDEX idx_referrals_status ON public.referrals(status, day10_check_at);
CREATE INDEX idx_watch_log_user ON public.watch_log(telegram_id, watched_at DESC);
CREATE INDEX idx_payments_status ON public.payments(status, created_at DESC);