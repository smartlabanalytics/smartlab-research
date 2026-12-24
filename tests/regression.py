"""Run from repo root: pip install playwright; playwright install chromium;
python tests/regression.py (optional CHROMIUM_EXECUTABLE=/path/to/chromium).
No form is sent and no external service is mutated."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import os, json, traceback, sys
root=Path(__file__).resolve().parent.parent
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
pages=['index.html','about.html','research.html','mentors.html','mentorship.html','mentorship-inquiry.html','directory.html','catalog.html','founder.html','projects.html','publications.html','opportunities.html','consulting.html','admissions-2027.html','supervision.html','verify.html','people.html','profile.html?member=phi-hung-nguyen','student-services/index.html','news.html']
results=[]
def check(name,fn):
 try:fn();results.append({'test':name,'status':'PASS'});print('PASS',name,flush=True)
 except Exception as e:results.append({'test':name,'status':'FAIL','detail':str(e)});print('FAIL',name,str(e),flush=True)
def need(cond,msg):
 if not cond:raise AssertionError(msg)
with sync_playwright() as p:
 kwargs={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.getenv('CHROMIUM_EXECUTABLE'):kwargs['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 browser=p.chromium.launch(**kwargs)
 context=browser.new_context(viewport={'width':1280,'height':800})
 page=context.new_page()
 faults=[]
 page.on('pageerror',lambda e:faults.append(str(e)))
 page.on('response',lambda r:faults.append(f'HTTP {r.status}: {r.url}') if r.status>=400 and r.url.startswith(base) else None)
 page.on('requestfailed',lambda r:faults.append(f'{r.failure}: {r.url}') if r.url.startswith(base) and r.failure!='net::ERR_ABORTED' else None)
 def goto(route):
  faults.clear();page.goto(base+route,wait_until='networkidle')
 def english():
  if page.locator('html').get_attribute('lang')!='en':
   page.locator('#sl-language-toggle').click();page.wait_for_function("document.documentElement.lang==='en'")
 def layout(route,width):
  page.set_viewport_size({'width':width,'height':800})
  goto(route)
  data=page.evaluate('''()=>({width:document.documentElement.scrollWidth,screen:innerWidth,header:document.querySelector('#sl-global').getBoundingClientRect().height,search:document.querySelector('#sl-global .sl-search-trigger')?.getBoundingClientRect().toJSON(),foot:!!document.querySelector('footer'),menu:document.querySelector('#sl-menu').getBoundingClientRect().width,h1:document.querySelector('h1')?.textContent,emptyImgs:document.querySelectorAll('img[src=""]').length})''')
  need(data['width']<=width+1,str(data))
  need(data['foot'] and data['search'] and data['search']['width']>=40,str(data))
  need(data['header']<100,str(data))
  need(data['emptyImgs']==0,str(data))
  need(not faults,str(faults))
  if width>=1280:need(data['menu']==0,'Desktop menu should be inline')
  if width<=768:need(data['menu']>0,'Mobile menu should be available')
 for width in [320,360,390,653,768,1024,1280,1920]:
  check(f'Home layout {width}px',lambda w=width:layout('index.html',w))
 for route in pages:
  for width in [390,1280]:
   check(f'{route} layout {width}px',lambda r=route,w=width:layout(r,w))
 def mobile_menu():
  page.set_viewport_size({'width':390,'height':844});goto('index.html')
  page.locator('#sl-menu').click();page.locator('#sl-nav summary').first.click()
  need(page.locator('#sl-nav .sl-mega[open]').count()==1,'No expansion')
  need(page.locator('#sl-nav .sl-mega[open] a').filter(has_text='Overview').count()==1,'Duplicate Overview')
  hit=page.locator('.sl-search-trigger').evaluate('(e)=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}')
  need(hit,'Search covered by menu')
  page.locator('.sl-search-trigger').click();need(page.locator('dialog[open]').count()==1,'Search not open')
  page.keyboard.press('Escape');need(page.locator('dialog[open]').count()==0,'Escape failed')
 check('Mobile menu, single Overview, search hit target and Escape',mobile_menu)
 def search():
  goto('index.html');page.locator('.sl-search-trigger').click()
  page.locator('#sl-search-input').fill('research');page.wait_for_function("!document.getElementById('sl-search-status').textContent.includes('Loading')")
  need(page.locator('#sl-search-results a').count()>0,'No search results')
  page.locator('#sl-search-filter').select_option('pages');need(page.locator('#sl-search-results a').count()>0,'No page matches')
  page.keyboard.press('Escape');need(page.locator('.sl-search-dialog').evaluate('(e)=>!e.open'),'Dialog still open')
  need(page.locator('.sl-search-trigger').evaluate('e=>e===document.activeElement'),'Focus not restored')
 check('Search index, filters, Escape and focus',search)
 def locale():
  goto('index.html');english();page.locator('#sl-language-toggle').click()
  need(page.locator('html').get_attribute('lang')=='vi','Locale not switched')
  need('Nghiên cứu và đổi mới' in page.locator('.hero .eyebrow').text_content(),'Untranslated eyebrow')
  need('system-ui' in page.locator('.hero h1').evaluate("e=>getComputedStyle(e).fontFamily"),'Unsafe VI font')
  need('Trí tuệ' in page.title(),'Untranslated metadata')
  for route,word in [('about','Giới thiệu'),('research','Nghiên cứu'),('academy','Đào tạo'),('consulting','Tư vấn'),('join','Tham gia')]:
   page.goto(base+'index.html#'+route);page.wait_for_timeout(100)
   need(word in page.title(),page.title())
   need(word in page.locator('meta[name=description]').get_attribute('content'),'Stale description')
  page.goto(base+'verify.html');page.wait_for_load_state('networkidle')
  need('Tra cứu chứng nhận' in page.locator('h1').inner_text(),'VI preference lost')
  page.locator('#sl-language-toggle').click();need('Certificate verification' in page.locator('h1').inner_text(),'EN toggle failed')
 check('Vietnamese font, hero, route title/meta and locale persistence',locale)
 def registry():
  goto('directory.html');english();need(page.locator('#results article').count()>0,'Directory empty');need(page.locator('#year option').count()>1,'Year missing')
  page.locator('#query').fill('xyzz-nonexistent');need('No matching' in page.locator('#results').inner_text(),'Missing empty state')
  goto('catalog.html?section=achievements');need(page.locator('#results article').count()==6,'Achievements missing')
  page.locator('#module').select_option('events');need('No published records' in page.locator('#results').inner_text(),'Missing empty state')
  page.locator('#module').select_option('academy');need(page.locator('#results article').count()==20,'Academy records missing')
  page.locator('#sl-language-toggle').click();need('Danh mục' in page.locator('#heading').inner_text(),'VI directory failed')
  page.locator('#sl-language-toggle').click()
 check('Directory and catalogue — live CSV, filters, genuinely empty modules',registry)
 def founder():
  goto('founder.html');need(page.locator('#co-profile .fp-profile').count()==4,'Co-founders missing')
  page.locator('#fp-tabs button').nth(2).click();need(page.locator('#fp-content .fp-rec-card').count()==6,'Recognition cards missing')
  page.locator('.fp-rec-image').first.click();need(page.locator('.fp-rec-dialog[open]').count()==1,'Evidence dialog missing')
  page.keyboard.press('Escape');need(page.locator('.fp-rec-dialog[open]').count()==0,'Evidence dialog still open')
 check('Founder merge, recognition tabs and evidence modal',founder)
 def credential():
  goto('verify.html');english();page.locator('#code').fill('SL-RC-2026-0001');page.locator('#form button').click();page.wait_for_function("document.getElementById('result').dataset.state==='revoked'")
  page.locator('#sl-language-toggle').click();need('Đã thu hồi' in page.locator('#result').inner_text(),'Revoked translation missing')
  page.locator('#sl-language-toggle').click();page.locator('#code').fill('not-found');page.locator('#form button').click();page.wait_for_function("document.getElementById('result').dataset.state==='missing'")
 check('Certificate verification statuses and language',credential)
 def inquiry():
  goto('mentorship-inquiry.html?programme=Test');english();need(page.locator('#programme').input_value()=='Test','Programme query lost')
  need(not page.locator('#inquiry').evaluate('e=>e.checkValidity()'),'Empty form should not validate')
  page.locator('#name').fill('QA test');page.locator('#sl-language-toggle').click()
  need(page.locator('#name').input_value()=='QA test','Language toggle cleared form');need('Họ tên' in page.locator('label[for=name]').inner_text(),'VI form label missing')
  page.locator('#sl-language-toggle').click()
 check('Mentorship form validation and bilingual input preservation',inquiry)
 def footer():
  goto('index.html');page.evaluate('scrollTo(0,document.body.scrollHeight)');page.wait_for_timeout(200)
  need(page.locator('#sl-back-top').is_hidden(),'Back-to-top overlays footer')
  page.evaluate('scrollTo(0,500)');page.wait_for_timeout(150)
  need(page.locator('#sl-back-top').is_visible(),'Back-to-top not visible away from footer')
  page.locator('#sl-back-top').click();page.wait_for_function('scrollY===0')
 check('Back-to-top avoids footer and returns home',footer)
 def nojs():
  c=browser.new_context(java_script_enabled=False,viewport={'width':390,'height':844});q=c.new_page();q.goto(base+'index.html')
  need(len(q.locator('main').inner_text())>250,'No-JS fallback missing');need(q.locator('#sl-nav a').count()==5,'Static links missing');c.close()
 check('No-JavaScript homepage fallback',nojs)
 def admissions():
  goto('admissions-2027.html');english();need(page.locator('#cohorts article').count()==13,'Missing admissions cards')
  need(page.locator('footer').count()==1,'Admissions footer missing')
  page.locator('#sl-language-toggle').click();need('Mở đơn' in page.locator('h1').inner_text(),'Admissions locale failed');page.locator('#sl-language-toggle').click()
 check('Admissions 13 cohorts, footer and locale',admissions)
 browser.close()
server.shutdown()
out={'passed':sum(r['status']=='PASS' for r in results),'failed':sum(r['status']=='FAIL' for r in results),'results':results}
Path(os.getenv('QA_REPORT','qa-results.json')).write_text(json.dumps(out,indent=2,ensure_ascii=False))
print(json.dumps({k:v for k,v in out.items() if k!='results'}))
sys.exit(bool(out['failed']))
