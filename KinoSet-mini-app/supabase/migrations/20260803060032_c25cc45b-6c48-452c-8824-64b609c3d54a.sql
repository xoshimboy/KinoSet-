CREATE SEQUENCE IF NOT EXISTS public.movie_code_seq START 800;

ALTER TABLE public.movies
  ADD COLUMN IF NOT EXISTS code integer,
  ADD COLUMN IF NOT EXISTS channel_message_id bigint,
  ADD COLUMN IF NOT EXISTS channel_posted_at timestamptz;

UPDATE public.movies SET code = nextval('public.movie_code_seq') WHERE code IS NULL;

ALTER TABLE public.movies ALTER COLUMN code SET DEFAULT nextval('public.movie_code_seq');
CREATE UNIQUE INDEX IF NOT EXISTS movies_code_key ON public.movies (code);

CREATE TABLE IF NOT EXISTS public.bot_saved (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL,
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (telegram_id, movie_id)
);

GRANT ALL ON public.bot_saved TO service_role;
ALTER TABLE public.bot_saved ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.movie_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL,
  text text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.movie_requests TO service_role;
ALTER TABLE public.movie_requests ENABLE ROW LEVEL SECURITY;