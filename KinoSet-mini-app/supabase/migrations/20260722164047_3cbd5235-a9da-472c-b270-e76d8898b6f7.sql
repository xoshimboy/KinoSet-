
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

CREATE INDEX idx_movies_featured ON public.movies(is_featured) WHERE is_featured = true;
CREATE INDEX idx_movies_created ON public.movies(created_at DESC);
CREATE INDEX idx_click_stats_movie ON public.click_stats(movie_id);
