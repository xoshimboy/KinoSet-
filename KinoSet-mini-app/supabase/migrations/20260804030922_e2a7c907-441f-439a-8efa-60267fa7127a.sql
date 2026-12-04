CREATE TABLE IF NOT EXISTS public.genre_images (
  slug TEXT PRIMARY KEY,
  image_url TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.genre_images TO anon;
GRANT SELECT ON public.genre_images TO authenticated;
GRANT ALL ON public.genre_images TO service_role;
ALTER TABLE public.genre_images ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "genre images are public" ON public.genre_images;
CREATE POLICY "genre images are public" ON public.genre_images FOR SELECT TO anon, authenticated USING (true);