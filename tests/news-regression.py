"""Browser tests for News on a GitHub Pages-like subdirectory. No remote writes."""
from pathlib import Path
import csv,io,json,os,sys
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def copyfile(self,source,outputfile):
  try:super().copyfile(source,outputfile)
  except (BrokenPipeError,ConnectionResetError):pass  # Navigation can cancel a lazy image request.
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root.parent)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/{root.name}/'
results=[]
def check(name,fn):
 try:fn();results.append({'test':name,'status':'PASS'});print('PASS',name,flush=True)
 except Exception as e:results.append({'test':name,'status':'FAIL','detail':str(e)});print('FAIL',name,str(e),flush=True)
def need(value,msg):
 if not value:raise AssertionError(msg)
with sync_playwright() as p:
 opt={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.getenv('CHROMIUM_EXECUTABLE'):opt['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=p.chromium.launch(**opt);context=browser.new_context(viewport={'width':1280,'height':850});page=context.new_page();errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and r.url.startswith(base) else None)
 def go(path):
  errors.clear();page.goto(base+path,wait_until='networkidle')
 def language(code='en'):
  if page.locator('html').get_attribute('lang')!=code:
   page.locator('#sl-language-toggle').click();page.wait_for_function(f'document.documentElement.lang==="{code}"')
 def cards(n):
  page.wait_for_function(f'document.querySelectorAll("#news-list .sl-news-card").length==={n}')
  need(page.locator('#news-list .sl-news-card').count()==n,'Unexpected number of news cards')
 def width_check(path,w):
  page.set_viewport_size({'width':w,'height':850});go(path);language()
  need(page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'Horizontal overflow')
  need(page.locator('#sl-global').bounding_box()['height']<100,'Header oversized')
  need(not errors,str(errors))
  fit=page.locator('.sl-news-grid .sl-news-image img').evaluate_all("""es=>es.every(e=>{const a=e.getBoundingClientRect(),f=e.closest('figure').getBoundingClientRect(),b=e.closest('.sl-news-card').querySelector('.sl-news-card-body').getBoundingClientRect();return a.top>=f.top-1&&a.bottom<=f.bottom+1&&a.left>=f.left-1&&a.right<=f.right+1&&b.right<=f.left+1})""")
  need(fit,'Thumbnail overflow or text overlap')
 for w in (320,390,768,1280,1920):
  check('News archive layout '+str(w)+'px',lambda w=w:width_check('news.html',w))
 for w in (320,390,1280):
  check('News article layout '+str(w)+'px',lambda w=w:width_check('news.html?article=founder-top-2-percent-2026',w))
 def home():
  page.set_viewport_size({'width':1280,'height':850});go('index.html');language()
  need(page.locator('#sl-news-preview .sl-news-card').count()==3,'Expected exactly 3 home updates')
  need(page.locator('#sl-nav details').count()==5,'Top-level menus changed')
  need(page.locator('#sl-nav details').first.locator('a[href$="news.html"]').count()==1,'News not under About')
  language('vi');need(page.locator('#sl-news-preview h2').inner_text()=='Tin tức mới','VI preview not translated')
  page.goto(base+'index.html#about');page.wait_for_load_state('networkidle')
  need(page.locator('#sl-news-preview').count()==0,'Leaked news preview into route')
  page.goto(base+'index.html');page.wait_for_load_state('networkidle')
  need(page.locator('#sl-news-preview').count()==1 and page.locator('#sl-news-preview .sl-news-card').count()==3,'Preview not restored')
  language('en')
  page.locator('#sl-news-preview .sl-news-all').click();page.wait_for_load_state('networkidle')
  cards(4)
 check('Homepage: three updates, five menu groups, locale and route-safe mounting',home)
 def nav():
  go('student-services/index.html');language()
  page.locator('#sl-nav details').first.locator('summary').click()
  a=page.locator('#sl-nav details').first.locator('a[href$="news.html"]')
  need(a.get_attribute('href')==base+'news.html','Nested base path wrong')
  a.click();page.wait_for_load_state('networkidle');cards(4)
  need(page.locator('#sl-nav a[aria-current=page]').text_content()=='News','News active state missing')
 check('Nested page navigation and active menu highlight',nav)
 def filter_all():
  go('news.html');language();cards(4)
  need(page.locator('#news-category option').count()==8,'Missing 7 categories + all')
  for category,n in [('awards-recognition',3),('events-announcements',1),('research-highlights',0),('academic-engagement',0),('partnerships',0),('member-achievements',0),('research-innovation',0)]:
   page.locator('#news-category').select_option(category);cards(n)
   if n==0:need('No published news' in page.locator('#news-list').inner_text(),'Empty state missing')
   need('category='+category in page.url,'Category URL missing')
  page.locator('#news-clear').click();cards(4)
 check('All seven category filters, honest empty states, URL state and reset',filter_all)
 def query():
  go('news.html');language('vi');page.locator('#news-category').select_option('awards-recognition')
  page.locator('#news-query').fill('nha sang lap');cards(3)
  need('Tin tức' in page.title(),'VI page title missing')
  page.locator('#news-query').fill('2025');cards(2) # 2026 Scholarly Index impact window 2021–2025 + 2025 recognition
  page.locator('#news-query').fill('zz-not-a-story');cards(0)
  need('Không tìm thấy tin' in page.locator('#news-list').inner_text(),'No-result state missing')
  language('en');need(page.locator('#news-query').input_value()=='zz-not-a-story','Search lost after language switch')
  page.locator('#news-clear').click();cards(4)
 check('Bilingual accent-insensitive search, category combination and language persistence',query)
 def article():
  go('news.html?category=awards-recognition&q=TopSciNet');language();cards(2)
  page.locator('#news-list .sl-news-card').first.click();page.wait_for_load_state('networkidle')
  need('article=founder-top-2-percent-' in page.url,'Article direct URL missing')
  need('Top 2%' in page.locator('h1').inner_text(),'Article heading missing')
  need('2026' in page.locator('time').inner_text(),'Year-only evidence date altered')
  need(page.locator('.sl-news-source').get_attribute('href').startswith(base+'assets/'),'Source missing')
  need(page.locator('.sl-news-evidence img').evaluate('e=>e.complete && e.naturalWidth>0'),'Evidence image failed')
  language('vi');need('Nhà sáng lập' in page.locator('h1').inner_text(),'Article translation absent')
  need('Nhà sáng lập' in page.locator('meta[name=description]').get_attribute('content') or 'Theo hồ sơ' in page.locator('meta[name=description]').get_attribute('content'),'Translated metadata absent')
  page.locator('.sl-news-back').click();page.wait_for_load_state('networkidle');cards(2)
  need(page.locator('#news-category').input_value()=='awards-recognition' and page.locator('#news-query').input_value()=='TopSciNet','Back lost context')
  language('en')
 check('Shareable article link, evidence, localized headline/meta and return filters',article)
 def bad():
  go('news.html?article=not-a-real-id');language()
  need('Article not found' in page.locator('h1').inner_text(),'Missing not-found page')
  need(page.locator('.sl-news-back').is_visible(),'No return link')
 check('Invalid article ID handled gracefully',bad)
 def clipboard():
  context.grant_permissions(['clipboard-read','clipboard-write'])
  go('news.html?article=founder-top-2-percent-2026');language()
  page.get_by_role('button',name='Copy article link').click()
  page.wait_for_function("document.querySelector('.sl-news-share-status').textContent==='Link copied.'")
  need(page.evaluate('navigator.clipboard.readText()')==base+'news.html?article=founder-top-2-percent-2026','Copied link incorrect')
 check('Copy article link copies canonical article URL',clipboard)
 def global_search():
  go('index.html');language();page.locator('.sl-search-trigger').click()
  page.locator('#sl-search-filter').select_option('news');page.locator('#sl-search-input').fill('TopSciNet')
  page.wait_for_function("document.querySelectorAll('#sl-search-results a').length===2")
  need(page.locator('#sl-search-results a').first.get_attribute('href').startswith(base+'news.html?article='),'Result points to wrong route')
  page.locator('#sl-search-results a').first.click();page.wait_for_load_state('networkidle')
  need('Top 2%' in page.locator('h1').inner_text(),'Search result not navigated')
 check('Global Search indexes published articles with direct links',global_search)
 def csv_fixture(status='draft',url='assets/top2per2025.webp',title='PRIVATE DRAFT TEST'):
  raw=(root/'data/news.csv').read_text(encoding='utf-8-sig')
  reader=csv.DictReader(io.StringIO(raw));data=list(reader);new=data[0].copy();new.update(id='draft-test',status=status,title_en=title,title_vi=title,source_url=url,featured='no')
  out=io.StringIO(newline='');w=csv.DictWriter(out,fieldnames=reader.fieldnames);w.writeheader();w.writerows(data+[new]);return out.getvalue()
 def draft():
  page.route('**/data/news.csv',lambda r:r.fulfill(status=200,content_type='text/csv',body=csv_fixture()))
  try:
   go('news.html');cards(4);need('PRIVATE DRAFT TEST' not in page.locator('body').inner_text(),'Draft visible')
   go('news.html?article=draft-test');need('Article not found' in page.locator('h1').inner_text(),'Draft article exposed')
   go('index.html');page.locator('.sl-search-trigger').click();page.locator('#sl-search-filter').select_option('news');page.locator('#sl-search-input').fill('PRIVATE DRAFT TEST')
   page.wait_for_function("document.getElementById('sl-search-status').textContent.includes('0 results')")
   need(page.locator('#sl-search-results a').count()==0,'Draft in global search')
  finally:page.unroute('**/data/news.csv')
 check('Draft excluded from archive, direct article view and global search',draft)
 def latest():
  fixture=csv_fixture('published','assets/top2per2025.webp','New academic update')
  parsed=list(csv.DictReader(io.StringIO(fixture)));parsed[-1]['date']='2026-12-24'
  out=io.StringIO(newline='');writer=csv.DictWriter(out,fieldnames=parsed[0].keys());writer.writeheader();writer.writerows(parsed)
  body=out.getvalue()
  page.route('**/data/news.csv',lambda r:r.fulfill(status=200,content_type='text/csv',body=body))
  try:
   go('index.html');need(page.locator('#sl-news-preview .sl-news-card').count()==3,'Homepage exceeded three updates')
   need('New academic update' in page.locator('#sl-news-preview .sl-news-card').first.inner_text(),'New article did not appear first')
  finally:page.unroute('**/data/news.csv')
 check('Newly published CSV article automatically appears on homepage',latest)
 def injection():
  page.route('**/data/news.csv',lambda r:r.fulfill(status=200,content_type='text/csv',body=csv_fixture('published','assets/top2per2025.webp','<img src=x onerror=alert(1)>')))
  try:
   go('news.html');cards(5);need(page.locator('#news-list img[src="x"]').count()==0,'HTML injected');need('<img src=x' in page.locator('#news-list').inner_text(),'Title text not safely displayed')
  finally:page.unroute('**/data/news.csv')
 check('News body/title treats CSV as plain text, not HTML',injection)
 def unsafe():
  page.route('**/data/news.csv',lambda r:r.fulfill(status=200,content_type='text/csv',body=csv_fixture('published','javascript:alert(1)')))
  try:
   go('news.html');need('could not be loaded' in page.locator('#news-list').inner_text(),'Unsafe URL not rejected')
  finally:page.unroute('**/data/news.csv')
 check('Unsafe source URL rejected',unsafe)
 def failure_retry():
  page.route('**/data/news.csv',lambda r:r.fulfill(status=503,body='unavailable'))
  try:
   go('news.html');need('could not be loaded' in page.locator('#news-list').inner_text(),'Fetch error not visible')
  finally:page.unroute('**/data/news.csv')
  page.locator('#news-list button').click();cards(4)
 check('CSV access failure, readable error state and retry',failure_retry)
 def nojs():
  c=browser.new_context(java_script_enabled=False,viewport={'width':390,'height':840});q=c.new_page()
  q.goto(base+'index.html');need(q.locator('a[href="news.html"]').count()>0,'Static homepage news link missing')
  q.goto(base+'news.html');need(q.locator('h1').inner_text()=='News' and q.locator('noscript a').count()==2,'Static fallback missing')
  c.close()
 check('No-JavaScript homepage entry link and news fallback',nojs)
 if os.getenv('NEWS_SCREENSHOT_DIR'):
  d=Path(os.environ['NEWS_SCREENSHOT_DIR']);d.mkdir(parents=True,exist_ok=True);page.set_viewport_size({'width':1280,'height':850});go('news.html');language();page.screenshot(path=str(d/'news-desktop.png'),full_page=True)
  page.set_viewport_size({'width':390,'height':844});go('news.html');language('vi');page.locator('#news-list .sl-news-card').last.scroll_into_view_if_needed();page.wait_for_timeout(250);page.evaluate('scrollTo(0,0)');page.screenshot(path=str(d/'news-mobile-vi.png'),full_page=True)
  page.set_viewport_size({'width':1280,'height':850});go('news.html?article=founder-top-2-percent-2026');language();page.screenshot(path=str(d/'article-desktop.png'),full_page=True)
  go('index.html');language();page.locator('#sl-news-preview').scroll_into_view_if_needed();page.screenshot(path=str(d/'home-news-preview.png'))
 browser.close()
server.shutdown()
report={'passed':sum(r['status']=='PASS' for r in results),'failed':sum(r['status']=='FAIL' for r in results),'results':results}
Path(os.getenv('NEWS_QA_REPORT','news-qa-results.json')).write_text(json.dumps(report,indent=2,ensure_ascii=False))
print(report['passed'],'passed;',report['failed'],'failed');sys.exit(bool(report['failed']))
