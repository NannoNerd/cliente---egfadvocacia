CREATE TABLE public.news (
 path text PRIMARY KEY,
 listing_title text NOT NULL,
 listing_date date NOT NULL,
 listing_summary text NOT NULL DEFAULT '',
 image_path text NOT NULL,
 home_title text,
 home_date_label text,
 home_summary text,
 home_card_html text,
 detail_title text,
 detail_date date,
 detail_date_label text,
 content_html text NOT NULL DEFAULT '',
 document_html text,
 source_complete boolean NOT NULL DEFAULT true,
 published boolean NOT NULL DEFAULT false
);
GRANT SELECT ON public.news TO anon, authenticated;
GRANT ALL ON public.news TO service_role;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read published news" ON public.news FOR SELECT TO anon, authenticated USING (published = true);
CREATE INDEX news_published_date_idx ON public.news (listing_date DESC, path) WHERE published = true;
COMMENT ON TABLE public.news IS 'Original EGF news. Public reads only published rows. Writes are infrastructure-only. Original empty article remains empty until the owner supplies it.';
