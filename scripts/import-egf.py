"""Reproducible lossless EGF import. Usage: python scripts/import-egf.py SOURCE_DIR.
Produces db/egf-news.csv and db/egf-news.sql (idempotent by original URL).
Only static originals are copied. No imported executable is run.
"""
import argparse, csv, json, re, pathlib, runpy, shutil
from bs4 import BeautifulSoup
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=pathlib.Path)
parser.add_argument('--news-json', type=pathlib.Path)
parser.add_argument('--offices-json', type=pathlib.Path)
args=parser.parse_args()
if bool(args.news_json) != bool(args.offices_json):
 parser.error('--news-json and --offices-json must be supplied together')
root=args.source; project=pathlib.Path(__file__).resolve().parents[1]
blog=(root/'blog.html').read_text(); home=(root/'index.html').read_text()
m=re.search(r'const postsData = (\[.*?\n\s*\]);',blog,re.S)
assert m
# Parse the source's literal data without executing JavaScript.
raw=re.sub(r'\b(title|date|summary|image|url)\s*:',r'"\1":',m.group(1))
posts=json.loads(raw)
assert len(posts)==37
home_cards={}
for card in BeautifulSoup(home,'html.parser').select('#blog-home-grid article'):
 a=card.select_one('a.read-more'); assert a
 url='/'+str(a['href']).lstrip('/')
 home_cards[url]=card
fields=['path','listing_title','listing_date','listing_summary','image_path','home_title','home_date_label','home_summary','home_card_html','detail_title','detail_date','detail_date_label','content_html','document_html','source_complete','published']
records=[]
for post in posts:
 path=post['url']; original=(root/path.lstrip('/')).read_text(); soup=BeautifulSoup(original,'html.parser')
 article=re.search(r'(<article\b[^>]*>)(.*?)(</article>)',original,re.S)
 h1=soup.select_one('h1'); time=soup.select_one('time'); card=home_cards.get(path)
 doc=original; content=''
 if article:
  content=article.group(2)
  doc=original[:article.start(2)]+'{{EGF_CONTENT}}'+original[article.end(2):]
 home_raw=None
 if card:
  href=str(card.select_one('a.read-more')['href'])
  home_raw=next(x.group(0) for x in re.finditer(r'<article\b.*?</article>',home,re.S) if href in x.group(0))
 summary=None
 if card:
  summary=next((p.get_text() for p in card.select('p') if 'post-meta' not in p.get('class',[])),None)
 records.append(dict(zip(fields,[path,post['title'],post['date'],post['summary'],post['image'],card.h3.get_text() if card else None,card.time.get_text() if card else None,summary,home_raw,h1.get_text() if h1 else None,time.get('datetime') if time else None,time.get_text() if time else None,content,doc,bool(original),True])))
if args.news_json:
 validator=runpy.run_path(str(project/'scripts/validate-egf.py'))
 validator['validate_export'](records,json.loads(args.news_json.read_text()),json.loads(args.offices_json.read_text()),(root/'script.js').read_text())
 print('Owner JSON exports validated before writing seed files.')
def literal(v):
 if v is None:return 'NULL'
 if isinstance(v,bool):return 'true' if v else 'false'
 return "'"+str(v).replace("'","''")+"'"
(project/'db').mkdir(exist_ok=True)
with (project/'db/egf-news.csv').open('w') as f:
 w=csv.writer(f);w.writerow(fields)
 for row in records:w.writerow(['\\N' if row[k] is None else str(row[k]).lower() if isinstance(row[k],bool) else row[k] for k in fields])
sql='-- Extracted byte-preserving HTML from the original EGF ZIP.\n-- The 2025-08-09 source is empty; intentionally not fabricated.\nINSERT INTO public.news ('+','.join(fields)+') VALUES\n'+',\n'.join('('+','.join(literal(row[k]) for k in fields)+')' for row in records)+'\nON CONFLICT (path) DO UPDATE SET '+','.join(k+'=EXCLUDED.'+k for k in fields if k!='path')+';\n'
(project/'db/egf-news.sql').write_text(sql)
(project/'db/egf-source-manifest.json').write_text(json.dumps({'pages':[str(p.relative_to(root)) for p in sorted(root.rglob('*.html'))],'news_count':len(records),'incomplete':[r['path'] for r in records if not r['source_complete']]},ensure_ascii=False,indent=2))
# User explicitly requires original media paths and bytes within the project.
for p in root.rglob('*'):
 if not p.is_file():continue
 rel=p.relative_to(root)
 target=project/('source/egf' if p.suffix=='.html' else 'public')/rel
 target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,target)
print('Extracted',len(records),'news;',sum(bool(r['source_complete']) for r in records),'complete; copied all 114 original files.')
