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
  const catalog = $('.catalog'), editions = $$('.edition'), catalogHead = $('.catalog-head'), allScores = $('.all-scores');
  const lujon = $('#lujon-cover'), school = $('.school'), teaching = $('.school-copy');
  const page = $('.page-target'), folio = $('.folio'), leaf = $('.leaf'), binding = $('.binding'), ink = $('.ink');
  const finale = $('.finale'), stage = $('.stage'), stageArt = $('.stage picture'), film = $('.stage-copy'), contact = $('.collaboration'), footer = $('footer');
  const fx = new Set();
  let metrics, timeline, lastY, topShown, nextFrame = 0, needGeometry = true;

  // Stop only the decorative loops when far away. Audio playback is independent.
  if ('IntersectionObserver' in window) {
    const loops = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        target.style.animationPlayState = isIntersecting ? '' : 'paused';
      }
    }, {rootMargin:'160px 0px'});
    for (const el of [bellows.firstElementChild,hands.firstElementChild,vinyl.firstElementChild]) loops.observe(el);
  }

  function paint(node, transform, opacity) {
    fx.add(node);
    node.style.transform = transform;
    node.style.opacity = opacity == null ? '' : String(opacity);
  }
  function rise(node, amount, distance) {
    paint(node, 'translate3d(0,' + (1-amount) * distance + 'px,0)', amount);
  }
  // offsetTop ignores the current animated transforms, including the cover turn.
  function box(node) {
    let x = 0, y = 0;
    for (let p = node; p; p = p.offsetParent) { x += p.offsetLeft; y += p.offsetTop; }
    return {x, y, w:node.offsetWidth, h:node.offsetHeight};
  }
  function measure() {
    const slim = compact.matches;
    const h = document.documentElement.clientHeight;
    const unit = prologue.offsetWidth / (slim ? 402 : 1440);
    const cover = box(lujon);
    const target = box(page);
    // With a left hinge and centered perspective the cover turns edge-on just before 90°.
    const perspective = parseFloat(getComputedStyle(folio).perspective) || Infinity;
    const edgeAngle = Math.atan2(perspective, target.w / 2) * 180 / Math.PI;
    const notes = box(catalog), lesson = box(school), video = box(finale);
    const start = notes.y + notes.h - Math.min(h, notes.h);
    const end = Math.max(start + h * .65, lesson.y + lesson.h * .53 - h * .45);
    const finish = video.y + video.h - h;
    metrics = {
      slim,h,unit,cover,target,edgeAngle,start,end,finish,notes,lesson,video,
      hero:box(hero),prologue:box(prologue),story:box(story),music:box(listening),
      stageHeight:stage.offsetHeight, surface:folio.offsetHeight
    };
    lastY = null;
    timeline = reduced.matches ? [] : buildTimeline(metrics);
    needGeometry = false;
    if (!slim && menu.open) menu.close();
  }

  function turnScore(y, m) {
    const {slim, cover, target, surface, start, end, unit, h} = m;
    const t = slim
      ? bounded((y + h - target.y + 75 * unit) / (310 * unit))
      : bounded((y - start) / (end - start));
    const lift = ease(t);
    const turn = ease(t, .2, .88);
    const wipe = Math.max(end, m.video.y - h);
    const extra = slim ? 0 : ease(y, end, Math.max(wipe, end+160*unit));
    const scale = 1 + .112 * extra;
    const w = (slim ? .59 : cover.w / target.w) * (1-lift) + scale*lift;
    const height = (slim ? .64 : cover.h / surface) * (1-lift) + scale*lift;
    const dx = slim ? 0 : (cover.x + cover.w/2 - target.x - target.w/2)*(1-lift) - 15*unit*extra;
    const dy = slim ? (1-lift)*16*unit : (cover.y + cover.h*.17 - target.y - surface*.17)*(1-t) - 5*unit*extra;
    const rot = (slim ? -6.5 : -8) * lift;
    const inHand = t > .002 && t < 1;
    // The moving book starts at the precise bounds of the second thumbnail.
    lujon.style.opacity = slim || t <= .002 ? '' : '0';
    folio.style.pointerEvents = t > .66 ? 'auto' : 'none';
    const index = t > .66 ? 0 : -1;
    if (folio.tabIndex !== index) folio.tabIndex = index;
    paint(folio, 'translate3d('+dx+'px,'+dy+'px,0) rotate('+rot+'deg) scale('+w+','+height+')', slim || t > .002 ? 1 : 0);
    leaf.style.visibility = (inHand || slim) && turn < 1 ? 'visible' : 'hidden';
    // Paint only one face so fading the sheet cannot flatten a mirrored cover into its back.
    const angle = 179.9 * turn;
    leaf.classList.toggle('is-back', angle >= m.edgeAngle);
    paint(leaf, 'rotateY('+(-angle)+'deg)', 1-ease(turn,.68,1));
    binding.style.opacity = String(Math.sin(Math.PI * turn));
    ink.style.strokeDashoffset = String(1 - (slim ? ease(t,.76,1) : ease(y, end, end+Math.min(128*unit,h*.2))));
    const hideButton = slim ? 0 : ease(t, .02, .32);
    paint(allScores, 'translateY(' + (-28*unit*hideButton) + 'px)', 1-hideButton);
    allScores.style.pointerEvents = hideButton === 1 ? 'none' : '';
  }

  // These intervals are built only when the layout changes. Each callback
  // also works for a jump straight across its interval in either direction.
  function buildTimeline(m) {
    const {unit,slim,h,notes,start,end,video,finish} = m;
    const spans = [];
    function during(a,b,update) {
      spans.push({from:Math.min(a,b),to:Math.max(a,b),update});
    }
    function reveal(node,from,to,distance) {
      during(from,to,y => rise(node,ease(y,from,to),distance));
    }

    const heroHeight = m.hero.h;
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

    const emblem = m.prologue.y + (slim ? 101 : 288)*unit;
    during(emblem-1.33*h,emblem+.28*h,y => {
      const progress = (emblem-y)/h;
      const open = ease(progress,1.33,.41), close = ease(progress,.38,-.28);
      paint(bellows,'scale('+(slim ? .88+.12*open+.12*close : .78+.24*open+.29*close)+')',ease(progress,1.32,.75)*(1-close));
    });
    const prologueIn = m.prologue.y-h;
    reveal(intro,prologueIn+(slim?182:403)*unit,prologueIn+(slim?350:675)*unit,(slim?28:65)*unit);
    const detail = m.story.y + (slim?215:376)*unit;
    during(detail-1.48*h,detail+.4*h,y => {
      const progress = (detail-y)/h;
      const approach = ease(progress,1.34,.42), leave = ease(progress,.41,-.4);
      paint(hands,'translate3d(0,'+(leave*(slim?54:155)-(slim?0:27)*approach)*unit+'px,0) scale('+(1+.13*(1-approach)+.07*leave)+')',ease(progress,1.48,.73)*(1-leave));
    });
    const storyIn = m.story.y-h;
    reveal(thought,storyIn+(slim?310:105)*unit,storyIn+(slim?556:450)*unit,(slim?25:61)*unit);

    const musicIn = m.music.y-h;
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

    // The mobile covers enter independently, before the page starts turning.
    const notesIn = notes.y-h;
    if (slim) {
      paint(school,'translate3d(0,0px,0)');
      paint(catalogHead,'',1);
      paint(teaching,'',1);
      editions.forEach((book,i) => {
        book.style.pointerEvents = '';
        const at = notesIn+(Math.floor(i/2)*308+155+(i%2)*20)*unit;
        reveal(book,at,at+188*unit,32*unit);
      });
      const bookIn = m.target.y-h-75*unit;
      during(bookIn,bookIn+310*unit,y => turnScore(y,m));
    } else {
      const fadeEnd = start+.52*(end-start);
      const titleEnd = notesIn+Math.min(notes.h,h)*.47;
      during(notesIn,Math.max(titleEnd,fadeEnd),y => {
        const dim = ease(y,start,fadeEnd), show = ease(y,notesIn,titleEnd);
        paint(catalogHead,'translate3d(0,'+((1-show)*44-20*dim)*unit+'px,0)',show*(1-dim));
      });
      editions.forEach((book,i) => {
        const from = notesIn+(232+i*36)*unit, to = notesIn+(612+i*34)*unit;
        const hideEnd = i===1 ? start+.22*(end-start) : fadeEnd;
        during(Math.min(from,start),Math.max(to,hideEnd),y => {
          const appear = ease(y,from,to), hide = ease(y,start,hideEnd);
          book.style.pointerEvents = hide >= .98 ? 'none' : '';
          paint(book,'translate3d(0,'+((1-appear)*66-hide*56)*unit+'px,0)',appear*(1-hide));
        });
      });
      reveal(teaching,start+.25*(end-start),start+.93*(end-start),62*unit);
      during(start,Math.max(video.y-h,end+160*unit),y => turnScore(y,m));
      // The open page stays in place after the cover stops turning.
      const wipe = Math.max(end,video.y-h);
      during(end,Math.max(end,video.y),y => {
        const hold = bounded((y-end)/Math.max(1,wipe-end))*(wipe-end)
          + .81*Math.max(0,Math.min(y,video.y)-wipe);
        paint(school,'translate3d(0,'+hold+'px,0)');
      });
    }

    const videoIn = video.y-h;
    const exitFrom = Math.min(video.y,finish-180*unit);
    const captionEnd = videoIn+(slim?510:665)*unit;
    during(Math.min(videoIn,exitFrom),Math.max(video.y,finish,captionEnd),y => {
      const distance = Math.max(0,Math.min(h,video.y-y));
      const arrival = 1-distance/h;
      const revealShift = slim ? 0 : 120*unit*(1-arrival)-distance;
      const shrink = slim ? 0 : ease(y,exitFrom,finish);
      const introVideo = ease(y,videoIn+(slim?290:144)*unit,captionEnd);
      stage.style.setProperty('--exit',String(shrink));
      paint(stageArt,'translate3d(0,'+(revealShift-7*shrink*unit)+'px,0) scale('+(1.061-.061*arrival-.142*shrink)+')');
      paint(film,'translate3d('+(-26*shrink*unit)+'px,'+(revealShift+((1-introVideo)*45-140*shrink)*unit)+'px,0) scale('+(1-.088*shrink)+')',introVideo);
    });
    const contactIn = videoIn+m.stageHeight;
    reveal(contact,contactIn,contactIn+Math.min(275*unit,h*.35),45*unit);
    return spans;
  }

  function render() {
    nextFrame = 0;
    if (needGeometry) measure();
    const y = Math.max(0,scrollY);
    if (y === lastY) return;
    const shown = y >= metrics.story.y;
    if (shown !== topShown) {
      backTop.classList.toggle('shown',shown);
      topShown = shown;
    }
    if (reduced.matches) {
      if (fx.size) {
        fx.forEach(node => {node.style.removeProperty('transform');node.style.removeProperty('opacity');});
        fx.clear();
        [leaf,folio,ink,binding,lujon,stage,allScores,opening,down,...editions].forEach(node => node.removeAttribute('style'));
        folio.removeAttribute('tabindex');
        leaf.classList.remove('is-back');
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
  [hero,prologue,story,listening,catalog,school,finale,footer].forEach(node => resize.observe(node));
  document.fonts.ready.then(measureSoon);
})();
