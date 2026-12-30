(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  // The language setting is shared with the existing media and biography pages.
  const bilingual = $$('[data-en]').map(node => [node, node.textContent, node.dataset.en]);
  const labels = $$('[data-label]').map(node => [node, node.ariaLabel || node.getAttribute('aria-label'), node.dataset.label]);
  let english = false;
  function setLanguage(lang) {
    english = lang === 'en';
    const choice = english ? 'en' : 'ua';
    document.documentElement.lang = english ? 'en' : 'uk';
    document.title = (english ? 'Contact' : 'Контакти') + ' · BayaNova';
    bilingual.forEach(([node, ua, en]) => { node.textContent = english ? en : ua; });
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

  if(navigator.clipboard?.writeText) $$('.channel button').forEach(button=>{
    button.hidden=false;
    let timer;
    button.onclick=async()=>{
      const link=button.previousElementSibling;
      const status=button.querySelector('span');
      try {
        await navigator.clipboard.writeText(link.getAttribute('href').split(':')[1]);
        status.textContent=english?'Copied':'Скопійовано';
      } catch {
        getSelection()?.selectAllChildren(link);
        status.textContent=english?'Copy manually':'Скопіюйте вручну';
      }
      clearTimeout(timer);
      timer=setTimeout(()=>status.textContent='',2200);
    };
  });
  let saved='ua';
  try {saved=localStorage.getItem('selectedLang')} catch {}
  setLanguage(saved);
  const backTop = $('.back-top');
  let topShown;
  function topButton() {
    const shown = scrollY > 110;
    if (shown === topShown) return;
    topShown = shown;
    backTop.classList.toggle('shown',shown);
  }
  addEventListener('scroll',topButton,{passive:true});
  topButton();
  addEventListener('pagehide',()=>{menu.close()});
})();
