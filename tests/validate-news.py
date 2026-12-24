"""Offline editor check (Python standard library only): python tests/validate-news.py"""
from pathlib import Path
import csv,re,sys,datetime
from collections import Counter
from urllib.parse import urlsplit,unquote
root=Path(__file__).resolve().parent.parent
fields='id date category title_en title_vi summary_en summary_vi body_en body_vi image image_alt_en image_alt_vi source_url source_label_en source_label_vi featured status'.split()
categories='research-highlights awards-recognition academic-engagement partnerships member-achievements research-innovation events-announcements'.split()
errors=[]
def fail(msg):errors.append(msg)
def valid_date(s):
 if re.fullmatch(r'\d{4}',s):return 1900<=int(s)<=2100
 try:return bool(re.fullmatch(r'\d{4}-\d{2}-\d{2}',s) and datetime.date.fromisoformat(s))
 except ValueError:return False
def local(path):
 p=(root/unquote(path)).resolve()
 return p.is_relative_to(root) and p.is_file()
with (root/'data/news.csv').open(encoding='utf-8-sig',newline='') as f:
 reader=csv.DictReader(f)
 if reader.fieldnames!=fields:fail('CSV header differs from the documented schema')
 seen=set();counts=Counter();drafts=0
 for row in reader:
  if None in row or any(row.get(k) is None for k in fields):fail(f'Line {reader.line_num}: invalid column count');continue
  row={k:v.strip() for k,v in row.items()};name=row['id']
  if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',name) or name in seen:fail('Invalid or duplicate ID: '+name)
  seen.add(name)
  if row['status']=='draft':drafts+=1;continue
  if row['status']!='published':fail('Invalid status: '+name);continue
  counts[row['category']]+=1
  if row['category'] not in categories:fail('Invalid category: '+name)
  if not valid_date(row['date']):fail('Invalid date: '+name)
  if row['featured'] not in ('yes','no'):fail('Invalid featured: '+name)
  for k in ('title_en','title_vi','summary_en','summary_vi','body_en','body_vi','source_url','source_label_en','source_label_vi'):
   if not row[k]:fail(f'Missing {k}: {name}')
  source=row['source_url']
  try:
   u=urlsplit(source)
   if source.startswith('//') or '\\' in source or any(ord(c)<32 for c in source) or u.username or u.password:fail('Unsafe source: '+name)
   elif u.scheme and (u.scheme not in ('http','https') or not u.netloc):fail('Unsafe source: '+name)
   elif not u.scheme and not local(u.path):fail('Missing local source: '+name)
  except ValueError:fail('Invalid source URL: '+name)
  if row['image']:
   if not re.fullmatch(r'assets/[a-zA-Z0-9_./-]+\.(?:webp|jpe?g|png|avif)',row['image'],re.I) or '..' in row['image'] or not local(row['image']):fail('Invalid or missing image: '+name)
   if not row['image_alt_en'] or not row['image_alt_vi']:fail('Missing bilingual image alt: '+name)
print(f'{sum(counts.values())} published; {drafts} draft(s)')
for category in categories:print(f'{category}: {counts[category]}')
if errors:
 for error in errors:print('ERROR:',error)
else:print('PASS: CSV schema, IDs, dates, required fields and local source/image paths.')
sys.exit(bool(errors))
