/* Registry lookup: locale changes do not repeat a request or clear its result. */
const form=document.getElementById('form'),code=document.getElementById('code'),result=document.getElementById('result');
let request=0,last=null;
const tr=(en,vi)=>document.documentElement.lang==='vi'?vi:en;
const messages={
 pending:['Checking…','Đang tra cứu…','Checking the public registry.','Đang kiểm tra danh mục công khai.'],
 missing:['Not found','Không tìm thấy','No published record matches this ID. Contact SMARTRIVIA Lab if recently issued.','Không có hồ sơ công khai khớp số hiệu. Vui lòng liên hệ Lab nếu mới được cấp.'],
 incomplete:['Status unconfirmed','Chưa xác nhận','Registry record is incomplete. Contact SMARTRIVIA Lab to confirm.','Hồ sơ chưa đầy đủ. Vui lòng liên hệ Lab để xác nhận.'],
 issued:['Issued','Đã cấp','A published certificate record was found.','Đã tìm thấy hồ sơ chứng nhận công khai.'],
 revoked:['Revoked','Đã thu hồi','This certificate is no longer valid.','Chứng nhận này không còn hiệu lực.'],
 unknown:['Status unconfirmed','Chưa xác nhận','Contact SMARTRIVIA Lab to confirm this record.','Vui lòng liên hệ Lab để xác nhận hồ sơ.'],
 error:['Verification unavailable','Không thể xác minh','Please try again or contact SMARTRIVIA Lab.','Vui lòng thử lại hoặc liên hệ SMARTRIVIA Lab.']
};
function show(state,record){last={state,record};render()}
function render(){if(!last)return;const {state,record}=last,m=messages[state];result.hidden=false;result.dataset.state=state==='incomplete'?'unknown':state;result.replaceChildren();const h=document.createElement('h2');h.textContent=tr(m[0],m[1]);const p=document.createElement('p');p.textContent=tr(m[2],m[3]);result.append(h,p);
 if(record){const dl=document.createElement('dl');for(const [en,vi,value] of [['Certificate ID','Số hiệu',record.id],['Certificate type','Loại chứng nhận',record.type],['Issue date','Ngày cấp',record.date],['Issuer','Đơn vị cấp',record.issuer]]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=tr(en,vi);dd.textContent=value;dl.append(dt,dd)}result.append(dl)}
}
document.addEventListener('sl:language',render);
form.addEventListener('submit',async e=>{
 e.preventDefault();const n=++request,id=code.value.trim().toUpperCase();if(!id)return;show('pending');
 try{const response=await fetch('data/certificates.csv',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Registry unavailable');
 const raw=await response.text();if(!/^id,recipient,type,activity,date,issuer,status(?:\r?\n|$)/.test(raw.replace(/^\uFEFF/,'')))throw Error('Invalid registry');
 const rows=parseCSV(raw);if(n!==request)return;const matches=rows.filter(r=>r.id.trim().toUpperCase()===id);
 if(matches.length>1)throw Error('Duplicate ID');if(!matches.length){show('missing');return}
 const r=matches[0],s=r.status.trim().toLowerCase();
 if(s==='issued'&&(!r.recipient.trim()||!r.activity.trim()))show('incomplete');else if(s==='issued')show('issued',r);else if(s==='revoked')show('revoked',r);else show('unknown',r)
 }catch(e){if(n===request)show('error')}
});
code.value=(new URLSearchParams(location.search).get('code')||'').slice(0,80);if(code.value)form.requestSubmit();
