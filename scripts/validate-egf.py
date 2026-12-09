"""Validate EGF import records against the owner's original JSON exports.

Run: python3 scripts/validate-egf.py
No database writes, source execution, HTML normalization or generated history edits.
"""
import csv
import hashlib
import html
import json
import pathlib
import re

PROJECT = pathlib.Path(__file__).resolve().parents[1]
FIELDS = ['path', 'listing_title', 'listing_date', 'listing_summary', 'image_path',
          'home_title', 'home_date_label', 'home_summary', 'home_card_html',
          'detail_title', 'detail_date', 'detail_date_label', 'content_html',
          'document_html', 'source_complete', 'published']
EMPTY_PATH = '/posts/2025/08/2025-08-09-justica-fixa-prazo-inss-analise-acrescimo.html'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load_csv(path):
    with path.open() as file:
        return [{key: None if value == '\\N' else value == 'true'
                 if key in ('published', 'source_complete') else value
                 for key, value in row.items()} for row in csv.DictReader(file)]


def validate_export(records, news, offices, script):
    require(len(news) == len(records) == 37, 'Expected exactly 37 news records')
    require(len({row['path'] for row in records}) == 37, 'Duplicate imported path')
    require(len({row['url'] for row in news}) == 37, 'Duplicate catalog path')
    indexed = {row['path']: row for row in records}
    require(set(indexed) == {row['url'] for row in news}, 'Catalog paths differ')
    empty = [row['url'] for row in news if row['article_html'] is None]
    require(empty == [EMPTY_PATH], 'Only the original 2025-08-09 article may be empty')
    mapping = {'title': 'listing_title', 'date': 'listing_date',
               'summary': 'listing_summary', 'image': 'image_path',
               'detail_title': 'detail_title', 'detail_date': 'detail_date',
               'homepage_summary': 'home_summary', 'published': 'published'}
    for item in news:
        row = indexed[item['url']]
        for exported, imported in mapping.items():
            require(item[exported] == row[imported], f"{item['url']}: {exported} differs")
        document = row['document_html'].replace('{{EGF_CONTENT}}', row['content_html'])
        article = re.search(r'<article\b.*?</article>', document, re.S)
        require(item['article_html'] == (article.group() if article else None),
                f"{item['url']}: article HTML differs")
        if item['article_html'] is None:
            require(document == '' and row['content_html'] == '' and not row['source_complete'],
                    'Original empty article must remain zero bytes')
        else:
            require(row['source_complete'] is True, 'Complete source flagged incomplete')
        card = row['home_card_html'] or ''
        image = re.search(r'<img\b[^>]*\balt="([^"]*)"', card)
        require(item['homepage_image_alt'] == (html.unescape(image[1]) if image else None),
                f"{item['url']}: homepage image alt differs")
    block = re.search(r'const offices = (\[.*?\]);', script, re.S)
    require(block is not None, 'Original offices array missing')
    literals = re.findall(r'\{[^{}]*\}', block[1])
    extracted = [json.loads(re.sub(r'\b(estado|cidade|endereco|telefone|email)\s*:',
                                  r'"\1":', literal)) for literal in literals]
    require(len(offices) == len(extracted) == 24, 'Expected exactly 24 offices')
    require(extracted == offices, 'Original public office records differ')


def database_checksum(records):
    """Matches PostgreSQL md5(string_agg(md5(concat_ws(chr(31), ...)), '')).

    Includes every imported column, not just counts or representative records.
    """
    def value(item):
        return '\\N' if item is None else str(item).lower() if isinstance(item, bool) else item
    hashes = [hashlib.md5('\x1f'.join(value(row[key]) for key in FIELDS).encode()).hexdigest()
              for row in sorted(records, key=lambda row: row['path'])]
    return hashlib.md5(''.join(hashes).encode()).hexdigest()


if __name__ == '__main__':
    exports = PROJECT / 'db/original-exports'
    records = load_csv(PROJECT / 'db/egf-news.csv')
    validate_export(records, json.loads((exports / 'egf-noticias.json').read_text()),
                    json.loads((exports / 'egf-escritorios.json').read_text()),
                    (PROJECT / 'public/script.js').read_text())
    print('Validated 37 catalog records, 36 exact article HTMLs, 1 null article, 24 offices.')
    print('Expected database checksum:', database_checksum(records))
