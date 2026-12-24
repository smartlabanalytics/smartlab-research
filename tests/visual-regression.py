"""Additional Chromium checks served at a repository-like URL prefix."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import os,json,sys
root=Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root.parent)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/{root.name}/'
results=[]
def check(name,fn):
 try:fn();results.append({'test':name,'status':'PASS'});print('PASS',name,flush=True)
 except Exception as e:results.append({'test':name,'status':'FAIL','detail':str(e)});print('FAIL',name,str(e),flush=True)
def need(v,msg):
 if not v:raise AssertionError(msg)
with sync_playwright() as p:
 opt={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.getenv('CHROMIUM_EXECUTABLE'):opt['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 b=p.chromium.launch(**opt);page=b.new_page(viewport={'width':768,'height':800}); errors=[]; requests=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:errors.append(f'{r.status}: {r.url}') if r.status>=400 and r.url.startswith(base) else None)
 page.on('request',lambda r:requests.append(r.url))
 def go(r):errors.clear();requests.clear();page.goto(base+r,wait_until='networkidle')
 def cards():
  go('index.html')
  data=page.locator('.sl-capabilities .card .arrow,.sectioncards .card .arrow').evaluate_all('''es=>es.map(e=>{const r=e.getBoundingClientRect(),c=e.closest('.card').getBoundingClientRect();return [c.right-r.right,c.bottom-r.bottom]})''')
  need(len(data)>0 and all(0<=x<=35 and 0<=y<=35 for x,y in data),str(data))
  need(not any('admissions-v391.' in u for u in requests),'Legacy ticker still requested')
  need(page.locator('.ad391').count()==0,'Ticker still injected')
  sizes=page.locator('.sl-textlink').evaluate_all('es=>es.map(e=>e.getBoundingClientRect().height)')
  need(sizes and min(sizes)>=24,str(sizes))
  need(page.locator('.sl-portrait-strip img[src$="lan-anh-nguyen.webp"]').evaluate('e=>getComputedStyle(e).objectFit')=='contain','Portrait crop')
  need(not errors,str(errors))
  if os.getenv('QA_SCREENSHOT'):page.screenshot(path=os.environ['QA_SCREENSHOT'])
 check('Card arrows, tap sizes, portrait and retired ticker',cards)
 def nav():
  go('student-services/index.html')
  links=page.locator('#sl-nav a').evaluate_all('es=>es.map(e=>e.href)')
  need(links and all(h.startswith(base) for h in links),'Incorrect subdirectory URLs')
  page.locator('.sl-search-trigger').click();page.locator('#sl-search-input').fill('research')
  page.wait_for_function("document.querySelectorAll('#sl-search-results a').length>0")
  need(not errors,str(errors))
  go('directory.html');need(page.locator('#results article').count()==107,'Subpath registry failed')
 check('GitHub Pages-style URL prefix, nested navigation, search and CSV',nav)
 def banners():
  for r in ['mentors.html','mentorship-inquiry.html','mentorship.html']:
   go(r);h=page.locator('h1').first
   need(h.is_visible(),'Title invisible: '+r)
   vals=h.evaluate('''e=>{let x=e;while(x&&getComputedStyle(x).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(x).backgroundImage==='none')x=x.parentElement;return [getComputedStyle(e).color,x&&getComputedStyle(x).backgroundColor,x&&getComputedStyle(x).backgroundImage]}''')
   need(vals[0]!=vals[1],str(vals))
   need(page.locator('footer').evaluate('e=>Math.abs(e.getBoundingClientRect().width-innerWidth)<=1'),'Footer not full-width')
  need(not errors,str(errors))
 check('Mentor, inquiry and academy title/banner/footer visibility',banners)
 def mentor():
  go('mentors.html');total=page.locator('#grid img').count();need(total>0,'No mentors')
  page.locator('#q').fill('zzzzzz-unmatchable');need(page.locator('#grid img').count()<total,'Filter did not update')
  page.locator('#q').fill('');need(page.locator('#grid img').count()==total,'Filter did not reset')
  need(not errors,str(errors))
 check('Existing mentor filtering remains functional',mentor)
 def consulting():
  go('consulting.html');before=page.locator('#services').inner_text()
  page.locator('#filter').fill('logistics');after=page.locator('#services').inner_text()
  need(before!=after,'Consulting filter unchanged')
  page.locator('#filter').fill('');need(page.locator('#services').inner_text()==before,'Consulting filter reset failed')
  need(not errors,str(errors))
 check('Existing consulting filter remains functional',consulting)
 b.close()
server.shutdown()
out={'passed':sum(i['status']=='PASS' for i in results),'failed':sum(i['status']=='FAIL' for i in results),'results':results}
Path(os.getenv('QA_VISUAL_REPORT','qa-visual-results.json')).write_text(json.dumps(out,indent=2,ensure_ascii=False))
print(out);sys.exit(bool(out['failed']))
