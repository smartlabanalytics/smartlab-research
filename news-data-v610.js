/* Shared public news catalogue: one validated CSV for news, homepage and search. */
export const categories = Object.freeze({
  'research-highlights':['Research Highlights','Điểm nổi bật nghiên cứu'],
  'awards-recognition':['Awards & Recognition','Giải thưởng và ghi nhận'],
  'academic-engagement':['Academic Engagement','Kết nối học thuật'],
  'partnerships':['Partnerships','Hợp tác'],
  'member-achievements':['Member Achievements','Thành tích thành viên'],
  'research-innovation':['Research & Innovation','Nghiên cứu và đổi mới'],
  'events-announcements':['Events & Announcements','Sự kiện và thông báo']
});
const base=new URL('.',import.meta.url);
const schema=['id','date','category','title_en','title_vi','summary_en','summary_vi','body_en','body_vi','image','image_alt_en','image_alt_vi','source_url','source_label_en','source_label_vi','featured','status'];
export const normalize = s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
export const titleFor=(row,lang)=>row['title_'+lang];
export function csvRows(source){
  let rows=[],row=[],v='',q=false;
  source=source.replace(/^\uFEFF/,'');
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(q){
      if(c==='"'&&source[i+1]==='"'){v+='"';i++}
      else if(c==='"')q=false;else v+=c;
    }else if(c==='"'&&!v)q=true;
    else if(c===','){row.push(v);v=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&source[i+1]==='\n')i++;row.push(v);rows.push(row);row=[];v=''}
    else v+=c;
  }
  if(q)throw new Error('Unclosed CSV quote');
  if(v||row.length){row.push(v);rows.push(row)}
  const head=rows.shift();
  if(!head||schema.some(k=>!head.includes(k))||new Set(head).size!==head.length)throw Error('Invalid news CSV schema');
  return rows.filter(r=>r.some(Boolean)).map(r=>{
    if(r.length!==head.length)throw new Error('News CSV column mismatch');
    return Object.fromEntries(head.map((k,i)=>[k,r[i].trim()]));
  });
}
export function safeLink(value){
  if(!value||value.startsWith('//')||/[\\\u0000-\u001f]/.test(value))return '';
  try{
    const u=new URL(value,base);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';
    if(!/^https?:\/\//i.test(value)&&!(u.origin===base.origin&&u.pathname.startsWith(base.pathname)))return '';
    return u.href;
  }catch{return ''}
}
export function safeImage(value){
  if(!/^assets\/[a-z0-9_./-]+\.(?:webp|jpe?g|png|avif)$/i.test(value)||value.includes('..'))return '';
  return safeLink(value);
}
function validDate(s){
  if(/^\d{4}$/.test(s))return +s>=1900&&+s<=2100;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
  const d=new Date(s+'T00:00:00Z');
  return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s;
}
export function parseNews(text){
  const rows=csvRows(text),seen=new Set(),published=[];
  for(const r of rows){
    if(!['published','draft'].includes(r.status))throw Error('Invalid news status');
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.id)||seen.has(r.id))throw Error('Invalid or duplicate news ID');
    seen.add(r.id);
    if(r.status==='draft')continue;
    if(!Object.hasOwn(categories,r.category)||!validDate(r.date)||
      !['yes','no'].includes(r.featured)||['title_en','title_vi','summary_en','summary_vi','body_en','body_vi','source_url','source_label_en','source_label_vi'].some(k=>!r[k])||
      !safeLink(r.source_url)||(r.image&&(!safeImage(r.image)||!r.image_alt_en||!r.image_alt_vi)))throw Error('Invalid published news record: '+r.id);
    published.push(r);
  }
  return published.sort((a,b)=>b.date.localeCompare(a.date));
}
let request;
export async function loadNews(){
  if(!request)request=(async()=>{
    const response=await fetch(new URL('data/news.csv',base),{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('News unavailable: '+response.status);
    return parseNews(await response.text());
  })().catch(e=>{request=undefined;throw e});
  return request;
}
export const articleURL = (id,context={})=>{
  const url=new URL('news.html',base);url.searchParams.set('article',id);
  if(Object.hasOwn(categories,context.category||''))url.searchParams.set('category',context.category);
  if(context.q)url.searchParams.set('q',context.q);
  return url.href;
};
