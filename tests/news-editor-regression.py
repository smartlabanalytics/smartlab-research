"""V6.11 local News Editor tests; synthetic records are never committed."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import os,json,csv,io,sys,tempfile,zipfile
root=Path(__file__).resolve().parent.parent
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def copyfile(self,source,outputfile):
  try:super().copyfile(source,outputfile)
  except (BrokenPipeError,ConnectionResetError):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root.parent)));Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/{root.name}/'
records=[]
def check(n,f):
 try:f();records.append({'test':n,'status':'PASS'});print('PASS',n,flush=True)
 except Exception as e:records.append({'test':n,'status':'FAIL','detail':str(e)});print('FAIL',n,str(e),flush=True)
def need(v,msg):
 if not v:raise AssertionError(msg)
def rows(s):
 return list(csv.DictReader(io.StringIO(s.decode('utf-8-sig') if isinstance(s,bytes) else s.lstrip('\ufeff'))))
original=(root/'data/news.csv').read_bytes()
original_rows=rows(original)
with sync_playwright() as p:
 args={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_EXECUTABLE'):args['executable_path']=os.environ['CHROMIUM_EXECUTABLE']
 b=p.chromium.launch(**args);ctx=b.new_context(viewport={'width':1280,'height':850},accept_downloads=True);ctx.grant_permissions(['clipboard-read','clipboard-write']);page=ctx.new_page();issues=[]
 page.on('pageerror',lambda e:issues.append(str(e)));page.on('dialog',lambda d:d.accept())
 def go():
  issues.clear();page.goto(base+'management/news-editor.html',wait_until='networkidle');page.wait_for_function("document.querySelector('#count').textContent==='4 bài'")
 def loc(id):return page.locator('#'+id)
 def click(id):loc(id).click()
 def text(id):return loc(id).inner_text()
 def val(id):return loc(id).input_value()
 def fill(id,v):loc(id).fill(v)
 def sample(duplicate=False):
  click('example-btn');raw=val('raw')
  if duplicate:fill('raw','News 1: '+raw+'\nNews 2: '+raw)
  click('extract')
 def export(id):
  with page.expect_download() as download:click(id)
  return Path(download.value.path()).read_bytes()
 def read_zip(data):
  with zipfile.ZipFile(io.BytesIO(data)) as z:
   need(z.testzip() is None,'CRC failure')
   return {n:z.read(n) for n in z.namelist()}
 def layout():
  for w in [320,390,768,1280,1920]:
   page.set_viewport_size({'width':w,'height':850});go()
   need(page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),'overflow '+str(w))
   need(loc('load-live').is_visible(),'load control missing')
   need(not issues,str(issues))
  page.set_viewport_size({'width':1280,'height':850})
 check('Editor responsive at 5 widths and initial 4-record CSV load',layout)
 def extract():
  go();sample(True)
  need('Đã bỏ 1 khối tin trùng' in text('import-status'),'duplicate input not noticed')
  need(val('category')=='academic-engagement','category wrong')
  need('WCSC 2027' in val('title_en') and 'WCSC 2027' in val('title_vi'),'headlines missing')
  need('Jan 08-09, 2027' in val('body_en') and 'Radisson Suites Bangkok Sukhumvit' in val('body_vi'),'event details lost')
  need('Acceptance for presentation does not establish publication' in val('body_en'),'publication status overstated')
  need(val('date')=='' and val('source_url')=='','date/source invented')
  need(val('status')=='draft','not draft')
  need(loc('export-zip').is_disabled(),'unsaved export not blocked')
 check('WCSC sample extraction, duplicate pasted notice, accurate event date/status',extract)
 def preview():
  click('preview-vi');need(text('preview-title')==val('title_vi'),'VI mismatch')
  click('preview-en');need(text('preview-title')==val('title_en'),'EN mismatch')
  fill('title_en','<img src=x onerror=alert(1)>');need(text('preview-title')=='<img src=x onerror=alert(1)>','HTML not treated as text');need(loc('preview-title').locator('img').count()==0,'Injected HTML')
 check('Bilingual preview and plain-text rendering',preview)
 def missing():
  go();sample();loc('status').select_option('published');click('save')
  need('source_url' in text('form-message') and 'Ngày đăng' in text('form-message') and 'xác nhận' in text('form-message'),'missing validation')
  fill('source_url','javascript:alert(1)');fill('date','2026-12-24');loc('reviewed').check();click('save')
  need('URL nguồn' in text('form-message'),'unsafe URL accepted')
 check('Publish blocks missing date/source/review and unsafe URL',missing)
 def draft():
  go();sample();click('save');need('nháp cục bộ' in text('form-message'),'draft not saved')
  need(text('count')=='5 bài','draft missing')
  data=export('export-zip');contents=read_zip(data);need(set(contents)=={'data/news.csv'},'unexpected draft asset')
  need(rows(contents['data/news.csv'])==original_rows,'draft exported or existing records corrupted')
 check('Draft stays private on public ZIP export; existing CSV records retained',draft)
 def duplicate():
  click('new-btn');sample();click('save');need('Có bài trùng' in text('form-message'),'duplicate save not blocked')
  need(text('count')=='5 bài','duplicate changed row count')
 check('Duplicate check against existing workspace prevents repeated WCSC post',duplicate)
 def ai():
  go();sample();click('copy-prompt');page.wait_for_function("document.querySelector('#import-status').textContent.includes('Đã sao chép')")
  prompt=page.evaluate('navigator.clipboard.readText()');need('Acceptance for presentation không phải publication' in prompt and 'WCSC 2027' in prompt,'incorrect prompt')
  data={k:val(k) for k in ['category','title_en','title_vi','summary_en','summary_vi','body_en','body_vi','source_url','source_label_en','source_label_vi','image_alt_en','image_alt_vi']}
  data['title_en']='Revised synthetic test title';page.locator('.ai-detail summary').click();loc('ai-json').evaluate('(e,v)=>{e.value=v}',json.dumps(data));click('import-ai')
  need(val('title_en')=='Revised synthetic test title','AI import failed')
  data['source_url']='javascript:alert(1)';loc('ai-json').evaluate('(e,v)=>{e.value=v}',json.dumps(data));click('import-ai')
  need('URL nguồn không an toàn' in text('import-status'),'unsafe AI JSON allowed')
 check('Copy AI prompt and import validated bilingual JSON; reject unsafe source',ai)
 def publish():
  go();sample();fill('date','2026-12-24');fill('source_url','https://example.org/synthetic-test');loc('status').select_option('published')
  loc('image-file').set_input_files(str(root/'assets/top2per2025.webp'));page.wait_for_function("document.querySelector('#image').value.startsWith('assets/news/')")
  image=val('image');fill('image_alt_en','Synthetic test image');fill('image_alt_vi','Ảnh kiểm thử');loc('reviewed').check();click('save')
  need('Đã lưu bài được duyệt' in text('form-message'),'published save failed: '+text('form-message'))
  pack=read_zip(export('export-zip'));need(set(pack)=={'data/news.csv',image},'ZIP wrong paths')
  need(pack[image]==(root/'assets/top2per2025.webp').read_bytes(),'image bytes changed')
  rr=rows(pack['data/news.csv']);need(len(rr)==5 and rr[:4]==original_rows and rr[4]['id']==val('id'),'CSV rows changed or missing')
  need(rr[4]['status']=='published','wrong status')
  need(rr[4]['body_en']==val('body_en'),'CSV multiline mismatch')
  # Verify the exported CSV directly with the real public site parser.
  page.route('**/data/news.csv',lambda route:route.fulfill(status=200,content_type='text/csv',body=pack['data/news.csv']))
  news=ctx.new_page()
  # Route must be registered on new page too; confirm five public entries.
  news.route('**/data/news.csv',lambda route:route.fulfill(status=200,content_type='text/csv',body=pack['data/news.csv']))
  news.goto(base+'news.html',wait_until='networkidle')
  need(news.locator('#news-list .sl-news-card').count()==5,'public parser rejected exported CSV')
  news.close();page.unroute('**/data/news.csv')
 check('Approved article + real image ZIP, CRC and exact old values; public News reads exported CSV',publish)
 def session():
  data=export('save-workspace');info=json.loads(data)
  need(info['format']=='smartrivia-news-workspace-v611' and len(info['rows'])==5 and len(info['attachments'])==1,'invalid workspace')
  go();loc('workspace-file').set_input_files({'name':'workspace.private.json','mimeType':'application/json','buffer':data})
  page.wait_for_function("document.querySelector('#count').textContent==='5 bài'")
  need('Đã mở phiên riêng' in text('export-message'),'restore not reported')
  need(len(read_zip(export('export-zip')))==2,'restored image missing')
 check('Private JSON session preserves records and attached image and restores export',session)
 def stale():
  changed=original.decode('utf-8-sig').replace('Founder recognised in the 2026','Updated founder recognised in the 2026',1)
  page.route('**/data/news.csv',lambda r:r.fulfill(status=200,content_type='text/csv',body=changed))
  click('export-zip');page.wait_for_function("document.getElementById('export-message').textContent.includes('đã đổi')")
  need('Không xuất đè' in text('export-message'),'stale data not blocked')
  page.unroute('**/data/news.csv')
 check('Stale live CSV protection prevents accidental overwrite',stale)
 def manual():
  page.goto((root/'management/news-editor.html').as_uri(),wait_until='networkidle')
  need(loc('export-zip').is_disabled(),'export allowed without source')
  loc('csv-file').set_input_files(str(root/'data/news.csv'));page.wait_for_function("document.querySelector('#count').textContent==='4 bài'")
  need(rows(export('export-csv'))==original_rows,'offline export changed data')
 check('Offline file:// editor, manual CSV import and export',manual)
 def invalid():
  go();loc('csv-file').set_input_files({'name':'bad.csv','mimeType':'text/csv','buffer':b'wrong,header\n1,2'})
  page.wait_for_function("document.querySelector('#db-message').textContent.includes('Không mở được CSV')")
  need(text('count')=='4 bài','valid workspace lost')
 check('Malformed CSV rejected without losing existing workspace',invalid)
 def edit():
  go();page.locator('#records button').first.click();need(loc('id').get_attribute('readonly') is not None,'ID change allowed')
  fill('summary_en','Synthetic QA summary');loc('reviewed').check();click('save')
  need(text('count')=='4 bài','editing added row')
  rr=rows(read_zip(export('export-zip'))['data/news.csv'])
  need(sum(x['summary_en']=='Synthetic QA summary' for x in rr)==1,'edit not saved')
 check('Editing keeps stable article ID and updates rather than appends',edit)
 def note_public():
  go()
  page.goto(base+'news.html',wait_until='networkidle')
  need(page.locator('#sl-nav details').count()==5,'public menu changed')
  need(page.locator('#sl-nav a[href*="management/news-editor"]').count()==0,'editor added to public menu')
  need(page.locator('#news-list .sl-news-card').count()==4,'test data leaked into release')
 check('Public menu unchanged and four original published records only',note_public)
 if os.getenv('EDITOR_SCREENSHOT_DIR'):
  d=Path(os.environ['EDITOR_SCREENSHOT_DIR']);d.mkdir(parents=True,exist_ok=True)
  page.set_viewport_size({'width':1280,'height':850});go();sample(True);page.screenshot(path=str(d/'editor-desktop.png'))
  page.set_viewport_size({'width':390,'height':844});go();sample();page.screenshot(path=str(d/'editor-mobile.png'))
 b.close()
server.shutdown()
r={'passed':sum(x['status']=='PASS' for x in records),'failed':sum(x['status']=='FAIL' for x in records),'results':records}
Path(os.getenv('EDITOR_QA_REPORT','editor-qa-results.json')).write_text(json.dumps(r,ensure_ascii=False,indent=2))
print(r['passed'],'passed;',r['failed'],'failed');sys.exit(bool(r['failed']))
