(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const compact = matchMedia('(max-width:760px), (max-aspect-ratio:11/10)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const bounded = n => Math.max(0, Math.min(1, n));
  const ease = (n, start = 0, end = 1) => {
    const t = bounded((n - start) / (end - start));
    return t * t * (3 - 2 * t);
  };

  // The language setting is shared with the existing media and biography pages.
  const bilingual = $$('[data-en]').map(node => [node, node.textContent, node.dataset.en]);
  const altText = $$('[data-alt]').map(node => [node, node.alt, node.dataset.alt]);
  const labels = $$('[data-label]').map(node => [node, node.ariaLabel || node.getAttribute('aria-label'), node.dataset.label]);
  let english = false;
  function setLanguage(lang) {
    english = lang === 'en';
    const choice = english ? 'en' : 'ua';
    document.documentElement.lang = english ? 'en' : 'uk';
    document.title = (english ? 'Yurij Budnik' : 'Юрій Буднік') + ' · BayaNova';
    bilingual.forEach(([node, ua, en]) => { node.textContent = english ? en : ua; });
    altText.forEach(([node, ua, en]) => { node.alt = english ? en : ua; });
    labels.forEach(([node, ua, en]) => node.setAttribute('aria-label', english ? en : ua));
    $$('[data-lang]').forEach(btn => btn.setAttribute('aria-pressed', String(choice === btn.dataset.lang)));
    try { localStorage.setItem('selectedLang', choice); } catch { /* Storage is optional. */ }
    updateTracks();
    measureSoon();
  }
  $$('[data-lang]').forEach(btn => btn.addEventListener('click', () => setLanguage(btn.dataset.lang)));

  const menu = $('#mobile-nav');
  const menuButton = $('.menu-button');
  menuButton.addEventListener('click', () => {
    menuButton.setAttribute('aria-expanded', 'true');
    menu.showModal();
    $('.menu .close').focus({preventScroll:true});
  });
  menu.querySelectorAll('a,button').forEach(link => link.addEventListener('click', () => menu.close()));
  menu.addEventListener('close', () => menuButton.setAttribute('aria-expanded', 'false'));

  // These envelopes are measured from the actual four audio files.
  const envelopes = [
    [[7,17,21,33,32,32,35,46,37,33,53,46,46,51,60,47,79,72,51,54,62,77,55,53,86,62,92,82,78,81,75,95,98,94,100],[14,32,32,43,42,50,56,70,63,69,57,77,91,79,96,100]],
    [[20,30,41,44,43,38,56,63,71,43,36,42,45,48,60,78,94,100,69,38,38,32,44,33,25,16,25,26,5,2,2,2,2,2,2],[29,46,49,73,50,47,64,100,78,38,43,23,26,2,2,2]],
    [[26,55,77,82,81,82,73,67,74,78,65,100,76,97,78,89,88,74,77,85,93,75,68,82,82,95,92,91,97,87,85,93,79,70,76],[58,75,90,73,75,93,96,86,82,93,78,94,100,89,93,77]],
    [[56,86,91,71,70,89,78,86,87,100,98,98,77,71,65,73,61,49,52,49,50,43,42,39,34,76,74,73,75,63,95,76,84,64,48],[79,82,85,87,100,92,72,67,52,50,43,65,78,77,88,62]]
  ];
  const audio = $('#recording');
  const player = $('.music');
  const status = $('.player-status');
  const tracks = $$('.track').map((row, index) => {
    const wave = row.querySelector('.wave');
    envelopes[index].forEach((values, format) => {
      values.forEach(value => {
        const bar = document.createElement('b');
        bar.className = format ? 'mobile-bar' : 'wide-bar';
        bar.style.height = value + '%';
        wave.appendChild(bar);
      });
    });
    return {
      row, title:row.querySelector('.song').textContent, button:row.querySelector('button'),
      slider:row.querySelector('input'), total:row.querySelector('.length').textContent
    };
  });
  let active = 0;
  let pendingSeek = null;
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0');
  function progress() {
    const {row, slider, total} = tracks[active];
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
    const ratio = pendingSeek ?? (duration ? audio.currentTime / duration : 0);
    slider.value = String(Math.round(1000 * bounded(ratio)));
    slider.setAttribute('aria-valuetext', clock(ratio * duration) + ' / ' + total);
    row.style.setProperty('--amount', 100 * bounded(ratio) + '%');
    row.classList.toggle('started', ratio > 0 || !audio.paused);
  }
  function updateTracks() {
    player.classList.toggle('is-playing', !audio.paused);
    tracks.forEach(({row, title, button, slider, total}, i) => {
      const playing = i === active && !audio.paused;
      const action = playing ? (english ? 'Pause' : 'Пауза') : (english ? 'Play' : 'Слухати');
      row.classList.toggle('selected', i === active);
      row.classList.toggle('playing', playing);
      button.setAttribute('aria-label', action + ' — ' + title);
      slider.setAttribute('aria-label', (english ? 'Seek in ' : 'Позиція — ') + title);
      if (i !== active) {
        slider.value = '0';
        slider.setAttribute('aria-valuetext','0:00 / ' + total);
        row.classList.remove('started');
      }
    });
    progress();
  }
  function load(index) {
    status.textContent = '';
    if (active === index && audio.hasAttribute('src') && !audio.error) return;
    audio.pause();
    active = index;
    pendingSeek = null;
    audio.src = tracks[active].row.dataset.audio;
    audio.load();
    updateTracks();
  }
  function problem() {
    status.textContent = english ? 'Playback failed. Try again or open all demos.' : 'Не вдалося відтворити запис. Спробуй ще раз або відкрий усі демо.';
    updateTracks();
  }
  function play(index) {
    load(index);
    audio.play().catch(error => {
      if (index === active && error.name !== 'AbortError') problem();
    });
  }
  function applySeek() {
    if (pendingSeek !== null && Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = pendingSeek * audio.duration;
      pendingSeek = null;
    }
    progress();
  }
  tracks.forEach(({button, slider}, index) => {
    button.addEventListener('click', () => {
      if (active === index && !audio.paused) audio.pause();
      else play(index);
    });
    slider.addEventListener('input', () => {
      const ratio = Number(slider.value) / 1000;
      const start = active !== index || !audio.hasAttribute('src');
      load(index);
      pendingSeek = ratio;
      applySeek();
      if (start) play(index);
    });
  });
  audio.addEventListener('loadedmetadata', applySeek);
  audio.addEventListener('timeupdate', progress);
  audio.addEventListener('play', updateTracks);
  audio.addEventListener('pause', updateTracks);
  audio.addEventListener('ended', () => { audio.currentTime = 0; updateTracks(); });
  audio.addEventListener('error', problem);
  $('.opening .pill').addEventListener('click', event => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && audio.paused) play(active);
  });

  // Leave playback to YouTube. Stop a demo even when the video opens in a new tab.
  $('.watch').addEventListener('click', () => audio.pause());
  addEventListener('pagehide', () => { audio.pause(); if (menu.open) menu.close(); });

  // Geometry is measured on resize and font changes only. Scrolling changes
  // transforms and opacity without taking control of the browser's scroll.
  const mast = $('.mast'), hero = $('.hero'), portrait = $('.hero-art');
  const given = $('.given'), family = $('.family'), opening = $('.opening'), down = $('.down');
  const prologue = $('.prologue'), bellows = $('.bellows'), intro = $('.prologue p');
  const story = $('.story'), hands = $('.detail'), thought = $('.story-copy');
  const backTop = $('.back-top');
  const listening = $('.listening'), record = $('.record-sleeve'), vinyl = $('.vinyl');
  const musicHead = $('#recordings'), demos = $('.demos');
  const catalog = $('.catalog'), editions = $$('.edition'), catalogHead = $('.catalog-head');
  const finale = $('.finale'), stage = $('.stage'), stageArt = $('.stage picture');
  const contact = $('.collaboration'), footer = $('footer');
  const fx = new Set();
  let metrics, timeline, lastY, topShown, nextFrame = 0, needGeometry = true;

  // Stop only the decorative loops when far away. Audio playback is independent.
  if ('IntersectionObserver' in window) {
    const loops = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        target.style.animationPlayState = isIntersecting ? '' : 'paused';
      }
    }, {rootMargin:'160px 0px'});
    for (const el of [hands.firstElementChild,vinyl.firstElementChild]) loops.observe(el);
  }

  function paint(node, transform, opacity) {
    fx.add(node);
    node.style.transform = transform;
    node.style.opacity = opacity == null ? '' : String(opacity);
  }
  function rise(node, amount, distance) {
    paint(node, 'translate3d(0,' + (1-amount) * distance + 'px,0)', amount);
  }
  function measure() {
    const slim = compact.matches;
    const h = document.documentElement.clientHeight;
    const unit = prologue.offsetWidth / (slim ? 402 : 1440);
    const y = scrollY;
    const top = node => node.getBoundingClientRect().top + y;
    const logo = bellows.getBoundingClientRect(), film = finale.getBoundingClientRect();
    metrics = {
      slim,h,unit,heroHeight:hero.offsetHeight,prologue:top(prologue),
      emblem:logo.top+y+logo.height/2,story:top(story),music:top(listening),
      notes:top(catalog),notesHeight:catalog.offsetHeight,video:film.top+y,finish:film.bottom+y-h,
      contact:film.top+y+contact.offsetTop,pinned:getComputedStyle(stage).position === 'absolute'
    };
    lastY = null;
    timeline = reduced.matches ? [] : buildTimeline(metrics);
    needGeometry = false;
    if (!slim && menu.open) menu.close();
  }

  // These intervals are built only when the layout changes. Each callback
  // also works for a jump straight across its interval in either direction.
  function buildTimeline(m) {
    const {unit,slim,h,heroHeight,emblem,video,finish} = m;
    const spans = [];
    function during(a,b,update) {
      spans.push({from:Math.min(a,b),to:Math.max(a,b),update});
    }
    function reveal(node,from,to,distance) {
      during(from,to,y => rise(node,ease(y,from,to),distance));
    }

    during(0,.57*heroHeight,y => {
      const passage = y / heroHeight;
      const spread = ease(passage,0,.48);
      const nameOpacity = 1 - ease(passage,.025,.38);
      const split = spread * unit * (slim ? 83 : 112);
      paint(given,'translate3d('+(-split)+'px,0,0)',nameOpacity);
      paint(family,'translate3d('+split+'px,0,0)',nameOpacity);
      paint(mast,'translate3d(0,'+(-32*spread)+'px,0)',1-ease(passage,0,.24));
      paint(opening,'translateY('+(-20*spread)+'px)',1-ease(passage,.04,.57));
      paint(down,'',1-ease(passage,0,.2));
      opening.style.pointerEvents = passage >= .56 ? 'none' : '';
      down.style.pointerEvents = passage >= .19 ? 'none' : '';
    });
    during(0,heroHeight,y => {
      const passage = y / heroHeight;
      paint(portrait,'translate3d(0,'+Math.min(y,heroHeight)*.16+'px,0) scale('+(1+.09*ease(passage,0,.85))+')',1-ease(passage,.05,.74));
    });

    // The logo settles when its real center reaches the viewport midpoint.
    const settle = emblem-.5*h;
    during(emblem-1.33*h,settle,y => {
      const open = ease(y,emblem-1.33*h,settle);
      paint(bellows,'scale('+(slim ? .88+.12*open : .78+.24*open)+')',ease(y,emblem-1.32*h,emblem-.75*h));
    });
    const prologueIn = m.prologue-h;
    reveal(intro,prologueIn+(slim?182:403)*unit,prologueIn+(slim?350:675)*unit,(slim?28:65)*unit);
    const detail = m.story + (slim?215:376)*unit;
    during(detail-1.48*h,detail+.4*h,y => {
      const progress = (detail-y)/h;
      const approach = ease(progress,1.34,.42), leave = ease(progress,.41,-.4);
      paint(hands,'translate3d(0,'+(leave*(slim?54:155)-(slim?0:27)*approach)*unit+'px,0) scale('+(1+.13*(1-approach)+.07*leave)+')',ease(progress,1.48,.73)*(1-leave));
    });
    const storyIn = m.story-h;
    reveal(thought,storyIn+(slim?310:105)*unit,storyIn+(slim?556:450)*unit,(slim?25:61)*unit);

    const musicIn = m.music-h;
    const headingEnd = musicIn+(slim?136:325)*unit;
    reveal(musicHead,musicIn+48*unit,headingEnd,34*unit);
    if (slim) rise(demos,1,34*unit);
    else reveal(demos,musicIn+48*unit,headingEnd,34*unit);
    const recordFrom = musicIn+(slim?140:210)*unit, recordTo = musicIn+(slim?380:600)*unit;
    during(recordFrom,recordTo,y => {
      const amount = ease(y,recordFrom,recordTo);
      paint(record,'translate3d(0,'+((1-amount)*58*unit)+'px,0) scale('+(.95+amount*.05)+')',amount);
    });
    const vinylFrom = musicIn+(slim?316:505)*unit, vinylTo = musicIn+Math.min(h*.99,(slim?635:882)*unit);
    during(vinylFrom,vinylTo,y => {
      const extend = ease(y,vinylFrom,vinylTo);
      paint(vinyl,'translate3d('+(-43*(1-extend))+'%,0,0) rotate('+(-.52*(1-extend))+'rad)');
    });
    tracks.forEach(({row},i) => {
      const at = musicIn+(slim ? 408+84*i : 210+48*i)*unit;
      reveal(row,at,at+(slim?120:260)*unit,(slim?16:46)*unit);
    });

    const notesIn = m.notes-h;
    if (!slim) reveal(catalogHead,notesIn,notesIn+Math.min(m.notesHeight,h)*.47,44*unit);
    else paint(catalogHead,'',1);
    editions.forEach((book,i) => {
      const from = notesIn+(slim ? Math.floor(i/2)*308+155+(i%2)*20 : 232+i*36)*unit;
      const to = slim ? from+188*unit : notesIn+(612+i*34)*unit;
      reveal(book,from,to,(slim?32:66)*unit);
    });

    // The caption and both links stay in place. Only the background changes.
    if (m.pinned) {
      stage.style.setProperty('--stage-unit',unit+'px');
      const videoIn = video-h;
      const exitFrom = Math.min(video,finish-180*unit);
      during(videoIn,Math.max(video,finish),y => {
        const arrival = bounded((y-videoIn)/h);
        const shrink = ease(y,exitFrom,finish);
        stage.style.setProperty('--exit',String(shrink));
        paint(stageArt,'translate3d(0,'+((120*(1-arrival)-7*shrink)*unit)+'px,0) scale('+(1.061-.061*arrival-.142*shrink)+')');
      });
    } else {
      stageArt.style.removeProperty('transform');
      stage.style.removeProperty('--exit');
    }
    const contactIn = m.contact-h;
    reveal(contact,contactIn,contactIn+Math.min(275*unit,h*.35),45*unit);
    return spans;
  }

  function render() {
    nextFrame = 0;
    if (needGeometry) measure();
    const y = Math.max(0,scrollY);
    if (y === lastY) return;
    const shown = y >= metrics.story;
    if (shown !== topShown) {
      backTop.classList.toggle('shown',shown);
      topShown = shown;
    }
    if (reduced.matches) {
      if (fx.size) {
        fx.forEach(node => {node.style.removeProperty('transform');node.style.removeProperty('opacity');});
        fx.clear();
        stage.style.removeProperty('--exit');
        opening.style.removeProperty('pointer-events');
        down.style.removeProperty('pointer-events');
      }
    } else {
      // Seed every state after measurement, then visit only crossed intervals.
      const low = Math.min(lastY,y), high = Math.max(lastY,y);
      for (const span of timeline) {
        if (lastY == null || (low < span.to && high > span.from)) span.update(y);
      }
    }
    lastY = y;
  }
  // A pinned link may still be behind the catalog when reached by Tab.
  stage.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible') && metrics?.pinned &&
        finale.getBoundingClientRect().top > event.target.getBoundingClientRect().top) {
      finale.scrollIntoView({block:'start'});
    }
  });
  function requestPaint() { if (!nextFrame) nextFrame = requestAnimationFrame(render); }
  function measureSoon() { needGeometry = true; requestPaint(); }
  let language = 'ua';
  try { language = localStorage.getItem('selectedLang') || language; } catch {}
  setLanguage(language);
  addEventListener('scroll',requestPaint,{passive:true});
  addEventListener('resize',measureSoon,{passive:true});
  addEventListener('pageshow',measureSoon);
  reduced.addEventListener('change',measureSoon);
  compact.addEventListener('change',measureSoon);
  const resize = new ResizeObserver(measureSoon);
  [hero,prologue,story,listening,catalog,finale,footer].forEach(node => resize.observe(node));
  document.fonts.ready.then(measureSoon);
})();
