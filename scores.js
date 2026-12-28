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
  let hideTimer;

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

  // Hit areas remain stationary. Only the facing of each book moves.
  function describe(s) {
    $('#title').textContent = title(s);
    $('#title').classList.toggle('long',s.title.length > 15);
    $('#composer').textContent = byline(s);
    $('#format').textContent = format(s);
    $('#price').textContent = price(s);
    $('#open-book').href = 'scores.html?score=' + s.id;
    $('#open-book').setAttribute('aria-label', t('Розгорнути ','Open ') + title(s));
  }
  function highlight(link) {
    clearTimeout(hideTimer);
    const index = volumes.indexOf(link);
    if (index < 0) return;
    const s = catalogue.get(link.dataset.score);
    if (selected !== s) {
      selected = s;
      volumes.forEach((el,i) => {
        el.classList.toggle('active', i === index);
        el.classList.toggle('near', Math.abs(i-index) === 1);
      });
      describe(s);
    }
    info.inert = false;
    info.classList.add('visible');
  }
  function clearSelection() {
    if (reader.open || info.matches(':focus-within') || shelf.matches(':focus-visible')) return;
    volumes.forEach(link => link.classList.remove('active','near'));
    selected = null;
    info.inert = true;
    info.classList.remove('visible');
  }
  function hideLater() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(clearSelection,1150);
  }
  info.onpointerenter = () => clearTimeout(hideTimer);
  info.onpointerleave = hideLater;
  info.onfocusout = hideLater;
  let gesture = null;
  let suppressClick = false;
  volumes.forEach((link,index) => {
    link.onpointerenter = event => {
      if (event.pointerType !== 'touch' && !reader.open) highlight(link);
    };
    link.onpointerleave = event => { if (event.pointerType !== 'touch') hideLater(); };
    link.onfocus = () => highlight(link);
    link.onblur = hideLater;
    link.ondragstart = event => event.preventDefault();
    link.onkeydown = event => {
      if (event.key === ' ') { event.preventDefault(); link.click(); return; }
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = {Home:0,End:volumes.length-1,ArrowLeft:index-1,ArrowRight:index+1}[event.key];
      volumes[(next + volumes.length) % volumes.length].focus({preventScroll:true});
    };
    link.onpointerdown = event => {
      suppressClick = false;
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      gesture = {x:event.clientX, id:event.pointerId};
      highlight(link);
    };
    link.onclick = event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (suppressClick && event.detail) { suppressClick = false; return; }
      navigate(link.dataset.score);
    };
  });
  shelf.onpointermove = event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    if (Math.abs(event.clientX-gesture.x) > 7) suppressClick = true;
    const link = document.elementFromPoint(event.clientX,event.clientY)?.closest('.volume');
    if (link) highlight(link);
  };
  shelf.onpointerup = shelf.onpointercancel = () => {gesture = null;};
  $('.library').onpointerdown = event => {
    if (!event.target.closest('.volume,.selection') && !reader.open) clearSelection();
  };
  $('#open-book').onclick = event => {
    if (!selected || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(selected.id);
  };

  // One history entry per opening. Direct edition links also close onto the shelf.
  function navigate(id) {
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
  function renderRoute() {
    const s = catalogue.get(new URL(location.href).searchParams.get('score'));
    if (zoom.open) zoom.close();
    if (basket.open) basket.close();
    if (!s) {
      document.title = t('Ноти','Sheet music') + ' · BayaNova';
      if (reader.open) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        reader.close();
        current = null;
        if (matchMedia('(hover:hover)').matches && !shelf.matches(':focus-within')) hideLater();
      }
      return;
    }
    current = s;
    document.title = title(s) + ' · BayaNova';
    highlight(volumes.find(link => link.dataset.score === s.id));
    const name = $('#book-title');
    name.textContent = title(s);
    name.className = s.title.length > 19 ? 'long' : s.title.length >= 14 ? 'medium' : '';
    $('#attribution').textContent = byline(s);
    $('#attribution').classList.toggle('extended',byline(s).length > 30);
    $('.spread').dataset.id = s.id;
    $('.illustration').src = 'assets/shelf/' + (s.id === 'lujon' ? 'lake' : s.id) + '.webp';
    $('#sample').src = s.sample;
    $('#sample').alt = t('Перша сторінка — ','First page — ') + title(s);
    $('#book-format').textContent = format(s);
    updateBag();
    setDemo(s);
    if (!reader.open) reader.showModal();
  }
  window.addEventListener('popstate',renderRoute);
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
    $('.paper-view img').src = current.sample;
    $('.paper-view img').alt = $('#sample').alt;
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
  renderRoute();
})();
