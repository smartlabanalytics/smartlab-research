(function(){
'use strict';
const C=window.SLNewsEditor,$=id=>document.getElementById(id);
const fields=C.fields;
const base=new URL('../',location.href);
let rows=[],baseRows=[],loaded=false,editingId='',dirty=false,changed=false,attachments=new Map(),previewLanguage='en',previewObjectURL='',busy=false;
const clone=o=>JSON.parse(JSON.stringify(o));
const form=$('editor-form');
const report=(id,text,type='')=>{const e=$(id);e.textContent=text;e.className='message'+(type?' '+type:'')};
const notify=(text,type='')=>report('form-message',text,type);
const titleOf=r=>r.title_vi||r.title_en||r.id;
const readForm=()=>Object.fromEntries(fields.map(k=>[k,k==='featured'?($('featured').checked?'yes':'no'):$(k).value.trim()]));
const setForm=r=>{for(const k of fields)if(k==='featured')$('featured').checked=r.featured==='yes';else $(k).value=r[k]||'';$('reviewed').checked=false;dirty=false;refreshPreview();updateExport()};
function guard(){return !(dirty||changed)||confirm('Phiên có thay đổi chưa được đưa vào website. Tiếp tục thay kho dữ liệu? Hãy lưu phiên JSON trước nếu cần.')}
function guardForm(){return !dirty||confirm('Bài đang sửa chưa lưu vào kho. Bỏ thay đổi trên biểu mẫu?')}
for(const [key,labels] of Object.entries(C.categories)){$('category').add(new Option(labels[0]+' / '+labels[1],key))}
function refreshPreview(){
 const r=readForm(),suffix=previewLanguage==='vi'?'vi':'en';
 $('preview-en').setAttribute('aria-pressed',String(suffix==='en'));$('preview-vi').setAttribute('aria-pressed',String(suffix==='vi'));
 $('preview-meta').textContent=[C.categories[r.category]?.[suffix==='vi'?1:0]||'',r.date||'Chưa có ngày'].filter(Boolean).join(' · ');
 $('preview-title').textContent=r['title_'+suffix]||(suffix==='vi'?'Tiêu đề bài viết':'Article headline');
 $('preview-summary').textContent=r['summary_'+suffix]||(suffix==='vi'?'Tóm tắt sẽ xuất hiện ở đây.':'Article summary appears here.');
 $('preview-body').textContent=r['body_'+suffix]||'';
 $('preview-source').textContent=r.source_url?(r['source_label_'+suffix]||r.source_url)+' · '+r.source_url:'';
 document.querySelector('.preview-read').textContent=suffix==='vi'?'Đọc tin →':'Read update →';
 const img=$('preview-image');img.alt=r['image_alt_'+suffix]||'';
 const desired=r.image&&C.safeImage(r.image)?r.image:'';
 if(img.dataset.path!==desired){
  if(previewObjectURL)URL.revokeObjectURL(previewObjectURL);previewObjectURL='';img.removeAttribute('src');img.dataset.path=desired;
  if(desired){if(attachments.has(desired)){previewObjectURL=URL.createObjectURL(new Blob([attachments.get(desired)]));img.src=previewObjectURL}else img.src=new URL(desired,base).href;img.hidden=false}else img.hidden=true;
 }
 img.onerror=()=>{img.hidden=true};
}
$('preview-en').onclick=()=>{previewLanguage='en';refreshPreview()};
$('preview-vi').onclick=()=>{previewLanguage='vi';refreshPreview()};
function renderRecords(){
 const ul=$('records');ul.replaceChildren();
 const query=C.norm($('filter').value);
 for(const r of [...rows].sort((a,b)=>b.date.localeCompare(a.date))){
  if(query&&!C.norm([r.id,r.title_en,r.title_vi,r.category,...(C.categories[r.category]||[])].join(' ')).includes(query))continue;
  const li=document.createElement('li'),div=document.createElement('div'),title=document.createElement('strong'),small=document.createElement('small'),button=document.createElement('button');
  title.textContent=titleOf(r);small.textContent=(r.date||'Chưa có ngày')+' · '+(r.status==='published'?'Đã duyệt / có thể xuất':'Nháp')+' · '+r.id;button.textContent='Sửa';button.type='button';button.setAttribute('aria-label','Sửa '+titleOf(r));button.onclick=()=>openRow(r.id);
  div.append(title,small);li.append(div,button);ul.append(li);
 }
 if(!ul.children.length){const li=document.createElement('li');li.textContent=loaded?'Không có bài phù hợp.':'Tải CSV hiện tại hoặc mở CSV trên máy.';ul.append(li)}
 $('count').textContent=rows.length+' bài';$('db-status').textContent=loaded?(rows.filter(r=>r.status==='published').length+' bài đã duyệt · '+rows.filter(r=>r.status==='draft').length+' nháp'):'Chưa tải CSV';
 updateExport();
}
function setEditing(id){editingId=id;$('form-title').textContent=id?'Sửa bài viết':'Thông tin bài viết mới';$('delete').hidden=!id;$('id').readOnly=!!id}
function startNew({skipGuard=false,keepRaw=true}={}){
 if(!skipGuard&&!guardForm())return false;
 setEditing('');setForm(C.blank());if(!keepRaw)$('raw').value='';$('image-file').value='';$('image-note').textContent='Ảnh mới sẽ đi cùng ZIP cập nhật; không tự tải lên GitHub.';notify('');return true;
}
function openRow(id){
 if(!guardForm())return;
 const row=rows.find(r=>r.id===id);if(!row)return;
 setEditing(id);setForm(row);$('image-file').value='';$('image-note').textContent='Có thể giữ đường dẫn ảnh cũ hoặc chọn ảnh mới.';notify('Đang sửa: '+titleOf(row));$('form-title').scrollIntoView({block:'start'});
}
$('new-btn').onclick=()=>startNew();
$('filter').oninput=renderRecords;
$('today').onclick=()=>{const d=new Date(),two=n=>String(n).padStart(2,'0');$('date').value=d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate());dirty=true;$('reviewed').checked=false;refreshPreview();updateExport()};
form.addEventListener('input',e=>{if(e.target.id!=='reviewed')$('reviewed').checked=false;dirty=true;notify('');refreshPreview();updateExport()});
form.addEventListener('change',()=>{dirty=true;refreshPreview();updateExport()});
function validateExisting(list){
 for(const r of list.filter(r=>r.status==='published')){
  const errors=C.validate(r);if(errors.length)throw Error('Bài CSV không hợp lệ: '+r.id+' — '+errors.join(' '));
 }
}
function loadData(list,message,preserveForm=false){
 validateExisting(list);rows=clone(list);baseRows=clone(list);if(!preserveForm)attachments.clear();loaded=true;changed=false;if(!preserveForm)startNew({skipGuard:true});renderRecords();$('db-message').textContent=message;
}
async function loadLive(initial=false){
 if(!initial&&!guard())return;
 if(location.protocol==='file:'){$('db-message').textContent='Đang mở file trên máy: bấm “Mở CSV trên máy” và chọn data/news.csv mới nhất từ repository.';return}
 $('load-live').disabled=true;$('db-message').textContent='Đang tải CSV…';
 try{
  const res=await fetch(new URL('data/news.csv',base),{cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error('HTTP '+res.status);
  const list=C.parseCSV(await res.text());
  loadData(list,'Đã tải '+list.length+' bài từ website. Các thay đổi chỉ ở phiên làm việc.',initial&&dirty);
 }catch(e){$('db-message').textContent='Không tải được CSV: '+e.message+'. Hãy mở CSV trên máy.'}
 finally{$('load-live').disabled=false}
}
$('load-live').onclick=()=>loadLive();
$('csv-file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{if(!guard())return;const list=C.parseCSV(await file.text());loadData(list,'Đã mở '+file.name+' · '+list.length+' bài. Hãy dùng CSV mới nhất của repository.')}
 catch(err){$('db-message').textContent='Không mở được CSV: '+err.message}
 finally{e.target.value=''}
};
$('example-btn').onclick=()=>{$('raw').value=C.example;report('import-status','Đây là ví dụ từ thông báo WCSC 2027; chưa tạo bài công khai.','success')};
$('extract').onclick=()=>{
 if(!$('raw').value.trim()){report('import-status','Dán thông báo trước khi tạo bản nháp.','error');return}
 if(!startNew({skipGuard:false}))return;
 const out=C.extract($('raw').value);setForm(out.row);dirty=true;
 const duplicate=C.duplicate(readForm(),rows);
 report('import-status',out.notes.join('\n')+(duplicate?'\nCó khả năng trùng bài: '+duplicate.id+'. Mở bài hiện có để sửa.':''),duplicate?'error':'success');updateExport();
};
async function copy(text){try{await navigator.clipboard.writeText(text);return true}catch{return false}}
$('copy-prompt').onclick=async()=>{
 if(!$('raw').value.trim()){report('import-status','Dán thông báo trước khi tạo prompt AI.','error');return}
 const text=C.prompt($('raw').value);$('prompt-preview').value=text;$('prompt-box').hidden=false;
 if(await copy(text))report('import-status','Đã sao chép prompt. Mở ChatGPT, dán prompt và sao chép JSON trả về.','success');
 else{$('prompt-box').open=true;$('prompt-preview').focus();$('prompt-preview').select();report('import-status','Trình duyệt không cấp quyền clipboard. Hãy sao chép văn bản được chọn.')}
};
$('import-ai').onclick=()=>{
 try{
  const ai=C.parseAI($('ai-json').value),r=readForm();
  if(dirty&&!confirm('Điền các trường nội dung từ JSON AI vào biểu mẫu hiện tại?'))return;
  Object.assign(r,ai);
  if(!editingId&&!r.id)r.id=C.slug(r.title_en);
  if(!editingId)r.status='draft';
  setForm(r);dirty=true;updateExport();report('import-status','Đã điền bản nháp AI. Rà soát nội dung, ngày đăng và nguồn trước khi lưu.','success');
 }catch(e){report('import-status','Không nhập được JSON: '+e.message,'error')}
};
$('image-file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>8*1024*1024)throw Error('Ảnh vượt quá 8 MB.');
  const a=new Uint8Array(await f.arrayBuffer()),ext=C.imageExt(a);if(!ext)throw Error('Chỉ nhận ảnh PNG, JPG, WebP hoặc AVIF hợp lệ.');
  let id=readForm().id||C.slug(readForm().title_en||readForm().title_vi||'news');if(!readForm().id)$('id').value=id;
  id=C.slug(id)||'news';const random=new Uint8Array(6);crypto.getRandomValues(random);const token=Array.from(random,b=>b.toString(16).padStart(2,'0')).join('');
  const path='assets/news/'+id+'-'+token+'.'+ext;
  attachments.set(path,a);$('image').value=path;$('reviewed').checked=false;dirty=true;
  $('image-note').textContent='Ảnh đã gắn vào phiên: '+f.name+' · '+Math.round(f.size/1024)+' KB. ZIP sẽ chứa ảnh nếu bài được duyệt.';
  refreshPreview();updateExport();notify('Đã đính kèm ảnh. Bổ sung mô tả EN/VI và xác nhận quyền sử dụng.','success');
 }catch(err){notify(err.message,'error')}finally{e.target.value=''}
};
form.onsubmit=e=>{
 e.preventDefault();if(!loaded){notify('Hãy tải hoặc mở CSV hiện tại trước khi lưu; nếu chưa có file, dùng CSV header đúng cấu trúc V6.11.','error');return}
 const r=readForm();if(!r.id&&!editingId){r.id=C.slug(r.title_en||r.title_vi);$('id').value=r.id}
 if(editingId)r.id=editingId;
 const errors=C.validate(r);if(!r.title_en&&!r.title_vi)errors.push('Nhập ít nhất một tiêu đề để lưu nháp.');
 if(r.status==='published'&&!$('reviewed').checked)errors.push('Cần xác nhận đã rà soát nội dung và minh chứng.');
 const d=C.duplicate(r,rows,editingId);if(d)errors.push('Có bài trùng hoặc cùng ID: '+d.id+'. Hãy mở bài đó để sửa.');
 if(errors.length){notify(errors.join('\n'),'error');return}
 const old=rows.find(x=>x.id===editingId);
 if(old?.status==='published'&&r.status==='draft'&&!confirm('Chuyển bài đã đăng thành nháp sẽ gỡ bài khỏi gói công khai khi cập nhật GitHub. Tiếp tục?'))return;
 if(old)rows=rows.map(x=>x.id===editingId?r:x);else rows.push(r);
 setEditing(r.id);setForm(r);changed=true;dirty=false;renderRecords();notify(r.status==='published'?'Đã lưu bài được duyệt vào kho. Chưa đăng lên GitHub.':'Đã lưu nháp cục bộ. Nháp mới không xuất vào gói công khai.','success');
};
$('delete').onclick=()=>{
 if(!editingId)return;
 const r=rows.find(x=>x.id===editingId);
 if(!r||!confirm('Xóa bài “'+titleOf(r)+'” khỏi kho làm việc? Bài công khai chỉ thay đổi sau khi bạn commit.'))return;
 rows=rows.filter(x=>x.id!==editingId);changed=true;startNew({skipGuard:true});renderRecords();notify('Đã xóa khỏi kho làm việc.','success');
};
function updateExport(){
 for(const id of ['export-zip','export-csv'])$(id).disabled=!loaded||dirty||busy;
 $('save-workspace').disabled=!loaded||busy;
 if(dirty)$('export-message').textContent='Lưu biểu mẫu vào kho trước khi xuất gói cập nhật.';
 else if(!loaded)$('export-message').textContent='Chưa có CSV nguồn; không xuất file thay thế.';
 else if(!busy)$('export-message').textContent='Có thể xuất kho làm việc. Nháp mới chỉ lưu trong JSON riêng.';
}
function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function checkLive(){
 if(location.protocol==='file:')return;
 const res=await fetch(new URL('data/news.csv',base),{cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error('Không kiểm tra được CSV hiện tại (HTTP '+res.status+'). Hãy lưu JSON và thử lại; có thể mở editor offline để xử lý CSV thủ công.');
 const live=C.parseCSV(await res.text());
 if(C.canonical(live)!==C.canonical(baseRows))throw Error('CSV website đã đổi so với CSV gốc của phiên này. Không xuất đè dữ liệu mới. Lưu JSON riêng, tải CSV hiện tại và đối chiếu thay đổi.');
}
async function exportData(asZip){
 if(!loaded||dirty||busy)return;
 busy=true;updateExport();report('export-message','Đang kiểm tra dữ liệu…');
 try{
  await checkLive();
  const list=C.exportedRows(rows,baseRows);
  validateExisting(list);
  const selectedImages=new Map();
  for(const r of list.filter(r=>r.status==='published'))if(r.image&&attachments.has(r.image))selectedImages.set(r.image,attachments.get(r.image));
  const csv=C.toCSV(list);
  if(asZip){const files=new Map([['data/news.csv',csv],...selectedImages]);download(C.zip(files),'SMARTRIVIA_NEWS_UPDATE.zip');report('export-message','Đã tạo ZIP: '+list.filter(r=>r.status==='published').length+' bài đã duyệt, '+selectedImages.size+' ảnh mới. Giải nén và commit vào đúng thư mục GitHub.','success')}
  else{if(selectedImages.size&&!confirm('Có ảnh mới. Tải CSV riêng sẽ không kèm ảnh; ZIP được khuyến nghị. Tiếp tục tải CSV?'))return;download(new Blob([csv],{type:'text/csv;charset=utf-8'}),'news.csv');report('export-message','Đã tạo news.csv. Nếu có ảnh mới, dùng ZIP để cập nhật đủ ảnh.','success')}
 }catch(err){report('export-message',err.message,'error')}finally{busy=false;for(const id of ['export-zip','export-csv'])$(id).disabled=!loaded||dirty;$('save-workspace').disabled=!loaded}
}
$('export-zip').onclick=()=>exportData(true);
$('export-csv').onclick=()=>exportData(false);
const b64=a=>{let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(s)};
$('save-workspace').onclick=()=>{
 if(!loaded)return;
 const packageData={format:'smartrivia-news-workspace-v611',baseRows,rows,attachments:Array.from(attachments,([path,a])=>({path,data:b64(a)})),form:readForm(),editingId,dirty,changed,raw:$('raw').value};
 download(new Blob([JSON.stringify(packageData)],{type:'application/json'}),'SMARTRIVIA_NEWS_WORKSPACE.private.json');
 report('export-message','Đã tải JSON phiên riêng; KHÔNG commit lên GitHub.','success');
};
function restoreRows(items){
 if(!Array.isArray(items)||items.length>10000)throw Error('Danh sách bài sai định dạng.');
 if(items.some(r=>!r||fields.some(k=>typeof r[k]!=='string')))throw Error('Trường trong phiên không hợp lệ.');
 const parsed=C.parseCSV(C.toCSV(items));validateExisting(parsed);return parsed;
}
$('workspace-file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(!guard())return;if(file.size>64*1024*1024)throw Error('Phiên vượt giới hạn 64 MB.');
  const data=JSON.parse(await file.text());if(data.format!=='smartrivia-news-workspace-v611')throw Error('Không đúng phiên V6.11.');
  const b=restoreRows(data.baseRows),r=restoreRows(data.rows),pics=new Map();
  if(!Array.isArray(data.attachments))throw Error('Thiếu danh sách ảnh phiên.');
  for(const item of data.attachments){if(!item||typeof item.data!=='string'||!C.safeImage(item.path)||pics.has(item.path))throw Error('Ảnh phiên sai định dạng.');const bin=atob(item.data);if(bin.length>8*1024*1024)throw Error('Ảnh trong phiên vượt 8 MB.');const a=Uint8Array.from(bin,x=>x.charCodeAt(0)),ext=C.imageExt(a);if(!ext||!item.path.endsWith('.'+ext))throw Error('Ảnh phiên không hợp lệ.');pics.set(item.path,a)}
  if(!data.form||fields.some(k=>typeof data.form[k]!=='string'))throw Error('Thiếu biểu mẫu phiên.');
  if(data.editingId&&!r.some(x=>x.id===data.editingId))throw Error('Bài đang sửa không tồn tại.');
  rows=r;baseRows=b;attachments=pics;loaded=true;changed=!!data.changed;setEditing(data.editingId||'');$('preview-image').dataset.path='';setForm(data.form);dirty=!!data.dirty;$('raw').value=typeof data.raw==='string'?data.raw:'';
  $('db-message').textContent='Đã khôi phục phiên riêng. Kiểm tra CSV mới nhất trước khi xuất.';renderRecords();report('export-message','Đã mở phiên riêng.','success');
 }catch(err){report('export-message','Không mở được phiên: '+err.message,'error')}finally{e.target.value=''}
};
startNew({skipGuard:true});renderRecords();loadLive(true);
})();
