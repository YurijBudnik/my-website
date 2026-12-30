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
    photo.setAttribute('aria-label',local('Збільшити фото','Enlarge photo')+' — '+(text.alt||text.title));
    copy.hidden=!text.title;
    copy.dataset.story=stories[i].id;
    if(text.title) {
      for (const [selector,key] of [['h2','title'],['.subtitle','subtitle'],['.date','date'],['.place','place'],['.venue','venue']]) {
        const item=copy.querySelector(selector);
        item.textContent=text[key]||'';
        (key==='date'||key==='place'?item.parentElement:item).hidden=!text[key];
      }
      copy.querySelector('.facts').hidden=!(text.date||text.place);
      if(stories[i].eventId && text.venue && text.place){
        copy.querySelector('.place').textContent=[text.place,text.venue].filter(Boolean).join(' · ');
        copy.querySelector('.venue').hidden=true;
      }
      toggleLabel();
    }
    $('.current').textContent=digits(i+1);
    $('.meter i').style.left=100*i/count+'%';
    $('.spoken').textContent=(i+1)+local(' з ',' of ')+count+'. '+(text.title||text.alt);
  }
  function node(tag,value='') {
    const el=document.createElement(tag);
    el.textContent=value;
    return el;
  }
  function addMedia(container,assets) {
    for(const asset of assets||[]) {
      const label=asset[lang]||asset.uk||'';
      if(asset.kind==='image') {
        const button=node('button'), img=node('img');
        img.src=asset.src; img.alt=label; img.loading='lazy';
        button.className='archive-image';
        button.setAttribute('aria-label',local('Збільшити фото','Enlarge photo')+' '+label);
        button.onclick=()=>showImage(asset.src,label);
        button.append(img);
        container.append(button);
      } else if(asset.kind==='video') {
        const video=node('video');
        video.controls=true; video.playsInline=true; video.preload='metadata';
        video.src=asset.src;
        if(asset.poster) video.poster=asset.poster;
        if(label) video.setAttribute('aria-label',label);
        container.append(video);
      } else if(asset.kind==='file') {
        const link=node('a',label||local('Завантажити матеріал','Download file'));
        link.href=asset.src; link.download='';
        container.append(link);
      }
    }
  }
  function renderArticle() {
    const entry=current(), text=entry[lang], organizer=entry.type==='organizer';
    const date=entry.published ? new Intl.DateTimeFormat(local('uk-UA','en-GB'),{
      year:'numeric',month:'long',day:'numeric',timeZone:'UTC'
    }).format(new Date(entry.published)) : '';
    const label=$('.sheet .eyebrow');
    label.textContent=entry.type==='press' ?
      [text.publication,text.author,date].filter(Boolean).join(' · ') :
      local('Архів','Archive')+(date?local('   ·   Допис від ','   ·   Posted on ')+date:'');
    label.hidden=organizer||!label.textContent;
    const title=$('#article-title');
    title.textContent=text.articleTitle||text.title;
    if(text.subtitle) title.append(' ',node('span',text.subtitle));
    const line=$('.event-line');
    line.textContent=[text.date,[text.place,text.venue].filter(Boolean).join(organizer?' · ':', ')].filter(Boolean).join(text.event?'\n':' · ');
    line.hidden=!line.textContent;
    const prose=$('.prose');
    prose.replaceChildren();
    const artwork=entry.poster||entry.image;
    const article=sheet.querySelector('article');
    article.classList.toggle('single',organizer||!artwork);
    article.classList.toggle('quotation',organizer);
    posterFigure.hidden=!artwork;
    posterFigure.classList.toggle('stage-photo',!!entry.squareCrop);
    posterFigure.querySelector('figcaption')?.remove();
    if(artwork) {
      const img=posterFigure.querySelector('img');
      img.src=artwork;
      img.alt=text.posterAlt||text.imageAlt||text.alt||text.title;
      for(const dim of ['width','height']){
        const value=entry[dim==='width'?'posterWidth':'posterHeight'];
        if(value) img.setAttribute(dim,value);
        else img.removeAttribute(dim);
      }
      posterFigure.querySelector('button').setAttribute('aria-label',entry.poster ? local('Збільшити афішу','Enlarge poster') : local('Збільшити фото','Enlarge photo'));
    }
    if(organizer) {
      line.after(posterFigure);
      posterFigure.append(node('figcaption',local('З публікації організатора','From the organiser’s post')));
      const quote=node('blockquote',entry.original);
      quote.lang=entry.originalLang||'uk';
      prose.append(quote,node('strong',text.author),node('time',date));
      prose.querySelector('time').dateTime=entry.published;
    } else {
      $('.article-copy').after(posterFigure);
      for(const p of text.paragraphs||[]) prose.append(node('p',p));
      if(text.closing) {
        const ending=node('p');
        ending.append(node('em',text.closing));
        prose.append(ending);
      }
    }
    addMedia(prose,entry.media);
    prose.hidden=!prose.childElementCount;
    const info=$('.event-info');
    info.hidden=!text.event?.length;
    info.replaceChildren(...(text.event||[]).map((line,i)=>node(i?'p':'strong',line)));
    $('.performers').hidden=!text.cast?.length;
    $('#cast-heading').textContent=text.castTitle||'';
    $('#cast-heading').hidden=!text.castTitle;
    $('.performers ul').replaceChildren(...(text.cast||[]).map(name=>node('li',name)));
    $('.credit').textContent=text.credit||'';
    $('.credit').hidden=!text.credit;
    const source=$('.article-actions a');
    source.hidden=!entry.source;
    if(entry.source) {
      source.href=entry.source;
      source.textContent=text.sourceLabel || (entry.platform==='Facebook' ? local('Допис у Facebook','Post on Facebook') :
        local('Переглянути оригінал','View original')+(entry.platform?local(' в ',' on ')+entry.platform:'')+' ↗');
    } else source.removeAttribute('href');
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
  // Long articles can push the poster several screens below the title.
  const posterFigure=$('.sheet figure');
  const reveal='IntersectionObserver' in window && new IntersectionObserver(entries=>{
    if(expanded && entries.some(item=>item.isIntersecting)) {
      posterFigure.classList.add('in-view');
      reveal.unobserve(posterFigure);
    }
  });
  // Match the home page's fixed button, even on short news pages.
  const backTop=$('.back-top');
  let backAt, topShown;
  function updateBackTop() {
    const shown = window.scrollY >= backAt;
    if (shown === topShown) return;
    topShown = shown;
    backTop.classList.toggle('shown',shown);
  }
  function sizeBackTop() {
    backAt = Math.min(120,window.innerHeight*.15);
    updateBackTop();
  }
  window.addEventListener('scroll',updateBackTop,{passive:true});
  window.addEventListener('resize',sizeBackTop);
  window.addEventListener('pageshow',sizeBackTop);
  sizeBackTop();
  function article(open,scroll=true) {
    if (open===expanded) return;
    if (open) renderArticle();
    if(!open) sheet.querySelectorAll('video').forEach(video=>video.pause());
    expanded=open;
    if(reveal) {
      reveal.unobserve(posterFigure);
      posterFigure.classList.remove('in-view');
      if(open) reveal.observe(posterFigure);
    }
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
  $('.poster').onclick=()=>{
    const img=posterFigure.querySelector('img');
    showImage(img.src,img.alt);
  };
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
  function settle(to, released=false) {
    cancelAnimationFrame(frame);
    target=to;
    const from=position, delta=to-from;
    stage.style.opacity='';
    if (Math.abs(delta)<.001) { paint(to); frame=0; return; }
    const fade=reduce.matches;
    const duration=fade ? 360 : released ? 380+Math.abs(delta)*350 : Math.min(900,340+Math.abs(delta)*460);
    // Slow frames should not consume the entire turn in one paint.
    let elapsed=0, previous;
    function tick(now) {
      elapsed+=previous===undefined ? 0 : Math.min(42,Math.max(0,now-previous));
      previous=now;
      const t=Math.min(1,elapsed/duration);
      if(fade) {
        stage.style.opacity=t===1 ? '' : String(Math.abs(1-2*t));
        if(t>=.5 && position!==to) paint(to);
      } else {
        const u=released ? t*(2-t) : t*t*(3-2*t);
        paint(from+delta*u);
      }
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

  // Follow horizontal movement at the display refresh rate. Keep the
  // browser in charge of vertical panning and two-finger zoom.
  let suppressClick=false;
  function follow(d,now) {
    frame=0;
    if(drag!==d) return;
    const dt=Math.min(42,Math.max(1,now-d.last));
    d.last=now;
    const gap=d.start+d.shift-position;
    if(Math.abs(gap)<.001) {paint(d.start+d.shift);return}
    paint(position+gap*(1-Math.exp(-dt/62)));
    frame=requestAnimationFrame(t=>follow(d,t));
  }
  gallery.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || drag) return;
    suppressClick=false;
    if(e.pointerType==='mouse' && (!stage.contains(e.target)||e.target.closest('.expand'))) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,moving:false};
  });
  gallery.addEventListener('pointermove',e=>{
    const d=drag;
    if(!d || d.id!==e.pointerId) return;
    const dx=e.clientX-d.x, dy=e.clientY-d.y;
    if(!d.moving) {
      if(Math.max(Math.abs(dx),Math.abs(dy))<6) return;
      if(Math.abs(dx)<=Math.abs(dy)) {drag=null;return}
      gallery.setPointerCapture(e.pointerId);
      stage.classList.add('dragging');
      cancelAnimationFrame(frame);
      frame=0;
      article(false,false);
      d.moving=true;
      suppressClick=true;
      d.start=position;
      stage.style.opacity='';
      d.last=performance.now();
      d.touch=e.pointerType!=='mouse';
      d.width=gallery.clientWidth*(d.touch ? .76 : .53);
    }
    const limit=d.touch ? .8 : 1;
    d.shift=Math.max(-limit,Math.min(limit,-dx/d.width));
    if(!reduce.matches && !frame) frame=requestAnimationFrame(t=>follow(d,t));
  });
  function release(e) {
    const d=drag;
    if(!d || e.pointerId!==d.id) return;
    // On touch screens the original child loses implicit capture when
    // the gallery takes over. That bubbling event is not the end of a swipe.
    if(e.type==='lostpointercapture' && (e.target!==gallery || !d.moving)) return;
    drag=null;
    if(!d.moving) return;
    stage.classList.remove('dragging');
    const fast=e.timeStamp-d.time<310;
    const advance=e.type==='pointerup' && Math.abs(d.shift)>(fast ? .09 : .23);
    settle(Math.round(d.start)+(advance?Math.sign(d.shift):0),true);
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>window.addEventListener(type,release));
  gallery.addEventListener('click',e=>{
    if(suppressClick&&e.detail>0) {
      suppressClick=false; e.preventDefault(); e.stopPropagation(); return;
    }
    if(!stage.contains(e.target)) return;
    if(e.target.closest('button')) return;
    const pane=e.target.closest('[data-side]');
    if(!pane) return;
    const side=Number(pane.dataset.side);
    if(side) step(Math.sign(side));
    else if(!current()[lang].title) photo.click();
  },true);
  const requested=new URLSearchParams(location.search).get('story');
  const initial=stories.findIndex(entry=>entry.id===requested);
  if(initial>0) {
    position=target=initial;
    draw(initial);
  }
  let saved;
  try {saved=localStorage.getItem('selectedLang')} catch {}
  language(saved);
  if(initial>=0 && stories[initial][lang].title && location.hash==="#article") article(true);
})();
