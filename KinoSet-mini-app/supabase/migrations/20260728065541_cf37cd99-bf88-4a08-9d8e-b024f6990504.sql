ALTER TABLE public.movies ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE public.movies ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;
ALTER TABLE public.bot_users ADD COLUMN IF NOT EXISTS admin_state text;