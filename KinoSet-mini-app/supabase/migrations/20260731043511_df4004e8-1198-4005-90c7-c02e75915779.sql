-- 1) ADS: scheduling + placement
ALTER TABLE public.ads
  ADD COLUMN IF NOT EXISTS starts_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ends_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS placement TEXT NOT NULL DEFAULT 'both';

-- 2) MOVIES: category
ALTER TABLE public.movies
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'kino';

CREATE INDEX IF NOT EXISTS movies_category_idx ON public.movies (category);

-- demo kinolarga turkum va yangi afisha
UPDATE public.movies
SET category = (ARRAY['kino','serial','multfilm','anime'])[1 + (abs(hashtext(id::text)) % 4)]
WHERE category = 'kino';

UPDATE public.movies
SET poster_url = 'https://picsum.photos/seed/poster' || replace(id::text, '-', '') || '/500/750'
WHERE poster_url IS NULL OR poster_url LIKE '%picsum%';

UPDATE public.movies
SET banner_url = 'https://picsum.photos/seed/banner' || replace(id::text, '-', '') || '/1200/675'
WHERE banner_url IS NULL OR banner_url LIKE '%picsum%';

-- 3) PROMO CODES
CREATE TABLE IF NOT EXISTS public.promo_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  reward_movies INTEGER NOT NULL DEFAULT 5,
  reward_xp INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 100,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT ALL ON public.promo_codes TO service_role;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.promo_redemptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  promo_id UUID NOT NULL REFERENCES public.promo_codes(id) ON DELETE CASCADE,
  telegram_id BIGINT,
  device_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS promo_redemptions_tg_idx
  ON public.promo_redemptions (promo_id, telegram_id) WHERE telegram_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS promo_redemptions_dev_idx
  ON public.promo_redemptions (promo_id, device_id) WHERE device_id IS NOT NULL;

GRANT ALL ON public.promo_redemptions TO service_role;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$
LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS update_promo_codes_updated_at ON public.promo_codes;
CREATE TRIGGER update_promo_codes_updated_at
  BEFORE UPDATE ON public.promo_codes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4) SETTINGS
INSERT INTO public.app_settings (key, value) VALUES
  ('site_url', 'https://kinoset.lovable.app'),
  ('required_channels', ''),
  ('force_sub_enabled', '0')
ON CONFLICT (key) DO NOTHING;