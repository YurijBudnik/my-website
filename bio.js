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
  let language='ua';
  try { language=localStorage.getItem('selectedLang') || language } catch {}
  setLanguage(language);
  const back=$('.back-top'), education=$('#education');
  const photos=$$('.bio img').map(img=>[img,img.getAttribute('loading')==='lazy'?img:null]);
  let pending=false;
  function paint(){
    pending=false;
    back.classList.toggle('shown',education.getBoundingClientRect().top < innerHeight*.85);
    const frames=photos.map(([img])=>img.getBoundingClientRect());
    photos.forEach(([img,lazy],i)=>{
      const box=frames[i];
      if (reduced.matches){img.style.transform='';img.style.opacity='';return}
      if(box.bottom<0 || box.top>innerHeight)return;
      const progress=bounded((innerHeight-box.top)/(innerHeight+box.height));
      img.style.transform='scale('+(lazy ? 0.956+.044*ease(progress,0,.65):1+.085*Math.max(0,progress-.5))+')';
      if(lazy)img.style.opacity=0.25+.75*ease(progress,0,.28);
    });
  }
  function queue(){if(!pending){pending=true;requestAnimationFrame(paint)}}
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  addEventListener('pageshow',queue);
  reduced.addEventListener('change',queue);
  new ResizeObserver(queue).observe($('main'));
  paint();
})();
