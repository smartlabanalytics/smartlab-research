/* Shared, progressive-enhancement navigation — SMARTRIVIA 6.1.0 */
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const path = location.pathname.slice(base.pathname.length);
  const home = path === '' || path === 'index.html';
  const root = document.documentElement;
  const stored = () => {try { return localStorage.getItem('smartlab-language') === 'vi' ? 'vi' : 'en'; } catch { return 'en'; }};
  const persist = v => {try {localStorage.setItem('smartlab-language',v);} catch {}};
  const groups = [
    ['about','About','Giới thiệu',[
      ['Overview','Tổng quan','index.html#about'],['Our story','Lịch sử hình thành','about.html'],['News','Tin tức','news.html'],['Founders & Academic Leadership','Nhà sáng lập và lãnh đạo học thuật','founder.html'],['Achievements','Thành tích','catalog.html?section=achievements'],['Recognition','Ghi nhận','catalog.html?section=recognition'],['Portfolio','Hồ sơ năng lực','catalog.html?section=portfolio'],['Mentors','Cố vấn','mentors.html'],['Members & Alumni','Thành viên và cựu học viên','people.html'],['Supervision','Hướng dẫn','supervision.html'],['Partners','Đối tác','catalog.html?section=partners']]],
    ['research','Research','Nghiên cứu',[
      ['Overview','Tổng quan','index.html#research'],['Research Areas & Methods','Lĩnh vực và phương pháp','research.html'],['Research Projects','Dự án nghiên cứu','projects.html'],['Publications','Công trình','publications.html'],['Open Science','Khoa học mở','catalog.html?section=open']]],
    ['academy','Academy','Đào tạo',[
      ['Overview','Tổng quan','index.html#academy'],['Short Courses & Mentorship','Khóa học và đồng hành','mentorship.html'],['Training Catalogue','Danh mục đào tạo','catalog.html?section=academy'],['PhD & DBA Inquiry','Tư vấn PhD & DBA','mentorship-inquiry.html'],['Coaching','Cố vấn cá nhân','catalog.html?section=coaching'],['Admissions 2027','Tuyển sinh 2027','admissions-2027.html'],['Certificate & Recommendation Requests','Yêu cầu chứng nhận và thư giới thiệu','student-services/index.html'],['Certificate Verification','Tra cứu chứng nhận','verify.html']]],
    ['consulting','Consulting','Tư vấn',[
      ['Overview','Tổng quan','index.html#consulting'],['VIETRA Software','Phần mềm VIETRA','catalog.html?section=technology'],['Consulting Services','Dịch vụ tư vấn','consulting.html'],['Academic Services','Dịch vụ học thuật','catalog.html?section=services'],['Research Catalogue','Danh mục nghiên cứu','catalog.html']]],
    ['join','Join Us','Tham gia',[
      ['Overview','Tổng quan','index.html#join'],['Research Opportunities','Cơ hội nghiên cứu','opportunities.html'],['Contact','Liên hệ','mentorship-inquiry.html']]]
  ];
  const $ = id => document.getElementById(id);
  function init() {
    const header=$('sl-global'), nav=$('sl-nav'), menu=$('sl-menu'), lang=$('sl-language-toggle');
    if(!header||!nav||!menu||!lang) return;
    root.classList.add('sl-js');
    document.body.classList.add('sl-unified','sl-'+(path.replace(/\.html$/,'').replace(/\//g,'-')||'index'));
    const legacy=[...header.querySelectorAll('.sl-legacy button')];
    let lastLanguage = '', lastLocation = '';
    const t=(a,b)=>root.lang==='vi'?b:a;
    const close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');nav.querySelectorAll('details[open]').forEach(x=>x.open=false)};
    const top=document.createElement('button');top.type='button';top.id='sl-back-top';top.textContent='↑';top.hidden=true;document.body.append(top);
    top.onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    function scroll(){
      const f=document.querySelector('body>footer');
      const footerVisible=f && f.getBoundingClientRect().top < innerHeight;
      top.hidden=scrollY<240||!!footerVisible;
    }
    function localize(){
      const v=root.lang==='vi'?'vi':'en';
      const loc=location.pathname+location.search+location.hash;
      lang.textContent=v==='vi'?'EN':'VI';lang.setAttribute('aria-label',t('Switch to Vietnamese','Chuyển sang tiếng Anh'));
      menu.setAttribute('aria-label',t('Menu','Menu điều hướng'));
      nav.setAttribute('aria-label',t('Main navigation','Điều hướng chính'));
      top.setAttribute('aria-label',t('Back to top','Về đầu trang'));
      const trigger=header.querySelector('.sl-search-trigger');
      if(trigger){trigger.setAttribute('aria-label',t('Search','Tìm kiếm'));trigger.title=t('Search (Ctrl+K)','Tìm kiếm (Ctrl+K)')}
      if(lastLanguage!==v || lastLocation!==loc){
        lastLanguage=v;lastLocation=loc;
        nav.replaceChildren();
        for(const [key,en,vi,links] of groups){
          const d=document.createElement('details');d.className='sl-mega';
          const sum=document.createElement('summary');sum.textContent=t(en,vi);d.append(sum);
          const panel=document.createElement('div');panel.className='sl-mega-panel';
          for(const [a,b,url] of links){const l=document.createElement('a');l.href=new URL(url,base);l.textContent=t(a,b);
            if(l.pathname===location.pathname&&((url==='news.html')||(l.search===location.search&&l.hash===location.hash))){l.setAttribute('aria-current','page');sum.classList.add('sl-current')}
            panel.append(l);}
          d.append(panel);nav.append(d);
          d.addEventListener('toggle',()=>{if(d.open)nav.querySelectorAll('details[open]').forEach(x=>{if(x!==d)x.open=false})});
        }
        close();
      }
      if(!legacy.length){document.querySelectorAll('[data-en][data-vi]').forEach(e=>{if(e.dataset[v]!==undefined)e.textContent=e.dataset[v]});document.dispatchEvent(new Event('sl:language'));}
      // Standard translated browser title for standalone pages, with the dynamic view title when available.
      if(!home){const h=document.querySelector('h1');if(h&&h.innerText.trim())document.title=h.innerText.trim()+' | SMARTRIVIA Lab';}
      scroll();
    }
    if(!legacy.length)root.lang=stored();
    lang.addEventListener('click',()=>{
      const v=root.lang==='vi'?'en':'vi';
      persist(v);
      const old=$('en')&&$('vi')?$(v):legacy[0];
      if(old){
        // Existing page controllers own translated content, filters and form state.
        if(typeof old.onclick==='function'){old.click();}else {location.reload();return;}
      }else root.lang=v;
      localize();requestAnimationFrame(localize);
    });
    menu.onclick=()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));if(!open)close()};
    document.addEventListener('click',e=>{if(!header.contains(e.target)||e.target.closest('#sl-nav a'))close()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){const open=nav.querySelector('details[open]');if(open){open.open=false;open.querySelector('summary').focus()}else if(nav.classList.contains('open')){close();menu.focus()}}});
    window.addEventListener('scroll',scroll,{passive:true});
    window.addEventListener('resize',scroll,{passive:true});
    window.addEventListener('hashchange',localize);
    document.addEventListener('sl:route',localize);
    new MutationObserver(localize).observe(root,{attributes:true,attributeFilter:['lang']});
    // Render asynchronously loaded headings when they first finish, without watching the whole document.
    const heading=document.querySelector('h1');if(heading&&!home)new MutationObserver(()=>{const v=heading.innerText.trim();if(v)document.title=v+' | SMARTRIVIA Lab'}).observe(heading,{childList:true,subtree:true,characterData:true});
    localize();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
