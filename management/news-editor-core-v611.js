/* V6.11 local editor core. No network/AI API dependency; exports are GitHub repository-relative. */
(function(root){
'use strict';
const fields=['id','date','category','title_en','title_vi','summary_en','summary_vi','body_en','body_vi','image','image_alt_en','image_alt_vi','source_url','source_label_en','source_label_vi','featured','status'];
const aiFields=['category','title_en','title_vi','summary_en','summary_vi','body_en','body_vi','source_url','source_label_en','source_label_vi','image_alt_en','image_alt_vi'];
const categories={
'research-highlights':['Research Highlights','Điểm nổi bật nghiên cứu'],
'awards-recognition':['Awards & Recognition','Giải thưởng và ghi nhận'],
'academic-engagement':['Academic Engagement','Kết nối học thuật'],
'partnerships':['Partnerships','Hợp tác'],
'member-achievements':['Member Achievements','Thành tích thành viên'],
'research-innovation':['Research & Innovation','Nghiên cứu và đổi mới'],
'events-announcements':['Events & Announcements','Sự kiện và thông báo']
};
const example='Congratulations on the acceptance of our paper titled "The Influence of Big Five Personality Traits on Gen Z’s Subscription Intention for AI Services in Vietnam: A Hybrid PLS-SEM and ANN Approach" for presentation during WCSC 2027 to be Organized by Walailak University, Thailand, in Association with the International Auditors for Digital and Data Management Association Thailand and Technically Sponsored by the Soft Computing Research Society, in Hybrid Mode, on Jan 08-09, 2027, at Radisson Suites Bangkok Sukhumvit, Thailand. Proceedings of WCSC 2027 will be published in the SCOPUS-indexed Springer Book Series, "Lecture Notes in Networks and Systems".';
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
const slug=s=>norm(s).replace(/ +/g,'-').slice(0,100).replace(/-+$/,'');
const blank=()=>Object.assign(Object.fromEntries(fields.map(k=>[k,''])),{category:'events-announcements',featured:'no',status:'draft'});
const validId=s=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const validDate=s=>{if(/^\d{4}$/.test(s))return +s>=1900&&+s<=2100;if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(+d)&&d.toISOString().slice(0,10)===s};
const safeLink=v=>{
 if(!v||/^[\/\\]/.test(v)||/[\\\u0000-\u001f]/.test(v))return false;
 try{const base='https://smartrivia.invalid/site/';const u=new URL(v,base);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&(/^https?:\/\//i.test(v)||(u.origin==='https://smartrivia.invalid'&&u.pathname.startsWith('/site/')&&!v.includes('..')))}catch{return false}
};
const safeImage=v=>/^assets\/[a-z0-9_./-]+\.(?:webp|jpe?g|png|avif)$/i.test(v)&&!v.includes('..')&&safeLink(v);
function parseCSV(text){
 text=String(text).replace(/^\uFEFF/,'');const table=[];let row=[],value='',quoted=false,closed=false;
 const endField=()=>{row.push(value);value='';closed=false};
 const endRow=()=>{endField();table.push(row);row=[]};
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'&&text[i+1]==='"'){value+='"';i++}else if(c==='"'){quoted=false;closed=true}else value+=c}
  else if(c===',')endField();
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;endRow()}
  else if(c==='"'&&!value&&!closed)quoted=true;
  else if(closed||c==='"')throw Error('CSV có dấu ngoặc kép không hợp lệ.');else value+=c;
 }
 if(quoted)throw Error('CSV có ô chưa đóng dấu ngoặc kép.');
 if(value||row.length||closed)endRow();
 const header=table.shift()||[];
 if(header.length!==fields.length||header.some((k,i)=>k!==fields[i]))throw Error('CSV không đúng cấu trúc news.csv của V6.11.');
 const result=table.filter(r=>r.some(v=>v!=='')).map(r=>{if(r.length!==fields.length)throw Error('CSV không đúng số cột.');return Object.fromEntries(fields.map((k,i)=>[k,r[i]]))});
 const ids=new Set();for(const r of result){if(!validId(r.id)||ids.has(r.id)||!['published','draft'].includes(r.status))throw Error('ID hoặc trạng thái CSV không hợp lệ: '+r.id);ids.add(r.id)}
 return result;
}
const csvEscape=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
const toCSV=rows=>'\uFEFF'+fields.join(',')+'\r\n'+rows.map(r=>fields.map(k=>csvEscape(r[k])).join(',')).join('\r\n')+(rows.length?'\r\n':'');
const canonical=rows=>JSON.stringify(rows.map(r=>fields.map(k=>String(r[k]??''))));
function validate(r,{strict=r.status==='published'}={}){
 const errors=[];
 if(!validId(r.id))errors.push('ID phải là chữ thường ASCII, số và dấu gạch nối.');
 if(!Object.hasOwn(categories,r.category))errors.push('Chuyên mục không hợp lệ.');
 if(!['published','draft'].includes(r.status))errors.push('Trạng thái không hợp lệ.');
 if(!['yes','no'].includes(r.featured))errors.push('Featured không hợp lệ.');
 if(r.date&&!validDate(r.date)||strict&&!validDate(r.date))errors.push('Ngày đăng phải có dạng YYYY-MM-DD hoặc YYYY.');
 if(strict)for(const k of ['title_en','title_vi','summary_en','summary_vi','body_en','body_vi','source_url','source_label_en','source_label_vi'])if(!String(r[k]||'').trim())errors.push('Thiếu '+k+'.');
 if(r.source_url&&!safeLink(r.source_url))errors.push('URL nguồn phải là HTTP(S) hoặc đường dẫn tương đối an toàn trong repo.');
 if(r.image&&!safeImage(r.image))errors.push('Ảnh phải có đường dẫn assets/ và định dạng WEBP, JPG, PNG hoặc AVIF.');
 if(strict&&r.image&&(!r.image_alt_en||!r.image_alt_vi))errors.push('Điền mô tả ảnh bằng cả hai ngôn ngữ.');
 return errors;
}
function paperTitle(s){
 const a=String(s).match(/(?:paper(?:\s+(?:titled|entitled))?|(?:bài báo|bài viết|nghiên cứu)(?:\s+(?:có tên|mang tên|với tiêu đề))?)[,\s:]*["“]([^"”]+)["”]/i);
 return a?a[1].trim():'';
}
const conference=s=>{const m=String(s).match(/(?:during|at|for presentation at|tại)\s+([A-Z][A-Z0-9-]{1,14}\s+20\d{2})\b/);return m?m[1]:''};
function classify(s){
 const n=norm(s);
 if(/acceptance.*presentation|accepted.*presentation|chap nhan.*trinh bay|keynote|session chair|conference|hoi nghi/.test(n))return 'academic-engagement';
 if(/award|recognition|top 2|ranking|giai thuong|xep hang/.test(n))return 'awards-recognition';
 if(/partnership|memorandum of understanding|collaboration agreement|hop tac|ky ket/.test(n))return 'partnerships';
 if(/software|tool release|phan mem|innovation|doi moi/.test(n))return 'research-innovation';
 if(/member achievement|student achievement|thanh tich thanh vien|thanh tich sinh vien/.test(n))return 'member-achievements';
 if(/journal|research paper|publication|published|cong bo|bai bao/.test(n))return 'research-highlights';
 return 'events-announcements';
}
function splitRaw(s){
 const chunks=String(s).trim().split(/(?:^|\n)\s*news\s*\d+\s*:\s*/i).map(x=>x.trim()).filter(Boolean);
 const seen=new Set();const unique=chunks.filter(x=>{const k=norm(x);if(seen.has(k))return false;seen.add(k);return true});
 return {raw:unique[0]||'',duplicates:chunks.length-unique.length,additional:Math.max(0,unique.length-1)};
}
function extract(rawValue){
 const split=splitRaw(rawValue),s=split.raw;
 const r=blank(),notes=[];
 r.category=classify(s);r.source_label_en='View source';r.source_label_vi='Xem minh chứng';
 const links=s.match(/https?:\/\/[^\s<>"“”]+/gi)||[];r.source_url=links[0]?.replace(/[.,;)]+$/,'')||'';
 const paper=paperTitle(s),conf=conference(s);
 const accepted=/acceptance of our paper|accepted for presentation|chap nhan trinh bay/i.test(norm(s));
 if(paper&&conf&&accepted){
  const shortPaper=paper.split(':')[0].trim();r.id=slug(conf+'-'+shortPaper);
  r.title_en=('Research accepted for presentation at '+conf+': '+shortPaper).slice(0,250);
  r.title_vi=('Nghiên cứu được chấp nhận trình bày tại '+conf+': '+shortPaper).slice(0,250);
  r.summary_en='Our paper “'+paper+'” has been accepted for presentation at '+conf+'.';
  r.summary_vi='Bài báo “'+paper+'” của nhóm nghiên cứu đã được chấp nhận trình bày tại '+conf+'.';
  const dt=s.match(/\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:\s*[-–—]\s*\d{1,2})?,?\s+20\d{2}\b/i);
  const following=dt?s.slice(dt.index+dt[0].length):'';
  const venue=following.match(/^\s*[,;]?\s*at\s+([^.!?\n]+?)(?=[.!?]|$)/i)?.[1]?.trim()||'';
  const organizer=s.match(/organized by\s+(.+?)(?=,\s+in association|\s+in association|,\s+in hybrid|,\s+on\s|[.!?]|$)/i)?.[1]?.trim()||'';
  const series=s.match(/(?:book series|series)\s*,?\s*["“]([^"”]+)["”]/i)?.[1]||'';
  let en=r.summary_en,vi=r.summary_vi;
  if(dt||venue){en+='\n\nAccording to the acceptance notice, the event is scheduled'+(dt?' for '+dt[0]:'')+(venue?' at '+venue:'')+'.';vi+='\n\nTheo thông báo, hội nghị dự kiến diễn ra'+(dt?' vào '+dt[0]:'')+(venue?' tại '+venue:'')+'.'}
  if(organizer){en+=' The notice identifies '+organizer+' as organizer.';vi+=' Thông báo nêu đơn vị tổ chức là '+organizer+'.'}
  if(series&&/proceedings/i.test(s)){en+='\n\nThe notice states that the proceedings are planned for publication in “'+series+'”'+(/springer/i.test(s)?' (Springer)':'')+'. Acceptance for presentation does not establish publication or indexing of the individual paper.';vi+='\n\nTheo thông báo, kỷ yếu dự kiến được xuất bản trong “'+series+'”'+(/springer/i.test(s)?' (Springer)':'')+'. Việc chấp nhận trình bày chưa xác nhận bài báo đã xuất bản hoặc được lập chỉ mục.';}
  r.body_en=en;r.body_vi=vi;notes.push('Nhận diện acceptance hội nghị: '+conf+'. Ngày hội nghị nằm trong nội dung, không tự gán vào ngày đăng. Tiêu đề nghiên cứu được giữ nguyên.');
 }else{
  const first=(s.split(/[\r\n]+/)[0]||s).trim();const vi=/[ăâđêôơưĂÂĐÊÔƠƯ]|[àáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/.test(s);
  const lang=vi?'vi':'en';r['title_'+lang]=(paper||first).slice(0,180);r['summary_'+lang]=first.slice(0,300);r['body_'+lang]=s;r.id=slug(paper||first);notes.push('Bản nháp giữ nội dung nguồn. Dùng prompt AI hoặc tự điền ngôn ngữ còn lại; không tự tạo bản dịch khi không có căn cứ.');
 }
 if(split.duplicates)notes.push('Đã bỏ '+split.duplicates+' khối tin trùng trong nội dung dán.');
 if(split.additional)notes.push('Có '+split.additional+' tin khác; chỉ nhập tin đầu tiên. Hãy tạo bài mới cho từng tin.');
 if(!r.source_url)notes.push('Chưa có URL minh chứng; cần bổ sung trước khi xuất bài.');
 return {row:r,notes};
}
function duplicate(candidate,rows,editingId=''){
 const tt=[norm(candidate.title_en),norm(candidate.title_vi)].filter(x=>x.length>12);
 const paper=norm(paperTitle(candidate.body_en)||paperTitle(candidate.body_vi));const conf=norm(conference(candidate.body_en)||conference(candidate.body_vi));
 const body=norm(candidate.body_en||candidate.body_vi);
 return rows.find(r=>{
  if(r.id===editingId)return false;
  if(r.id===candidate.id)return true;
  if([norm(r.title_en),norm(r.title_vi)].some(x=>tt.includes(x)))return true;
  const rp=norm(paperTitle(r.body_en)||paperTitle(r.body_vi)),rc=norm(conference(r.body_en)||conference(r.body_vi));
  if(paper&&rp&&paper===rp&&conf&&conf===rc)return true;
  return body.length>80&&[norm(r.body_en),norm(r.body_vi)].includes(body);
 });
}
function prompt(raw){
 return 'Bạn là biên tập viên học thuật của SMARTRIVIA Lab. Hãy biên tập MỘT bài News song ngữ Anh–Việt từ thông báo dưới đây. Nếu các khối News 1/News 2 trùng nhau thì chỉ xử lý một; nếu khác nhau, chỉ xử lý tin đầu tiên và không gộp thành tích. Không suy diễn tên tác giả, ngày đăng, link, giải thưởng, xếp hạng, DOI, tình trạng SCOPUS hoặc việc xuất bản. Acceptance for presentation không phải publication; kế hoạch kỷ yếu phải ghi là planned/expected, theo thông báo. Giữ nguyên title paper tiếng Anh trong body. Không tạo URL nếu nguồn không cung cấp. Mô tả ảnh để trống nếu không có. Viết tự nhiên, tiêu đề ngắn, summary 1–2 câu, body chia đoạn, không HTML. Chỉ trả về một JSON object với các key string: '+aiFields.join(', ')+'. Category phải thuộc: '+Object.keys(categories).join(', ')+'. source_url để trống nếu thiếu. Không nhập ngày đăng, id hoặc status.\n\nThông báo:\n'+raw;
}
function parseAI(text){
 const clean=String(text).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 const obj=JSON.parse(clean);if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Cần một JSON object cho một bài.');
 const out={};for(const k of aiFields)if(Object.hasOwn(obj,k)){if(typeof obj[k]!=='string')throw Error('Trường '+k+' phải là văn bản.');out[k]=obj[k].trim()}
 if(!Object.hasOwn(categories,out.category))throw Error('JSON AI không có category hợp lệ.');
 if(out.source_url&&!safeLink(out.source_url))throw Error('JSON AI chứa URL nguồn không an toàn.');
 if(!out.title_en||!out.title_vi||!out.summary_en||!out.summary_vi||!out.body_en||!out.body_vi)throw Error('JSON AI thiếu tiêu đề, tóm tắt hoặc nội dung song ngữ.');
 return out;
}
function exportedRows(rows,baseRows){
 const oldDrafts=new Map(baseRows.filter(r=>r.status==='draft').map(r=>[r.id,r]));
 return rows.flatMap(r=>r.status==='published'?[r]:oldDrafts.has(r.id)?[oldDrafts.get(r.id)]:[]);
}
function imageExt(bytes){
 const a=bytes;if(a.length<12)return '';
 if(a[0]===0xff&&a[1]===0xd8&&a[2]===0xff)return 'jpg';
 if([137,80,78,71,13,10,26,10].every((v,i)=>a[i]===v))return 'png';
 const str=(offset,len)=>String.fromCharCode(...a.slice(offset,offset+len));
 if(str(0,4)==='RIFF'&&str(8,4)==='WEBP')return 'webp';
 if(str(4,4)==='ftyp'&&['avif','avis'].includes(str(8,4)))return 'avif';
 return '';
}
/* Stored ZIP with CRC32 and UTF-8 paths; no external dependency, no executable entries. */
const table=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
const crc32=bytes=>{let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0};
function zip(files){
 const enc=new TextEncoder(),locals=[],central=[];let offset=0,centralSize=0;
 for(const [path,content] of files){
  if(path!=='data/news.csv'&&!safeImage(path))throw Error('Đường dẫn trong ZIP không an toàn.');
  const name=enc.encode(path),data=typeof content==='string'?enc.encode(content):content,crc=crc32(data);
  const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);
  const c=new Uint8Array(46+name.length),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,crc,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);c.set(name,46);
  locals.push(h,data);central.push(c);offset+=h.length+data.length;centralSize+=c.length;
 }
 const e=new Uint8Array(22),dv=new DataView(e.buffer);dv.setUint32(0,0x06054b50,true);dv.setUint16(8,files.size,true);dv.setUint16(10,files.size,true);dv.setUint32(12,centralSize,true);dv.setUint32(16,offset,true);
 return new Blob([...locals,...central,e],{type:'application/zip'});
}
root.SLNewsEditor={fields,aiFields,categories,example,blank,norm,slug,validDate,safeImage,safeLink,parseCSV,toCSV,canonical,validate,extract,duplicate,prompt,parseAI,exportedRows,imageExt,zip};
})(globalThis);
