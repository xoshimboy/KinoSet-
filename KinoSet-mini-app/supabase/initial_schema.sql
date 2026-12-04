BEGIN;

CREATE SEQUENCE public.movie_code_seq START 800;

CREATE TABLE public.movies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_uz text NOT NULL,
  title_original text,
  poster_url text,
  banner_url text,
  genre text[] DEFAULT '{}',
  year integer,
  country text,
  duration integer,
  rating numeric(3,1) DEFAULT 0,
  description text,
  telegram_url text,
  quality text DEFAULT 'HD',
  is_featured boolean DEFAULT false,
  views_count integer DEFAULT 0,
  tg_file_id text,
  video_url text,
  is_published boolean NOT NULL DEFAULT true,
  category text NOT NULL DEFAULT 'kino',
  code integer DEFAULT nextval('public.movie_code_seq') UNIQUE,
  channel_message_id bigint,
  channel_posted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, video_url text NOT NULL,
  thumbnail_url text, movie_id uuid REFERENCES public.movies(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), image_url text NOT NULL, title text, subtitle text,
  movie_id uuid REFERENCES public.movies(id) ON DELETE SET NULL, sort_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.click_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), movie_id uuid REFERENCES public.movies(id) ON DELETE CASCADE,
  clicked_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.bot_users (
  telegram_id bigint PRIMARY KEY, username text, first_name text,
  watched_count integer NOT NULL DEFAULT 0, limit_count integer NOT NULL DEFAULT 10,
  xp integer NOT NULL DEFAULT 0, is_vip boolean NOT NULL DEFAULT false,
  vip_purchased_at timestamptz, vip_expires_at timestamptz, referred_by bigint,
  joined_at timestamptz NOT NULL DEFAULT now(), last_active_at timestamptz NOT NULL DEFAULT now(),
  is_blocked boolean NOT NULL DEFAULT false, awaiting_receipt boolean NOT NULL DEFAULT false,
  admin_state text
);
CREATE TABLE public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), referrer_id bigint NOT NULL,
  referred_id bigint NOT NULL UNIQUE, status text NOT NULL DEFAULT 'pending',
  day10_check_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), telegram_id bigint NOT NULL, file_id text,
  amount integer NOT NULL DEFAULT 49900, months_granted integer NOT NULL DEFAULT 3,
  status text NOT NULL DEFAULT 'pending', reviewed_at timestamptz, reviewed_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.watch_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), telegram_id bigint NOT NULL,
  movie_id uuid REFERENCES public.movies(id) ON DELETE SET NULL, title text,
  watched_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.app_settings (key text PRIMARY KEY, value text);
CREATE TABLE public.movie_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  part_number integer NOT NULL, title text, tg_file_id text, video_url text,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (movie_id, part_number)
);
CREATE TABLE public.ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, image_url text,
  video_url text, link_url text, duration_seconds integer NOT NULL DEFAULT 15,
  reward_xp integer NOT NULL DEFAULT 2, is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0, starts_at timestamptz, ends_at timestamptz,
  placement text NOT NULL DEFAULT 'both', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.promo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE,
  reward_movies integer NOT NULL DEFAULT 5, reward_xp integer NOT NULL DEFAULT 0,
  max_uses integer NOT NULL DEFAULT 100, used_count integer NOT NULL DEFAULT 0,
  expires_at timestamptz, is_active boolean NOT NULL DEFAULT true, note text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.promo_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), promo_id uuid NOT NULL REFERENCES public.promo_codes(id) ON DELETE CASCADE,
  telegram_id bigint, device_id text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.bot_saved (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), telegram_id bigint NOT NULL,
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (telegram_id, movie_id)
);
CREATE TABLE public.movie_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), telegram_id bigint NOT NULL, text text NOT NULL,
  status text NOT NULL DEFAULT 'new', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.genre_images (slug text PRIMARY KEY, image_url text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());

CREATE INDEX idx_movies_featured ON public.movies(is_featured) WHERE is_featured = true;
CREATE INDEX idx_movies_created ON public.movies(created_at DESC);
CREATE INDEX movies_category_idx ON public.movies(category);
CREATE INDEX idx_click_stats_movie ON public.click_stats(movie_id);
CREATE INDEX idx_referrals_status ON public.referrals(status, day10_check_at);
CREATE INDEX idx_watch_log_user ON public.watch_log(telegram_id, watched_at DESC);
CREATE INDEX idx_payments_status ON public.payments(status, created_at DESC);
CREATE UNIQUE INDEX promo_redemptions_tg_idx ON public.promo_redemptions(promo_id, telegram_id) WHERE telegram_id IS NOT NULL;
CREATE UNIQUE INDEX promo_redemptions_dev_idx ON public.promo_redemptions(promo_id, device_id) WHERE device_id IS NOT NULL;

CREATE FUNCTION public.update_promo_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER update_promo_codes_updated_at BEFORE UPDATE ON public.promo_codes FOR EACH ROW EXECUTE FUNCTION public.update_promo_updated_at();

DO $$
DECLARE name text;
BEGIN
  FOREACH name IN ARRAY ARRAY['movies','reels','banners','click_stats','bot_users','referrals','payments','watch_log','app_settings','movie_parts','ads','promo_codes','promo_redemptions','bot_saved','movie_requests','genre_images'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', name);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', name);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', name);
  END LOOP;
END $$;
GRANT USAGE, SELECT ON SEQUENCE public.movie_code_seq TO service_role;
GRANT SELECT ON public.movies, public.reels, public.banners, public.movie_parts, public.ads, public.genre_images TO anon, authenticated;
CREATE POLICY movies_public_read ON public.movies FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY reels_public_read ON public.reels FOR SELECT TO anon, authenticated USING (movie_id IS NULL OR EXISTS (SELECT 1 FROM public.movies WHERE id = reels.movie_id));
CREATE POLICY banners_public_read ON public.banners FOR SELECT TO anon, authenticated USING (movie_id IS NULL OR EXISTS (SELECT 1 FROM public.movies WHERE id = banners.movie_id));
CREATE POLICY movie_parts_public_read ON public.movie_parts FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.movies WHERE id = movie_parts.movie_id));
CREATE POLICY ads_public_read ON public.ads FOR SELECT TO anon, authenticated USING (is_active AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at > now()));
CREATE POLICY genre_images_public_read ON public.genre_images FOR SELECT TO anon, authenticated USING (true);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('media', 'media', false, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

COMMIT;
