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
  const bagKey = 'budnik-cart-v3';
  const bilingual = $$('[data-en]').map(node => [node,node.textContent,node.dataset.en]);
  const labels = $$('[data-label]').map(node => [node,node.getAttribute('aria-label'),node.dataset.label]);
  const t = (ua,en) => english ? en : ua;
  // These two editions use the credit printed on the original page or cover.
  const byline = s => ({'take-off':'Yamaha Demo Song',pirates:'Main Theme'})[s.id] || s.composer;
  const title = s => s.id === 'birds' ? 'Birds of a Feather' : s.title;
  const price = s => '$' + s.price;
  const format = ({pages}) => {
    const forms = {one:'сторінка',few:'сторінки',many:'сторінок'};
    const plural = new Intl.PluralRules('uk').select(pages);
    return 'PDF · ' + pages + ' ' + t(forms[plural] || forms.many, pages === 1 ? 'page' : 'pages');
  };
  let english = false;
  let selected = null;
  let current = null;
  let cart = readCart();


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
  const turn = $('.turn');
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
  function releaseBook(link = tracking) {
    if (!link) return;
    link.classList.remove('tracking');
    link.style.removeProperty('--pull');
    if (tracking === link) tracking = null;
  }
  function pull(link,amount) {
    if (link !== tracking) {
      releaseBook();
      tracking = link;
      link.classList.add('tracking');
      selectBook(link);
    }
    link.style.setProperty('--pull',amount.toFixed(3));
  }
  function follow(event) {
    if (event.pointerType === 'touch' || gesture || moving || shelfIndex || current || reader.open) return;
    const link = event.currentTarget;
    // Measure the stationary link, never the transformed jacket. This keeps
    // hover stable at the boundary between two adjacent spines.
    const rect = link.getBoundingClientRect();
    const x = 2*(event.clientX-rect.left)/rect.width - 1;
    const y = 2*(event.clientY-rect.top)/rect.height - 1;
    const weight = Math.max(0,1-x*x)*Math.max(0,1-y*y);
    pull(link, .035 + .965*weight);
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
    if (index === shelfIndex) return;
    if (racks[0].contains(document.activeElement) || info.contains(document.activeElement)) turn.focus({preventScroll:true});
    shelfIndex = index;
    moving = !motion.matches;
    syncShelf();
    if (!shelfIndex) selectBook(initial);
    // A rapid direction reversal can finish without a transitionend event.
    requestAnimationFrame(() => {
      const transitions = track.getAnimations?.() || [];
      Promise.allSettled(transitions.map(a => a.finished)).then(() => {
        if (!track.getAnimations?.().length) moving = false;
      });
    });
  }
  track.ontransitionend = event => { if(event.target === track) moving = false; };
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
    link.onpointerleave = () => releaseBook(link);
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
  // Native vertical scrolling and pinch zoom remain available. Only a
  // horizontal drag grabs the track, so a tap still opens the book directly.
  const library = $('.library');
  library.addEventListener('pointerdown',event => {
    suppressed = false;
    if (!event.isPrimary || event.button !== 0 || event.target.closest('button,.selection') || current) return;
    gesture = {id:event.pointerId,x:event.clientX,y:event.clientY,dx:0,start:event.timeStamp,drag:false,width:track.getBoundingClientRect().width};
  });
  library.addEventListener('pointermove',event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX-gesture.x, dy = event.clientY-gesture.y;
    if (!gesture.drag) {
      if (Math.max(Math.abs(dx),Math.abs(dy)) < 8) return;
      if (Math.abs(dx) < Math.abs(dy)*1.15) {gesture = null; return;}
      gesture.drag = true;
      suppressed = true;
      library.setPointerCapture(event.pointerId);
      shelf.classList.add('dragging');
      releaseBook();
    }
    gesture.dx = dx;
    if (motion.matches) return;
    const shift = Math.max(-100,Math.min(0,-100*shelfIndex+100*dx/gesture.width));
    track.style.setProperty('--shift',shift+'%');
  });
  function finish(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const {drag,dx,width,start} = gesture;
    gesture = null;
    if (!drag) return;
    const commit = event.type === 'pointerup' && (Math.abs(dx)>Math.min(84,width*.14) ||
      (Math.abs(dx)>25 && Math.abs(dx)/(event.timeStamp-start)>.45));
    switchShelf(commit ? (dx<0 ? 1 : 0) : shelfIndex);
  }
  library.addEventListener('pointerup',finish);
  library.addEventListener('pointercancel',finish);
  // Touch browsers implicitly capture the original book. The transfer to
  // the track must not be mistaken for the end of the swipe.
  library.addEventListener('lostpointercapture',event => {
    if (event.target === library) finish(event);
  });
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

  // Keep the existing site's cart and its storage format.
  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(bagKey));
      if (Array.isArray(saved)) return [...new Set(saved)].filter(id => catalogue.has(id));
    } catch {}
    return [];
  }
  function saveCart() {
    try { localStorage.setItem(bagKey,JSON.stringify(cart)); } catch {}
    updateBag();
  }
  function updateBag() {
    $('#cart-count').textContent = cart.length || '';
    $('#cart-button').setAttribute('aria-label',t('Кошик','Cart')+' ('+cart.length+')');
    if (current) {
      $('#add span').textContent = cart.includes(current.id)
        ? t('Відкрити кошик','Open cart')
        : t('Додати до кошика','Add to cart')+' · '+price(current);
    }
    if (basket.open) listItems();
  }
  function listItems() {
    $('#items').replaceChildren();
    let total = 0;
    cart.forEach(id => {
      const s = catalogue.get(id);
      total += s.price;
      const row = document.createElement('li');
      const thumb = new Image();
      thumb.alt = '';
      thumb.src = s.cover;
      const name = document.createElement('span');
      name.textContent = title(s);
      const cost = document.createElement('span');
      cost.textContent = price(s);
      const remove = document.createElement('button');
      remove.className = 'close';
      remove.setAttribute('aria-label',t('Видалити ','Remove ')+title(s));
      remove.onclick = () => {
        cart = cart.filter(item => item !== id);
        saveCart();
        $('#cart .dismiss').focus({preventScroll:true});
      };
      row.append(thumb,name,cost,remove);
      $('#items').append(row);
    });
    $('#sum').hidden = !cart.length;
    $('#sum span:last-child').textContent = '$'+total.toFixed(2);
    $('#cart-info').textContent = cart.length
      ? t('Онлайн-оплата ще не підключена. Вибрані ноти збережено у вашому кошику.','Online payment is not connected yet. Your selection is saved in this cart.')
      : t('Кошик поки порожній.','Your cart is empty.');
  }
  function showBasket() {
    listItems();
    basket.showModal();
  }
  $('#cart-button').onclick = showBasket;
  $('#cart .dismiss').onclick = () => basket.close();
  $('#add').onclick = () => {
    if (cart.includes(current.id)) {showBasket(); return;}
    cart.push(current.id);
    saveCart();
  };
  window.addEventListener('storage',event => {
    if (event.key === bagKey || event.key === null) { cart = readCart(); updateBag(); }
  });
  let saved = 'ua';
  try {saved = localStorage.getItem('selectedLang');} catch {}
  setLanguage(saved);
  selectBook(initial);
  renderRoute();
})();
