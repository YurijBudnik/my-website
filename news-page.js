(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const stories = window.BAYANOVA_STORIES;
  const count = stories.length;
  const wrap = n => (n % count + count) % count;
  const digits = number => String(number).padStart(2,'0');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const gallery = $('.showcase'), stage = $('.instrument'), copy = $('.cover-text');
  const photo = $('.photo-open'), expand = $('.expand'), sheet = $('.sheet');
  const viewer = $('#viewer'), zoom = $('.zoom');
  const draw = createBellows($('#folds'), stories);
  const translations = [...document.querySelectorAll('[data-en]')].map(el=>[el,el.textContent,el.dataset.en]);
  const labels = [...document.querySelectorAll('[data-label]')].map(el=>[el,el.getAttribute('aria-label'),el.dataset.label]);
  const local = (uk,en) => lang==='en'?en:uk;
  const current = () => stories[wrap(Math.round(position))];
  let lang='uk', position=0, target=0, expanded=false, frame=0, drag=null;
  const menu = $('#mobile-nav'), menuBtn = $('.menu-button');
  menuBtn.onclick=()=>{
    menuBtn.setAttribute('aria-expanded','true');
    menu.showModal();
    menu.querySelector('.close').focus({preventScroll:true});
  };
  menu.onclick = e=>{if(e.target.closest('button,a')) menu.close()};
  menu.onclose=()=>menuBtn.setAttribute('aria-expanded','false');

  function language(code) {
    lang=code==='en'?'en':'uk';
    document.documentElement.lang=lang;
    document.title=local('Новини та медіа','News & media')+' · BayaNova';
    gallery.setAttribute('aria-roledescription',local('карусель','carousel'));
    for (const [el,uk,en] of translations) el.textContent=local(uk,en);
    for (const [el,uk,en] of labels) el.setAttribute('aria-label',local(uk,en));
    document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===local('ua','en')));
    try { localStorage.setItem('selectedLang',local('ua','en')); } catch {}
    renderStory();
    if(expanded) renderArticle();
  }
  document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>language(b.dataset.lang));
  function toggleLabel() {
    expand.setAttribute('aria-expanded',expanded);
    expand.querySelector('span').textContent = expanded ? local('Згорнути','Collapse') : local('Розгорнути','Read more');
  }
  $('.total').textContent=digits(count);
  $('.meter i').style.width=100/count+'%';
  function renderStory() {
    const i=wrap(Math.round(position)), text=stories[i][lang];
    if ((copy.contains(document.activeElement) && !text.title) || (document.activeElement===photo && text.title)) {
      gallery.focus({preventScroll:true});
    }
    photo.hidden=Boolean(text.title);
    photo.setAttribute('aria-label',local('Збільшити фото','Enlarge photo')+' — '+text.alt);
    copy.hidden=!text.title;
    if(text.title) {
      for (const [selector,key] of [['h2','title'],['.subtitle','subtitle'],['.date','date'],['.place','place'],['.venue','venue']]) {
        const item=copy.querySelector(selector);
        item.textContent=text[key]||'';
        (key==='date'||key==='place'?item.parentElement:item).hidden=!text[key];
      }
      toggleLabel();
    }
    $('.current').textContent=digits(i+1);
    $('.meter i').style.left=100*i/count+'%';
    $('.spoken').textContent=(i+1)+local(' з ',' of ')+count+'. '+(text.title||text.alt);
  }
  function renderArticle() {
    const entry=current(), text=entry[lang];
    const date=new Intl.DateTimeFormat(local('uk-UA','en-GB'),{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(entry.published));
    $('.sheet .eyebrow').textContent=local('Архів   ·   Допис від ','Archive   ·   Posted on ')+date;
    $('#article-title').textContent=text.title;
    $('.prose').replaceChildren(...text.paragraphs.map(p=>{
      const el=document.createElement('p'); el.textContent=p; return el;
    }));
    $('.poster img').src=entry.poster;
    $('.poster img').alt=text.posterAlt;
    $('.poster').setAttribute('aria-label',local('Збільшити афішу','Enlarge poster'));
    const source=$('.article-actions a');
    source.hidden=!entry.source;
    if(entry.source) source.href=entry.source;
  }
  // Scroll with the insert as it grows. A single scrollIntoView call would
  // stop at the old bottom edge before the article has gained any height.
  let scrollFrame=0;
  function stopScroll() {cancelAnimationFrame(scrollFrame);}
  for (const type of ['wheel','touchstart','pointerdown','keydown']) {
    window.addEventListener(type,stopScroll,{passive:true,capture:true});
  }
  function moveToSection(section) {
    stopScroll();
    const start=performance.now(), y=window.scrollY, delta=section.getBoundingClientRect().top;
    function move(now) {
      const t=reduce.matches?1:Math.min(1,Math.max(0,(now-start)/670));
      window.scrollTo({top:y+delta*(1-(1-t)**3),behavior:'instant'});
      if(t<1) scrollFrame=requestAnimationFrame(move);
    }
    scrollFrame=requestAnimationFrame(move);
  }
  function article(open,scroll=true) {
    if (open===expanded) return;
    if (open) renderArticle();
    expanded=open;
    sheet.classList.toggle('open',open);
    sheet.inert=!open;
    sheet.setAttribute('aria-hidden',!open);
    toggleLabel();
    if(!scroll) return;
    const focus=open?$('#article-title'):expand;
    focus.focus({preventScroll:true});
    moveToSection(open?sheet:gallery);
  }
  expand.onclick=()=>article(!expanded);
  $('.collapse').onclick=()=>article(false);
  function showImage(src,alt) {
    const image=zoom.querySelector('img');
    image.src=src; image.alt=alt;
    zoom.setAttribute('aria-pressed','false');
    zoom.setAttribute('aria-label',local('Збільшити','Zoom in'));
    viewer.showModal();
  }
  $('.poster').onclick=()=>showImage(current().poster,current()[lang].posterAlt);
  photo.onclick=()=>showImage(current().cover,current()[lang].alt);
  viewer.querySelector('.close').onclick=()=>viewer.close();
  viewer.onclose=()=>zoom.setAttribute('aria-pressed','false');
  viewer.onclick=e=>{ if (e.target===viewer) viewer.close(); };
  zoom.onclick=()=>{
    const enlarged=zoom.getAttribute('aria-pressed')!=='true';
    zoom.setAttribute('aria-pressed',enlarged);
    zoom.setAttribute('aria-label',enlarged?local('Зменшити','Zoom out'):local('Збільшити','Zoom in'));
    viewer.scrollLeft=(viewer.scrollWidth-viewer.clientWidth)/2;
    viewer.scrollTop=0;
  };
  // Move the same SVG joints for dragging, wheel steps and keyboard navigation.
  function paint(value) {
    const before=Math.round(position);
    position=value;
    draw(value);
    if(Math.round(value)!==before) renderStory();
    const offset=value-Math.round(value);
    // Text belongs to the open face alone.
    const visibility=Math.max(0,1-Math.abs(offset)*4.4);
    copy.style.opacity=visibility*visibility;
    copy.style.transform='translate('+(-offset*34)+'%,'+((1-visibility)*3)+'%)';
    copy.inert=visibility<.8;
    photo.inert=visibility<.8;
  }
  function settle(to) {
    cancelAnimationFrame(frame);
    target=to;
    const from=position, delta=to-from;
    if (reduce.matches || Math.abs(delta)<.001) { paint(to); frame=0; return; }
    const duration=Math.min(840,320+Math.abs(delta)*440);
    const start=performance.now();
    function tick(now) {
      const t=Math.min(1,Math.max(0,(now-start)/duration));
      const u=t*t*(3-2*t);
      paint(from+delta*u);
      frame=t<1 ? requestAnimationFrame(tick) : 0;
    }
    frame=requestAnimationFrame(tick);
  }
  function step(direction) {
    if (drag) return;
    article(false,false);
    settle(Math.max(Math.ceil(position-2),Math.min(Math.floor(position+2),target+direction)));
  }
  $('.previous').onclick=()=>step(-1);
  $('.next').onclick=()=>step(1);
  document.addEventListener('keydown',e=>{
    if (viewer.open||menu.open||e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.key==='Escape'&&expanded) {article(false);return}
    if(gallery.getBoundingClientRect().bottom < innerHeight*.25) return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();
      if (!e.repeat) step(e.key==='ArrowRight'?1:-1);
    }
  });
  // Only a deliberate horizontal gesture can turn the bellows.
  // Leave vertical scrolling and pinch zoom entirely to the browser.
  let lastWheel=0, wheelAmount=0, wheelTaken=false;
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey || e.metaKey || drag || Math.abs(e.deltaX)<=1.5*Math.abs(e.deltaY)) return;
    const now=performance.now();
    const delta=e.deltaX*(e.deltaMode===1?16:e.deltaMode===2?400:1);
    if(!delta) return;
    if (now-lastWheel>175 || Math.sign(wheelAmount)!==Math.sign(delta)) {
      wheelAmount=0; wheelTaken=false;
    }
    lastWheel=now;
    if (e.cancelable) e.preventDefault();
    wheelAmount+=delta;
    if (!wheelTaken && Math.abs(wheelAmount)>=26) {
      step(Math.sign(wheelAmount)); wheelTaken=true;
    }
  },{passive:false});

  let suppressClick=false;
  stage.addEventListener('pointerdown',e=>{
    suppressClick=false;
    if (!e.isPrimary || e.button!==0 || e.target.closest('.expand')) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),moving:false};
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(!drag.moving) {
      if(Math.max(Math.abs(dx),Math.abs(dy))<6) return;
      if(Math.abs(dx)<Math.abs(dy)) {drag=null;return}
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('dragging');
      cancelAnimationFrame(frame);
      article(false,false);
      drag.moving=true; suppressClick=true;
      drag.start=position;
      drag.width=Math.min(innerWidth*.61,stage.clientWidth*.314);
    }
    drag.shift=Math.max(-1,Math.min(1,-dx/drag.width));
    if(!reduce.matches) paint(drag.start+drag.shift);
  });
  function release(e) {
    if (!drag || e.pointerId!==drag.id) return;
    const d=drag;
    drag=null;
    if(!d.moving) return;
    stage.classList.remove('dragging');
    const fast=performance.now()-d.time<310;
    const advance= Math.abs(d.shift)>(fast ? .09 : .23) && e.type!=='pointercancel';
    const to=advance ? Math.round(d.start)+Math.sign(d.shift) : Math.round(d.start);
    settle(to);
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>window.addEventListener(type,release));
  stage.addEventListener('click',e=>{
    if(suppressClick&&e.detail>0) {
      suppressClick=false; e.preventDefault(); e.stopPropagation(); return;
    }
    if(e.target.closest('button')) return;
    const pane=e.target.closest('[data-side]');
    if(!pane) return;
    const side=Number(pane.dataset.side);
    if(side) step(Math.sign(side));
    else if(!current()[lang].title) photo.click();
  },true);
  let saved;
  try {saved=localStorage.getItem('selectedLang')} catch {}
  language(saved);
})();
