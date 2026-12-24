/* Academic directory + catalogue: one data pipeline, explicit empty/error states. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id), catalog=!!$('module'), section=new URLSearchParams(location.search).get('section');
 const modules={
  about:['About','Giới thiệu','about'],people:['People','Thành viên','profile'],research:['Research','Nghiên cứu','research'],
  publications:['Publications','Công trình','publications'],projects:['Projects','Dự án','projects'],supervision:['Supervision','Hướng dẫn','supervision'],alumni:['Alumni','Cựu học viên','alumni'],
  academy:['Academy','Đào tạo','academy-programmes'],coaching:['Coaching','Cố vấn','coaching'],consulting:['Consulting','Tư vấn','consulting'],
  technology:['Technology','Công nghệ','software'],achievements:['Achievements','Thành tích','achievements'],events:['Events','Sự kiện','events'],gallery:['Gallery','Hình ảnh','gallery'],partners:['Partners','Đối tác','partners'],insights:['Insights','Góc nhìn','insights'],services:['Services','Dịch vụ','services'],portfolio:['Portfolio','Hồ sơ','portfolio'],open:['Open science','Khoa học mở','open'],recognition:['Recognition','Ghi nhận','recognition'],contact:['Contact','Liên hệ','contact']
 };
 const records=[],failures=new Set();
 let vi=false;try{vi=localStorage.getItem('smartlab-language')==='vi'}catch{}
 let ready=false, selected=Object.hasOwn(modules,section)?section:'';
 const t=(a,b)=>vi?b:a,norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
 const getURL=v=>{try{if(!v)return '';const u=new URL(v,location.href);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
 const element=(tag,value)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;return e};
 function localizedLabels(){
  document.documentElement.lang=vi?'vi':'en';
  $('heading').textContent=t('Academic directory','Danh mục học thuật');
  const labels={module:t('Module','Phân hệ'),q:t('Search','Tìm kiếm'),query:t('Search','Tìm kiếm'),year:t('Year','Năm'),status:t('Status','Trạng thái')};
  for(const [id,text] of Object.entries(labels)){const e=$(id);if(!e)continue;const l=e.closest('label');if(l){const node=[...l.childNodes].find(n=>n.nodeType===3);if(node)node.nodeValue=text+' ';}e.setAttribute('aria-label',text)}
 }
 function options(){
  if(catalog){$('module').replaceChildren(new Option(t('All modules','Tất cả phân hệ'),''),...Object.entries(modules).map(([k,v])=>new Option(v[+vi],k)));$('module').value=selected}
  const list=records.filter(r=>!selected||r.module===selected);
  for(const k of ['year','status']){const select=$(k);if(!select)continue;const old=select.value;select.replaceChildren(new Option(t('All','Tất cả'),''),...[...new Set(list.map(r=>String(r[k]??'')).filter(Boolean))].sort().reverse().map(v=>new Option(v,v)));if([...select.options].some(o=>o.value===old))select.value=old}
 }
 function render(){
  localizedLabels();const root=$('results');root.replaceChildren();
  if(!ready){$('count').textContent=t('Loading records…','Đang tải hồ sơ…');root.append(element('p',t('Loading public records…','Đang tải hồ sơ công khai…')));return}
  const q=norm($(catalog?'q':'query').value),year=$('year').value,state=$('status')?.value||'';
  const rows=records.filter(r=>(!selected||r.module===selected)&&(!year||String(r.year)===year)&&(!state||r.status===state)&&norm(JSON.stringify(r)).includes(q));
  $('count').textContent=rows.length+t(' records',' hồ sơ')+(failures.size?t(' · Some sources unavailable',' · Một số nguồn không khả dụng'):'');
  for(const r of rows){
   const c=element('article');c.className='tile';const title=vi?r.title_vi||r.title:r.title;
   if(getURL(r.image)){const im=element('img');im.alt=title||'';im.loading='lazy';im.addEventListener('error',()=>im.remove());im.src=getURL(r.image);c.append(im)}
   c.append(element('small',modules[r.module][+vi]),element('h3',title||t('Untitled record','Hồ sơ chưa có tên')),element('p',(vi?r.description_vi||r.description:r.description)||''),element('small',[r.year,r.status].filter(Boolean).join(' · ')));
   if(getURL(r.url)){const a=element('a',t('View details','Xem chi tiết'));a.href=getURL(r.url);c.append(a)}root.append(c);
  }
  if(!rows.length){const message=element('p',failures.size&&(selected?failures.has(selected):!records.length)?t('Public data could not be loaded. Please reload the page.','Không tải được dữ liệu công khai. Vui lòng tải lại trang.'):q||year||state?t('No matching records. Try clearing filters.','Không có hồ sơ phù hợp. Hãy bỏ bộ lọc.'):t('No published records in this section yet.','Chưa có hồ sơ công khai trong mục này.'));message.setAttribute('role','status');root.append(message)}
 }
 function normalize(module,r){
  if(module==='publications')return {...r,module,title:r.Title,description:[r.Authors,r.Publication].filter(Boolean).join(' · '),year:r.Year,status:r.ReviewStatus==='approved'?'Reviewed':'Provisional author match',url:r.DOI&&/^10\.\d{4,9}\//.test(r.DOI)?'https://doi.org/'+r.DOI:''};
  if(module==='academy')return {...r,module,description:[r.audience,r.duration,r.curriculum].filter(Boolean).join(' · '),description_vi:[r.audience_vi,r.duration_vi,r.curriculum_vi].filter(Boolean).join(' · '),url:'mentorship.html'};
  return {...r,module,title:r.title||r.student||r.name,description:r.description||r.expertise||r.degree||''};
 }
 async function load(){
  await Promise.all(Object.entries(modules).map(async ([key,[en,vn,file]])=>{
   try{const res=await fetch('data/'+file+'.csv',{signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error(res.status);let rows=parseCSV(await res.text());
    rows=rows.filter(r=>!['draft','private','hidden','unpublished'].includes(String(r.status||'').toLowerCase()));
    if(key==='publications')rows=rows.filter(r=>['approved','candidate'].includes(r.ReviewStatus));
    records.push(...rows.map(r=>normalize(key,r)));
   }catch(e){failures.add(key);if(window.LAB_DATA&&key!=='publications')records.push(...(LAB_DATA[key]||[]).map(r=>({...r,module:key})))}
  }));
  // Stable ordering independent of network completion.
  records.sort((a,b)=>Object.keys(modules).indexOf(a.module)-Object.keys(modules).indexOf(b.module)||String(b.year||'').localeCompare(String(a.year||''))||String(a.title||'').localeCompare(String(b.title||'')));
  ready=true;options();render();
 }
 $('lang').onclick=()=>{vi=!vi;try{localStorage.setItem('smartlab-language',vi?'vi':'en')}catch{}options();render()};
 if(catalog)$('module').onchange=()=>{selected=$('module').value;options();render()};
 $(catalog?'q':'query').oninput=render;$('year').onchange=render;if($('status'))$('status').onchange=render;
 options();render();load();
})();
