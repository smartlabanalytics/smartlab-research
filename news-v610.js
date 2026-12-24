/* SMARTRIVIA News — archive, article view and homepage preview. No HTML in CSV. */
import {categories,normalize,loadNews,safeImage,safeLink,articleURL} from './news-data-v610.js?v=610';
const $=id=>document.getElementById(id);
const lang=()=>document.documentElement.lang==='vi'?'vi':'en';
const t=(en,vi)=>lang()==='vi'?vi:en;
const field=(row,k)=>row[k+'_'+lang()];
const pageURL=new URL('news.html',import.meta.url);
const isArchive=!!$('news-app');
let rows=[],loaded=false,failed=false,pending=false;
const make=(tag,cls,txt)=>{
  const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;
};
function label(key){return categories[key]?.[lang()==='vi'?1:0]||''}
function dateNode(row){
  const d=make('time','sl-news-date',row.date);d.dateTime=row.date;
  if(row.date.length>4)d.textContent=new Intl.DateTimeFormat(lang()==='vi'?'vi-VN':'en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(row.date+'T00:00:00Z'));
  return d;
}
function link(href,cls,text){const a=make('a',cls,text);a.href=href;return a}
function image(row,detail=false){
  if(!row.image)return null;
  const src=safeImage(row.image);if(!src)return null;
  const fig=make('figure',detail?'sl-news-evidence':'sl-news-image');
  const img=make('img');img.alt=field(row,'image_alt');img.loading='lazy';img.decoding='async';
  img.addEventListener('error',()=>fig.remove(),{once:true});img.src=src;
  fig.append(img);return fig;
}
function metadata(row){
  const bar=make('div','sl-news-meta');bar.append(make('span','sl-news-category',label(row.category)),dateNode(row));return bar;
}
function card(row,context={},preview=false){
  const a=link(articleURL(row.id,context),'sl-news-card','');
  if(!preview){const fig=image(row);if(fig)a.append(fig)}
  const body=make('div','sl-news-card-body');
  body.append(metadata(row),make(preview?'h3':'h2','sl-news-card-title',field(row,'title')),make('p','sl-news-summary',field(row,'summary')));
  const more=make('span','sl-news-more',t('Read update','Đọc tin'));const arrow=make('span','', ' →');arrow.setAttribute('aria-hidden','true');more.append(arrow);body.append(more);a.append(body);return a;
}
function empty(text){return make('p','sl-news-empty',text)}
async function refresh(){
  if(pending)return;pending=true;failed=false;render();
  try{rows=await loadNews();loaded=true}
  catch{failed=true;loaded=false}
  finally{pending=false;render()}
}
function retryBox(){
  const a=make('div','sl-news-empty');
  a.append(make('p','',t('News could not be loaded. Please try again.','Chưa tải được tin tức. Vui lòng thử lại.')));
  const retry=make('button','sl-news-button',t('Retry','Thử lại'));retry.type='button';retry.addEventListener('click',refresh);a.append(retry);return a;
}
function renderHome(){
  const section=$('sl-news-preview');if(!section)return;
  const heading=make('div','sl-news-preview-heading'),headingText=make('h2','',t('Latest updates','Tin tức mới'));headingText.id='sl-news-preview-title';
  heading.append(headingText,link(pageURL.href,'sl-news-all',t('All news →','Tất cả tin tức →')));
  section.replaceChildren(heading);section.setAttribute('aria-labelledby',headingText.id);
  if(failed){section.append(retryBox());return}
  if(!loaded){const status=empty(t('Loading updates…','Đang tải tin tức…'));status.setAttribute('role','status');section.append(status);return}
  if(!rows.length){section.append(empty(t('No published news yet.','Chưa có tin được đăng.')));return}
  const selected=[...rows].sort((a,b)=>b.date.localeCompare(a.date)||Number(b.featured==='yes')-Number(a.featured==='yes')).slice(0,3);
  const grid=make('div','sl-news-preview-grid');selected.forEach(r=>grid.append(card(r,{},true)));section.append(grid);
}
function readContext(){
  const p=new URLSearchParams(location.search);
  return {category:Object.hasOwn(categories,p.get('category')||'')?p.get('category'):'',q:(p.get('q')||'').slice(0,200),article:p.get('article')||''};
}
let context=readContext();
function returnURL(){
  const u=new URL(pageURL);
  if(context.category)u.searchParams.set('category',context.category);
  if(context.q)u.searchParams.set('q',context.q);
  return u.href;
}
function syncURL(){
  const url=new URL(returnURL());if(context.article)url.searchParams.set('article',context.article);
  history.replaceState(null,'',url);
}
function setMeta(title,desc){
  document.title=title+' | SMARTRIVIA Lab';
  document.querySelector('meta[name="description"]').content=desc;
  document.querySelector('meta[property="og:title"]').content=document.title;
  document.querySelector('meta[property="og:description"]').content=desc;
}
function setHeader(title,desc){
  $('news-title').textContent=title;$('news-description').textContent=desc;setMeta(title,desc);
}
function options(){
  const select=$('news-category');
  select.replaceChildren(new Option(t('All categories','Tất cả chuyên mục'),''),...Object.keys(categories).map(k=>new Option(label(k),k)));
  select.value=context.category;
  $('news-filter-label').textContent=t('Category','Chuyên mục');
  $('news-search-label').textContent=t('Search news','Tìm tin tức');
  $('news-query').placeholder=t('Search by topic or keyword','Tìm theo chủ đề hoặc từ khóa');
  $('news-query').value=context.q;
  $('news-clear').textContent=t('Reset','Đặt lại');
}
function renderList(){
  setHeader(t('News','Tin tức'),t('Research, recognition and academic life at SMARTRIVIA Lab.','Nghiên cứu, thành tích và hoạt động học thuật tại SMARTRIVIA Lab.'));
  $('news-toolbar').hidden=false;$('news-list').hidden=false;$('news-article').hidden=true;$('news-count').hidden=false;
  options();renderResults();
}
function renderResults(){
  const out=$('news-list'),count=$('news-count');out.replaceChildren();
  if(failed){count.textContent='';out.append(retryBox());return}
  if(!loaded){count.textContent=t('Loading news…','Đang tải tin tức…');return}
  const words=normalize(context.q).split(/\s+/).filter(Boolean);
  const matches=rows.filter(row=>(!context.category||row.category===context.category)&&words.every(w=>normalize([row.title_en,row.title_vi,row.summary_en,row.summary_vi,row.body_en,row.body_vi,...categories[row.category]].join(' ')).includes(w)));
  count.textContent=lang()==='vi'?matches.length+' bài viết':matches.length+(matches.length===1?' article':' articles');
  if(!matches.length){out.append(empty(context.q?t('No matching news. Try a different keyword or category.','Không tìm thấy tin phù hợp. Hãy đổi từ khóa hoặc chuyên mục.'):t('No published news in this category yet.','Chưa có tin đã xuất bản trong chuyên mục này.')));return}
  const grid=make('div','sl-news-grid');matches.forEach(r=>grid.append(card(r,context)));out.append(grid);
}
function renderArticle(){
  $('news-toolbar').hidden=true;$('news-list').hidden=true;$('news-count').hidden=true;$('news-article').hidden=false;
  const out=$('news-article');out.replaceChildren();
  const back=link(returnURL(),'sl-news-back',t('← Back to news','← Quay lại tin tức'));out.append(back);
  if(failed){setHeader(t('News','Tin tức'),t('The news archive is temporarily unavailable.','Kho tin tức tạm thời không khả dụng.'));out.append(retryBox());return}
  if(!loaded){setHeader(t('News','Tin tức'),t('Loading article…','Đang tải bài viết…'));return}
  const row=rows.find(r=>r.id===context.article);
  if(!row){setHeader(t('Article not found','Không tìm thấy bài viết'),t('This article may have been removed or has not been published.','Bài viết có thể đã bị gỡ hoặc chưa được xuất bản.'));return}
  setHeader(field(row,'title'),field(row,'summary'));
  const body=make('div','sl-news-article-body'),inner=make('div','sl-news-article-copy');
  inner.append(metadata(row));
  field(row,'body').split(/\n\s*\n/).filter(Boolean).forEach(p=>inner.append(make('p','',p)));
  const source=link(safeLink(row.source_url),'sl-news-source',field(row,'source_label')+' →');inner.append(source);
  const copy=make('button','sl-news-button',t('Copy article link','Sao chép liên kết bài viết'));copy.type='button';
  const status=make('span','sl-news-share-status','');status.setAttribute('role','status');
  copy.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(articleURL(row.id));status.textContent=t('Link copied.','Đã sao chép liên kết.')}
    catch{status.textContent=t('Copy the URL from the address bar.','Hãy sao chép URL trên thanh địa chỉ.')}
  });
  const share=make('div','sl-news-share');share.append(copy,status);inner.append(share);body.append(inner);
  const fig=image(row,true);if(fig){const cap=make('figcaption','',field(row,'image_alt'));fig.append(cap);body.append(fig)}else body.classList.add('sl-news-article-no-image');
  out.append(body);
}
function render(){if(isArchive){context.article?renderArticle():renderList()}else renderHome()}
if(isArchive){
  $('news-category').addEventListener('change',e=>{context.category=e.target.value;syncURL();renderResults()});
  $('news-query').addEventListener('input',e=>{context.q=e.target.value.slice(0,200);syncURL();renderResults()});
  $('news-clear').addEventListener('click',()=>{context.category='';context.q='';syncURL();options();renderResults();$('news-query').focus()});
  window.addEventListener('popstate',()=>{context=readContext();render()});
}
document.addEventListener('sl:route',render);
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
refresh();
