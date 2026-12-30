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
    document.title = (english ? 'Yurij Budnik' : 'Юрій Буднік') + (english ? ' · Biography' : ' · Біографія');
    bilingual.forEach(([node, ua, en]) => { node.textContent = english ? en : ua; });
    altText.forEach(([node, ua, en]) => { node.alt = english ? en : ua; });
    labels.forEach(([node, ua, en]) => node.setAttribute('aria-label', english ? en : ua));
    $$('[data-lang]').forEach(btn => btn.setAttribute('aria-pressed', String(choice === btn.dataset.lang)));
    try { localStorage.setItem('selectedLang', choice); } catch { /* Storage is optional. */ }
    invalidate();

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
  const back = $('.back-top'), education = $('#education');
  const photos = $$('.bio img').map(img => ({
    img, lazy:img.getAttribute('loading') === 'lazy', scale:1
  }));
  let pending = false, dirty = true, topShown, backAt, viewport;

  // The zoom is centered, so it never moves the center of the photo.
  // Read layout in one batch and reuse the unscaled height on scroll.
  function measure(y) {
    viewport = innerHeight;
    backAt = y + education.getBoundingClientRect().top - viewport*.85;
    for (const photo of photos) {
      const box = photo.img.getBoundingClientRect();
      photo.center = y + box.top + box.height/2;
      photo.height = box.height/photo.scale;
      // Include the maximum possible zoom on either side of the viewport.
      const radius = photo.height*.55;
      photo.from = photo.center-radius-viewport;
      photo.to = photo.center+radius;
    }
    dirty = false;
  }

  function paint() {
    pending = false;
    const y = scrollY;
    if (dirty) measure(y);
    const shown = y > backAt;
    if (shown !== topShown) {
      back.classList.toggle('shown',shown);
      topShown = shown;
    }
    if (reduced.matches) return;
    for (const photo of photos) {
      if (y < photo.from || y > photo.to) continue;
      const height = photo.height*photo.scale;
      const top = photo.center-y-height/2;
      if (top+height < 0 || top > viewport) continue;
      const progress = bounded((viewport-top)/(viewport+height));
      const {img,lazy} = photo;
      const scale = lazy ? .956+.044*ease(progress,0,.65) : 1+.085*Math.max(0,progress-.5);
      if (scale !== photo.scale) {
        photo.scale = scale;
        img.style.transform = 'scale('+scale+')';
      }
      if (lazy && progress < .28) img.style.opacity = .25+.75*ease(progress,0,.28);
      else if (lazy && img.style.opacity !== '1') img.style.opacity = '1';
    }
  }
  function queue() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }
  function invalidate() {
    dirty = true;
    queue();
  }
  let language='ua';
  try { language=localStorage.getItem('selectedLang') || language } catch {}
  setLanguage(language);
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',invalidate);
  addEventListener('pageshow',invalidate);
  reduced.addEventListener('change',() => {
    if (reduced.matches) {
      for (const photo of photos) {
        photo.img.style.transform = '';
        photo.img.style.opacity = '';
        photo.scale = 1;
      }
    }
    invalidate();
  });
  const resize = new ResizeObserver(invalidate);
  resize.observe($('.bio'));
  for (const {img} of photos) resize.observe(img);
  document.fonts.ready.then(invalidate);
})();
