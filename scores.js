(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const {scores, tracks} = window.MEDIA_CONTENT;
  const catalogue = new Map(scores.map(s => [s.id, s]));
  const volumes = $$('.volume');
  const shelf = $('#shelf');
  const info = $('.selection');
  const reader = $('#reader');
  const zoom = $('#magnifier');
  const basket = $('#cart');
  const audio = $('#demo');
  const seek = $('#seek');
  const play = $('#play');
  const bilingual = $$('[data-en]').map(node => [node,node.textContent,node.dataset.en]);
  const labels = $$('[data-label]').map(node => [node,node.getAttribute('aria-label'),node.dataset.label]);
  const t = (ua,en) => english ? en : ua;
  // These two editions use the credit printed on the original page or cover.
  const byline = s => ({'take-off':'Yamaha Demo Song',pirates:'Main Theme'})[s.id] || s.composer;
  const title = s => s.id === 'birds' ? 'Birds of a Feather' : s.title;
  const price = s => '$' + s.price;
  const plurals = new Intl.PluralRules('uk');
  const format = ({pages}) => {
    const forms = {one:'сторінка',few:'сторінки',many:'сторінок'};
    const plural = plurals.select(pages);
    return 'PDF · ' + pages + ' ' + t(forms[plural] || forms.many, pages === 1 ? 'page' : 'pages');
  };
  let english = false;
  let selected = null;
  let current = null;
  const cart = window.BayaNovaCart;


  function setLanguage(lang) {
    english = lang === 'en';
    const choice = english ? 'en' : 'ua';
    document.documentElement.lang = english ? 'en' : 'uk';
    document.title = t('Ноти','Sheet music') + ' · BayaNova';
    bilingual.forEach(([node,ua,en]) => node.textContent = t(ua,en));
    labels.forEach(([node,ua,en]) => node.setAttribute('aria-label',t(ua,en)));
    $$('[data-lang]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.lang === choice)));
    volumes.forEach(link => link.setAttribute('aria-label',t('Розгорнути ','Open ') + title(catalogue.get(link.dataset.score))));
    if (selected) describe(selected);
    syncShelf();
    updateBag();
    try { localStorage.setItem('selectedLang',choice); } catch {}
  }
  $$('[data-lang]').forEach(button => button.onclick = () => setLanguage(button.dataset.lang));
  const menu = $('#mobile-nav');
  const menuButton = $('.menu-button');
  menuButton.onclick = () => {
    menuButton.setAttribute('aria-expanded','true');
    menu.showModal();
    $('.menu .close').focus({preventScroll:true});
  };
  menu.querySelectorAll('a,button').forEach(link => link.onclick = () => menu.close());
  menu.onclose = () => menuButton.setAttribute('aria-expanded','false');

  // Selection and physical displacement are independent. The info bar stays
  // usable when the pointer travels from a book down to the Open button.
  const turn = $('.shelf .turn');
  const track = $('.rack-track');
  const racks = $$('.rack');
  const initial = volumes.find(link => link.dataset.score === 'lujon');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let shelfIndex = 0;
  let gesture = null;
  let moving = false;
  let suppressed = false;
  let tracking = null;

  function describe(s) {
    $('#title').textContent = title(s);
    $('#title').classList.toggle('long',s.title.length > 15);
    $('#composer').textContent = byline(s);
    $('#format').textContent = format(s);
    $('#price').textContent = price(s);
    $('#open-book').href = 'scores.html?score=' + s.id;
    $('#open-book').setAttribute('aria-label', t('Розгорнути ','Open ') + title(s));
  }
  function selectBook(link) {
    if (!link || shelfIndex) return;
    const s = catalogue.get(link.dataset.score);
    if (s === selected) return;
    selected = s;
    volumes.forEach(el => el.toggleAttribute('data-selected',el === link));
    describe(s);
  }
  // Cache only the fixed hit areas. Transforming a jacket never invalidates them.
  const jackets = new Map(volumes.map(link => [link,link.querySelector('.jacket')]));
  let bounds;
  function areas() {
    return bounds ||= volumes.map(link => ({link,rect:link.getBoundingClientRect()}));
  }
  shelf.addEventListener('pointerenter',() => {
    if (!moving && !shelfIndex) areas();
  });
  new ResizeObserver(() => {bounds = null;}).observe(shelf);
  window.addEventListener('resize',() => {bounds = null;});
  window.addEventListener('scroll',() => {bounds = null;},{passive:true});

  function releaseBook(link = tracking) {
    if (!link || tracking !== link) return;
    link.classList.remove('tracking');
    jackets.get(link).style.removeProperty('transform');
    tracking = null;
  }
  function pull(link,amount) {
    if (link !== tracking) {
      releaseBook();
      tracking = link;
      link.classList.add('tracking');
      selectBook(link);
    }
    const face = link === initial;
    const dx = (face ? -1.1 : -8)*amount;
    const sx = 1 + (face ? .027 : .12)*amount;
    const sy = 1 + (face ? .033 : .044)*amount;
    // Pointer position already supplies the easing. Only spring back on exit.
    jackets.get(link).style.transform = 'translate3d('+dx+'%,0,0) scale('+sx+','+sy+')';
  }
  function follow(event) {
    if (event.pointerType === 'touch' || gesture || moving || shelfIndex || current || reader.open) return;
    const link = event.currentTarget;
    const {rect} = areas().find(area => area.link === link);
    const x = 2*(event.clientX-rect.left)/rect.width - 1;
    const y = 2*(event.clientY-rect.top)/rect.height - 1;
    const weight = Math.max(0,1-x*x)*Math.max(0,1-y*y);
    pull(link, .08 + .92*weight);
  }
  function syncShelf() {
    const empty = shelfIndex === 1;
    shelf.classList.toggle('empty',empty);
    racks.forEach((rack,i) => rack.inert = i !== shelfIndex);
    info.inert = empty;
    info.classList.toggle('visible',!empty);
    turn.setAttribute('aria-controls',racks[1-shelfIndex].id);
    turn.setAttribute('aria-label',empty ? t('Попередня поличка','Previous shelf') : t('Наступна поличка','Next shelf'));
    $('#shelf-status').textContent = empty ? t('Поличка 2 з 2, порожня','Shelf 2 of 2, empty') : t('Поличка 1 з 2','Shelf 1 of 2');
  }
  function switchShelf(index) {
    releaseBook();
    shelf.classList.remove('dragging');
    track.style.removeProperty('--shift');
    bounds = null;
    if (index === shelfIndex && !moving) return;
    if (racks[0].contains(document.activeElement) || info.contains(document.activeElement)) turn.focus({preventScroll:true});
    shelfIndex = index;
    moving = !motion.matches;
    syncShelf();
    if (!shelfIndex) selectBook(initial);
    // A rapid direction reversal can finish without a transitionend event.
    requestAnimationFrame(() => {
      const transitions = track.getAnimations?.() || [];
      Promise.allSettled(transitions.map(a => a.finished)).then(() => {
        if (!track.getAnimations?.().length) { moving = false; bounds = null; }
      });
    });
  }
  track.ontransitionend = event => { if (event.target === track) { moving = false; bounds = null; } };
  turn.onclick = () => switchShelf(1-shelfIndex);
  document.addEventListener('keydown',event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || $('dialog[open]')) return;
    if (event.key === 'Escape' && current) { dismissReader(); return; }
    if (current || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    switchShelf(event.key === 'ArrowRight' ? 1 : 0);
  });
  volumes.forEach((link,index) => {
    link.onpointerenter = link.onpointermove = follow;
    link.onpointerleave = event => {
      if (event.pointerType !== 'touch') releaseBook(link);
    };
    link.oncontextmenu = event => {
      if (event.pointerType === 'touch' || gesture?.touch) event.preventDefault();
    };
    link.onfocus = () => {
      if (gesture || current) return;
      selectBook(link);
      if (link.matches(':focus-visible')) pull(link,1);
    };
    link.onblur = () => releaseBook(link);
    link.ondragstart = event => event.preventDefault();
    link.onkeydown = event => {
      if (event.key === ' ') { event.preventDefault(); link.click(); return; }
      if (!['ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = {Home:0,End:volumes.length-1,ArrowUp:index-1,ArrowDown:index+1}[event.key];
      volumes[(next+volumes.length)%volumes.length].focus({preventScroll:true});
    };
    link.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!shelfIndex && !moving) navigate(link.dataset.score);
    };
  });
  // Tap opens a book, a horizontal swipe moves the rack. Once a finger
  // has settled on a spine, the same contact only browses the books.
  const library = $('.library');
  const holdTime = 340;
  function swiped(dx,width,elapsed) {
    return Math.abs(dx) > Math.min(84,width*.14) ||
      (Math.abs(dx) > 25 && Math.abs(dx)/Math.max(1,elapsed) > .45);
  }
  function cancelGesture() {
    if (!gesture) return;
    clearTimeout(gesture.timer);
    const {mode} = gesture;
    gesture = null;
    if (mode === 'drag') switchShelf(shelfIndex);
    if (mode === 'browse') releaseBook();
  }
  library.addEventListener('pointerdown',event => {
    if (!event.isPrimary) {cancelGesture(); return;}
    suppressed = false;
    if (event.button !== 0 || event.target.closest('button,.selection') || current) return;
    const link = event.target.closest('.volume');
    const g = gesture = {
      id:event.pointerId, x:event.clientX, y:event.clientY, start:event.timeStamp,
      touch:event.pointerType === 'touch', mode:'tap', width:track.getBoundingClientRect().width
    };
    if (!link || !g.touch || shelfIndex || moving) return;
    g.timer = setTimeout(() => {
      if (gesture !== g || g.mode !== 'tap' || current || moving || shelfIndex) return;
      g.mode = 'browse';
      suppressed = true;
      areas();
      library.setPointerCapture(g.id);
      pull(link,1);
    },holdTime);
  });
  function browseAt(event) {
    // Keep the last spine selected even if the finger slips beyond the row.
    const hit = areas().find(({rect:r}) =>
      event.clientX >= r.left && event.clientX < r.right &&
      event.clientY >= r.top - 12 && event.clientY <= r.bottom + 12);
    if (hit && tracking !== hit.link) pull(hit.link,1);
  }
  library.addEventListener('pointermove',event => {
    const g = gesture;
    if (!g || g.id !== event.pointerId) return;
    if (g.mode === 'browse') return browseAt(event);
    const dx = event.clientX-g.x, dy = event.clientY-g.y;
    if (g.mode === 'tap') {
      if (Math.max(Math.abs(dx),Math.abs(dy)) < 9) return;
      clearTimeout(g.timer);
      if (Math.abs(dx) < Math.abs(dy)*1.15) {cancelGesture();return;}
      g.mode = 'drag';
      suppressed = true;
      library.setPointerCapture(g.id);
      // A reverse swipe can start while the track is still settling.
      g.origin = track.getBoundingClientRect().left - track.parentElement.getBoundingClientRect().left;
      shelf.classList.add('dragging');
      releaseBook();
    }
    if (motion.matches) return;
    const shift = Math.max(-100,Math.min(0,100*(g.origin+dx)/g.width));
    track.style.setProperty('--shift',shift+'%');
  });
  window.addEventListener('pointerup',event => {
    const g = gesture;
    if (!g || g.id !== event.pointerId) return;
    if (g.mode === 'browse') {
      // End capture without retracting the book or activating its link.
      gesture = null;
      browseAt(event);
      return;
    }
    if (g.mode !== 'drag') {cancelGesture();return;}
    gesture = null;
    const dx = event.clientX-g.x;
    const commit = swiped(dx,g.width,event.timeStamp-g.start);
    switchShelf(commit ? (dx<0 ? 1 : 0) : shelfIndex);
  });
  window.addEventListener('pointercancel',event => {
    if (event.pointerId === gesture?.id) cancelGesture();
  });
  library.addEventListener('lostpointercapture',event => {
    if (event.target === library && event.pointerId === gesture?.id) cancelGesture();
  });
  window.addEventListener('blur',cancelGesture);
  window.addEventListener('pagehide',cancelGesture);
  library.addEventListener('click',event => {
    if (!suppressed || !event.detail) return;
    suppressed = false;
    event.preventDefault();
    event.stopPropagation();
  },true);
  $('#open-book').onclick = event => {
    if (!selected || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(selected.id);
  };

  // One history entry per opening. Direct edition links also close onto the shelf.
  function navigate(id) {
    if (current) return;
    const url = new URL(location.href);
    url.searchParams.set('score',id);
    history.pushState({fromShelf:true},'',url);
    renderRoute();
  }
  function dismissReader() {
    if (history.state?.fromShelf) { history.back(); return; }
    const url = new URL(location.href);
    url.searchParams.delete('score');
    history.replaceState(null,'',url);
    renderRoute();
  }
  // Decode new elements off-screen. Discarding a superseded request prevents
  // a slow response from an earlier book entering the next spread.
  let revision = 0;
  async function renderRoute() {
    const token = ++revision;
    const s = catalogue.get(new URL(location.href).searchParams.get('score'));
    if (zoom.open) zoom.close();
    if (basket.open) basket.close();
    if (reader.open) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (!s) reader.close();
    }
    if (!reader.open) current = s || null;
    shelf.removeAttribute('aria-busy');
    if (!s) {
      document.title = t('Ноти','Sheet music') + ' · BayaNova';
      return;
    }
    switchShelf(0);
    selectBook(volumes.find(link => link.dataset.score === s.id));
    shelf.setAttribute('aria-busy','true');
    const art = new Image();
    art.className = 'illustration';
    art.alt = '';
    art.src = 'assets/shelf/' + (s.id === 'lujon' ? 'lake' : s.id) + '.webp';
    const sample = new Image();
    sample.id = 'sample';
    sample.alt = t('Перша сторінка — ','First page — ') + title(s);
    sample.src = s.sample;
    await Promise.allSettled([art.decode(),sample.decode()]);
    if (token !== revision) return;
    shelf.removeAttribute('aria-busy');
    current = s;
    $('.illustration').replaceWith(art);
    $('#sample').replaceWith(sample);
    document.title = title(s) + ' · BayaNova';
    const name = $('#book-title');
    name.textContent = title(s);
    name.className = s.title.length > 19 ? 'long' : s.title.length >= 14 ? 'medium' : '';
    $('#attribution').textContent = byline(s);
    $('#attribution').classList.toggle('extended',byline(s).length > 30);
    $('.spread').dataset.id = s.id;
    $('#book-format').textContent = format(s);
    updateBag();
    setDemo(s);
    if (!reader.open) reader.showModal();
  }
  window.addEventListener('popstate',renderRoute);
  // Keep a single history entry for the entire reading session.
  function adjacentBook(step) {
    const url = new URL(location.href);
    const index = volumes.findIndex(link => link.dataset.score === url.searchParams.get('score'));
    const next = volumes[(index + step + volumes.length) % volumes.length];
    url.searchParams.set('score',next.dataset.score);
    history.replaceState(history.state,'',url);
    renderRoute();
  }
  $$('#reader [data-step]').forEach(button => {
    button.onclick = () => adjacentBook(Number(button.dataset.step));
  });
  reader.addEventListener('keydown',event => {
    if (event.target === seek || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    adjacentBook(event.key === 'ArrowLeft' ? -1 : 1);
  });
  // A swipe across either page must not also zoom the sample or close the
  // dialog. The audio slider, purchase button and magnifier own their gestures.
  let swipe = null;
  let skipTap = false;
  reader.addEventListener('pointerdown',event => {
    if (!event.isPrimary) {swipe = null;skipTap = true;return;}
    skipTap = false;
    if (event.button !== 0 || event.target.closest('.book-tools,.dismiss,.turn')) return;
    swipe = {id:event.pointerId,x:event.clientX,y:event.clientY,start:event.timeStamp};
  });
  reader.addEventListener('pointermove',event => {
    if (event.pointerId !== swipe?.id || skipTap) return;
    const dx = Math.abs(event.clientX-swipe.x), dy = Math.abs(event.clientY-swipe.y);
    if (Math.max(dx,dy) < 9) return;
    skipTap = true;
    if (dx < dy*1.2) {swipe = null;return;}
    reader.setPointerCapture(event.pointerId);
  });
  reader.addEventListener('pointerup',event => {
    if (event.pointerId !== swipe?.id) return;
    const dx = event.clientX-swipe.x, dy = event.clientY-swipe.y;
    const elapsed = event.timeStamp-swipe.start;
    swipe = null;
    if (Math.abs(dx) <= Math.abs(dy)*1.2 || !swiped(dx,reader.clientWidth,elapsed)) return;
    skipTap = true;
    adjacentBook(dx < 0 ? 1 : -1);
  });
  reader.addEventListener('pointercancel',() => {swipe = null;});
  reader.addEventListener('close',() => {swipe = null;skipTap = false;});
  reader.addEventListener('click',event => {
    if (!skipTap || !event.detail) return;
    event.preventDefault();
    event.stopPropagation();
    skipTap = false;
  },true);
  reader.oncancel = event => {event.preventDefault(); dismissReader();};
  reader.onclick = event => {
    if (event.target === reader || event.target.closest('.dismiss')) dismissReader();
  };
  $('#magnifier .close').onclick = () => zoom.close();
  const paper = $('.paper-view');
  const enlargement = $('.paper-view button');
  function zoomState(enlarged) {
    enlargement.classList.toggle('enlarged',enlarged);
    enlargement.setAttribute('aria-label',enlarged ? t('Зменшити','Zoom out') : t('Збільшити','Zoom in'));
  }
  $('.first-page').onclick = () => {
    const enlarged = $('#sample').cloneNode();
    enlarged.removeAttribute('id');
    enlargement.replaceChildren(enlarged);
    zoomState(false);
    zoom.showModal();
    paper.scrollTo(0,0);
  };
  paper.onclick = event => {
    if (event.target === paper) { zoom.close(); return; }
    const rect = enlargement.getBoundingClientRect();
    const x = event.detail ? (event.clientX - rect.left)/rect.width : .5;
    const y = event.detail ? (event.clientY - rect.top)/rect.height : .5;
    zoomState(!enlargement.classList.contains('enlarged'));
    paper.scrollTo(enlargement.offsetWidth*x - paper.clientWidth/2, enlargement.offsetHeight*y - paper.clientHeight/2);
  };

  // Play only the local demo attached to the open edition.
  const bars = Array.from({length:53},(_,i) => {
    const bar = document.createElement('i');
    bar.style.height = (7+Math.abs(Math.sin(i*.28)*Math.sin(i*.52)*59)*(i/53+.25))+'%';
    $('#bars').append(bar);
    return bar;
  });
  const time = seconds => Math.floor(seconds/60) + ':' + String(Math.floor(seconds%60)).padStart(2,'0');
  let fallbackDuration = 0;
  function transport() {
    const active = !audio.paused && !audio.ended;
    play.classList.toggle('playing',active);
    play.setAttribute('aria-label',active ? t('Пауза','Pause') : t('Слухати','Listen'));
  }
  function progress() {
    const length = Number.isFinite(audio.duration) ? audio.duration : fallbackDuration;
    const ratio = length ? audio.currentTime / length : 0;
    seek.value = ratio*1000;
    seek.setAttribute('aria-valuetext',time(audio.currentTime)+' / '+time(length));
    $('#clock').textContent = time(audio.currentTime || Math.round(length));
    bars.forEach((b,i) => b.classList.toggle('played',i < ratio*bars.length));
  }
  function setDemo(s) {
    audio.pause();
    $('.listen').hidden = !s.audio;
    $('#audio-error').textContent = '';
    if (!s.audio) return;
    fallbackDuration = tracks.find(tr => tr.src === s.audio)?.duration || 0;
    audio.src = s.audio;
    audio.load();
    transport();
    progress();
  }
  play.onclick = async () => {
    if (!audio.paused) { audio.pause(); return; }
    try {
      $('#audio-error').textContent = '';
      await audio.play();
    } catch(error) {
      if (error.name !== 'AbortError') $('#audio-error').textContent = t('Запис недоступний','Recording unavailable');
    }
  };
  seek.oninput = () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration * Number(seek.value)/1000;
    progress();
  };
  audio.onloadedmetadata = audio.ontimeupdate = progress;
  audio.onplay = audio.onpause = transport;
  audio.onended = () => {audio.currentTime = 0;transport();progress();};
  window.addEventListener('pagehide',() => audio.pause());

  function updateBag() {
    if (!current) return;
    $('#add span').textContent = cart.has(current.id)
      ? t('Відкрити кошик','Open cart')
      : t('Додати до кошика','Add to cart')+' · '+price(current);
  }
  document.addEventListener('scorecartchange',updateBag);
  $('#add').onclick = () => cart.choose(current.id);
  let saved = 'ua';
  try {saved = localStorage.getItem('selectedLang');} catch {}
  setLanguage(saved);
  selectBook(initial);
  renderRoute();
})();
