-- Read-only verification of every imported field against the validated original exports.
-- Expected: total = 37, imported_checksum = d8bdb61e73a6b58d56f289bbe89f98d8.
-- Regenerate the expected checksum with python3 scripts/validate-egf.py.
SELECT count(*) AS total,
  md5(string_agg(md5(concat_ws(chr(31),
    coalesce(path::text, E'\\N'),
    coalesce(listing_title::text, E'\\N'),
    coalesce(listing_date::text, E'\\N'),
    coalesce(listing_summary::text, E'\\N'),
    coalesce(image_path::text, E'\\N'),
    coalesce(home_title::text, E'\\N'),
    coalesce(home_date_label::text, E'\\N'),
    coalesce(home_summary::text, E'\\N'),
    coalesce(home_card_html::text, E'\\N'),
    coalesce(detail_title::text, E'\\N'),
    coalesce(detail_date::text, E'\\N'),
    coalesce(detail_date_label::text, E'\\N'),
    coalesce(content_html::text, E'\\N'),
    coalesce(document_html::text, E'\\N'),
    coalesce(source_complete::text, E'\\N'),
    coalesce(published::text, E'\\N')
  )), '' ORDER BY path COLLATE "C")) AS imported_checksum
FROM public.news;
