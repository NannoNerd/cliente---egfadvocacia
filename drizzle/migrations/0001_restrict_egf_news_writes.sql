REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.news FROM anon, authenticated;
GRANT SELECT ON public.news TO anon, authenticated;
GRANT ALL ON public.news TO service_role;
