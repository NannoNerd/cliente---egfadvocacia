# EGF original news import

Source: attached `egf-advocacia.zip`, independently verified against every one of the 114 SHA-256 Git objects in commit `9a568349bfe62a896a69eb0d496339ecb4a0393808cd19ac42c92c9427fb76b9`.

## Reproduction

1. Apply the schema and privilege migrations in `drizzle/migrations` through the Lovable Cloud migration workflow.
2. Extract the source ZIP into a temporary folder.
3. Run `python3 scripts/import-egf.py /absolute/path/to/egf-advocacia --news-json db/original-exports/egf-noticias.json --offices-json db/original-exports/egf-escritorios.json` (Python + BeautifulSoup required). The owner's JSON exports validate every catalog field, exact article HTML, home summary/image description, and all offices before any seed files are written. It regenerates the original source copy, media, CSV, manifest and `db/egf-news.sql` directly from the supplied HTML without executing source JavaScript.
4. Apply `db/egf-news.sql` using an authorized infrastructure database session. It contains all 37 original records, published, and uses the original path as its unique key with an idempotent upsert. It is kept outside managed migration history because bulk records were loaded through the managed CSV import rather than hand-editing generated Drizzle migrations.

For this preview, the schema was applied through Lovable Cloud migrations and the CSV was imported through the sandbox's managed insert connection. No write endpoint, browser write privileges or administrator interface is shipped.

## Owner JSON validation

The supplied JSONs are preserved as offline source material in `db/original-exports`, outside the app bundles. Run `python3 scripts/validate-egf.py` to compare them with the generated CSV and original offices array; run `python3 -m unittest discover -s scripts -p 'test_*.py'` for regression checks. The validator also outputs a checksum covering every imported database field; `db/verify-egf-news.sql` computes its counterpart through a read-only query in Lovable Cloud. Both matched `d8bdb61e73a6b58d56f289bbe89f98d8` for all 37 records. The existing seed already agrees with the JSONs, so no duplicate import or schema change is needed.

`article_html: null` stays null in the catalog export. The existing database splits articles into an HTML shell and an interior: for this original zero-byte page, both are empty strings and `source_complete` is false. Reconstructing it returns an empty document, not a generated placeholder. Listing metadata remains published and unchanged.

## Fidelity and known source issues

- The original `posts/2025/08/2025-08-09-justica-fixa-prazo-inss-analise-acrescimo.html` has **zero bytes** in both ZIP and commit. The owner confirmed this is also the original domain's state and supplied `article_html: null`. Its published listing metadata, path and image remain intact; its detail stays empty. This is intentional preservation, not missing content awaiting delivery.
- The 24-office `offices` array in `script.js` is preserved byte-for-byte. A separate original city-change listener references an undefined `escritoriosData` variable, producing a browser error; later listeners still display offices. This public behavior was not silently changed: correction awaits owner approval.
- Original diagnostics about missing hero or dark-mode controls on pages without those elements are retained with the original script.
- Original per-page footer variants are retained; no new common footer was substituted.
- The three home cards retain their distinct original summaries and markup. New news falls back to listing metadata where no home-specific values exist.
- Original HTML article shells and article interiors are stored separately; detail reads join them without HTML reserialization. New articles without an original shell use the original latest-article layout and root-relative media/navigation paths.
