CREATE TABLE public.movie_parts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  movie_id UUID NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  part_number INT NOT NULL,
  title TEXT,
  tg_file_id TEXT,
  video_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (movie_id, part_number)
);
GRANT SELECT ON public.movie_parts TO anon;
GRANT SELECT ON public.movie_parts TO authenticated;
GRANT ALL ON public.movie_parts TO service_role;
ALTER TABLE public.movie_parts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "movie_parts_public_read" ON public.movie_parts FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.ads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  image_url TEXT,
  video_url TEXT,
  link_url TEXT,
  duration_seconds INT NOT NULL DEFAULT 15,
  reward_xp INT NOT NULL DEFAULT 2,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ads TO anon;
GRANT SELECT ON public.ads TO authenticated;
GRANT ALL ON public.ads TO service_role;
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ads_public_read" ON public.ads FOR SELECT TO anon, authenticated USING (is_active);

INSERT INTO public.ads (title, image_url, link_url, duration_seconds, reward_xp, sort_order)
VALUES ('TASVR ONLINE VIP', 'https://picsum.photos/seed/adv1/800/450', 'https://t.me/KinoSet_bot?start=vip', 15, 2, 0);