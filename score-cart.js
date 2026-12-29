// One saved set of edition IDs, shared by the shelf and the site headers.
(() => {
  'use strict';
  const tools = document.querySelector('.mast .tools') || document.querySelector('#header-bar');
  if (!tools || !window.MEDIA_CONTENT) return;
  const catalogue = new Map(window.MEDIA_CONTENT.scores.map(s => [s.id,s]));
  const key = 'budnik-cart-v3';
  const shelf = !!document.getElementById('shelf');
  const t = (ua,en) => document.documentElement.lang === 'en' ? en : ua;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'score-bag';
  button.id = 'cart-button';
  button.setAttribute('aria-haspopup','dialog');
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5h16l1.5 14h-19zM8 8V5.6a4 4 0 0 1 8 0V8"/></svg><span id="cart-count"></span>';
  tools.insertBefore(button,tools.querySelector('.menu-button, #mobile-menu-btn'));

  const basket = document.createElement('dialog');
  basket.id = 'cart';
  basket.setAttribute('aria-labelledby','cart-title');
  basket.innerHTML = `
    <button type="button" class="cart-close" autofocus></button>
    <h2 id="cart-title"></h2>
    <ul id="items"></ul>
    <p id="sum"><span></span><span></span></p>
    <p id="cart-info" role="status"></p>`;
  document.body.append(basket);
  const close = basket.querySelector('.cart-close');
  const list = basket.querySelector('ul');
  const sum = basket.querySelector('#sum');
  let cart = readCart();

  function readCart() {
    try {
      const ids = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(ids)) return [...new Set(ids)].filter(id => catalogue.has(id));
    } catch {}
    return [];
  }
  function saveCart() {
    try { localStorage.setItem(key,JSON.stringify(cart)); } catch {}
    update();
  }
  function update() {
    button.hidden = !shelf && !cart.length;
    button.querySelector('span').textContent = cart.length || '';
    button.setAttribute('aria-label',t('Кошик','Cart')+' ('+cart.length+')');
    if (basket.open) listItems();
    document.dispatchEvent(new Event('scorecartchange'));
  }
  function listItems() {
    close.setAttribute('aria-label',t('Закрити кошик','Close cart'));
    basket.querySelector('h2').textContent = t('Кошик','Cart');
    list.replaceChildren();
    let total = 0;
    for (const id of cart) {
      const s = catalogue.get(id);
      total += s.price;
      const row = document.createElement('li');
      const thumb = new Image();
      thumb.alt = '';
      thumb.src = s.cover;
      const name = document.createElement('span');
      name.textContent = id === 'birds' ? 'Birds of a Feather' : s.title;
      const cost = document.createElement('span');
      cost.textContent = '$'+s.price;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cart-close';
      remove.setAttribute('aria-label',t('Видалити ','Remove ')+name.textContent);
      remove.onclick = () => {
        cart = cart.filter(item => item !== id);
        saveCart();
        close.focus({preventScroll:true});
      };
      row.append(thumb,name,cost,remove);
      list.append(row);
    }
    sum.hidden = !cart.length;
    sum.firstElementChild.textContent = t('Разом','Total');
    sum.lastElementChild.textContent = '$'+total.toFixed(2);
    basket.querySelector('#cart-info').textContent = cart.length
      ? t('Онлайн-оплата ще не підключена. Вибрані ноти збережено у вашому кошику.','Online payment is not connected yet. Your selection is saved in this cart.')
      : t('Кошик поки порожній.','Your cart is empty.');
  }
  function show() {
    listItems();
    basket.showModal();
  }
  button.onclick = show;
  close.onclick = () => basket.close();
  basket.addEventListener('keydown',event => event.stopPropagation());
  window.BayaNovaCart = {
    has: id => cart.includes(id),
    choose(id) {
      if (!catalogue.has(id)) return;
      if (cart.includes(id)) return show();
      cart.push(id);
      saveCart();
    }
  };
  function restore() {
    cart = readCart();
    update();
  }
  window.addEventListener('storage',event => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener('pageshow',restore);
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  update();
})();
