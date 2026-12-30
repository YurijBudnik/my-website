(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const compact = matchMedia('(max-width:760px), (max-aspect-ratio:11/10)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const bounded = n => Math.max(0, Math.min(1, n));
  // The language setting is shared with the existing media and biography pages.
  const bilingual = $$('[data-en]').map(node => [node, node.textContent, node.dataset.en]);
  const altText = $$('[data-alt]').map(node => [node, node.alt, node.dataset.alt]);
  const labels = $$('[data-label]').map(node => [node, node.ariaLabel || node.getAttribute('aria-label'), node.dataset.label]);
  let english = false;
  function setLanguage(lang) {
    english = lang === 'en';
    const choice = english ? 'en' : 'ua';
    document.documentElement.lang = english ? 'en' : 'uk';
    document.title = (english ? 'Music' : 'Музика') + ' · BayaNova';
    bilingual.forEach(([node, ua, en]) => { node.textContent = english ? en : ua; });
    altText.forEach(([node, ua, en]) => { node.alt = english ? en : ua; });
    labels.forEach(([node, ua, en]) => node.setAttribute('aria-label', english ? en : ua));
    $$('[data-lang]').forEach(btn => btn.setAttribute('aria-pressed', String(choice === btn.dataset.lang)));
    try { localStorage.setItem('selectedLang', choice); } catch { /* Storage is optional. */ }
    updateTracks();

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
const extraWaves={"assets/audio/track-05.mp3": [[60, 81, 82, 73, 69, 70, 71, 71, 73, 70, 48, 57, 67, 75, 100, 73, 79, 68, 78, 86, 94, 86, 60, 85, 74, 68, 75, 75, 88, 79, 65, 84, 73, 83, 81], [81, 88, 83, 84, 76, 63, 94, 94, 86, 100, 93, 95, 78, 93, 85, 89, 97]], "assets/audio/track-10.mp3": [[100, 88, 82, 89, 96, 92, 94, 97, 97, 90, 88, 91, 87, 88, 97, 98, 92, 93, 97, 94, 94, 98, 97, 93, 87, 90, 92, 88, 91, 78, 86, 72, 9, 3, 2], [95, 89, 96, 99, 95, 91, 90, 100, 96, 96, 99, 95, 91, 92, 86, 54, 3]], "assets/audio/track-07.mp3": [[87, 86, 81, 83, 83, 81, 86, 83, 84, 92, 89, 91, 79, 87, 93, 93, 89, 91, 85, 84, 83, 88, 92, 74, 92, 100, 98, 88, 92, 98, 98, 99, 93, 93, 96], [87, 84, 82, 86, 89, 92, 85, 94, 89, 85, 91, 82, 100, 92, 99, 97, 96]], "assets/audio/track-08.mp3": [[23, 59, 53, 53, 77, 70, 52, 71, 56, 78, 99, 100, 67, 64, 76, 78, 94, 87, 94, 85, 66, 50, 89, 64, 82, 49, 68, 65, 49, 74, 63, 78, 79, 60, 69], [46, 54, 73, 63, 72, 100, 64, 82, 93, 83, 70, 78, 60, 58, 70, 78, 65]], "assets/audio/track-09.mp3": [[63, 44, 49, 58, 46, 67, 55, 67, 84, 76, 100, 53, 40, 52, 58, 49, 61, 49, 86, 73, 64, 64, 60, 56, 60, 71, 56, 57, 87, 73, 55, 64, 59, 60, 53], [64, 64, 68, 79, 100, 85, 58, 66, 70, 92, 79, 69, 69, 85, 83, 73, 70]], "assets/audio/track-01.mp3": [[9, 44, 70, 60, 45, 41, 52, 47, 67, 74, 91, 79, 58, 92, 80, 69, 100, 58, 65, 60, 62, 73, 61, 57, 16, 59, 50, 74, 59, 61, 76, 85, 74, 50, 2], [40, 78, 54, 61, 93, 98, 100, 92, 89, 72, 86, 58, 64, 79, 77, 100, 46]]};
  const catalog=window.MEDIA_CONTENT;
  const order=['track-06','chopin-prelude-4','the-world-we-know','track-02'].map(name=>'assets/audio/'+name+'.mp3');
  const credits=['Billie Eilish','Frédéric Chopin','Frank Sinatra','Henry Mancini'];
  const movie=$('#movie');
  movie.querySelector('button').onclick=()=>movie.close();
  movie.onclose=()=>$('.screen').replaceChildren();
  movie.onclick=e=>{if(e.target===movie) movie.close()};
  function showVideo(id,title){
    audio.pause();
    const frame=document.createElement('iframe');
    frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
    frame.title=title;
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    $('#video-title').textContent=title;
    $('#movie a').href='https://www.youtube.com/watch?v='+id;
    $('.screen').replaceChildren(frame);
    movie.showModal();
  }
  function videoId(value){
    if(!value) return '';
    try {
      const u=new URL(value);
      if(!/^(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(u.hostname)) return '';
      return u.searchParams.get('v')||u.pathname.split('/').pop();
    } catch {return value}
  }
  const icons={
    video:'<path fill="currentColor" fill-rule="evenodd" d="M4 4h16q4 0 4 4v8q0 4-4 4H4q-4 0-4-4V8q0-4 4-4M10 8v8l6-4Z"/>',
    score:'<use href="assets/score-icon.svg#sheet" width="24" height="24"/>',
    cloud:'<path fill="currentColor" d="M10 18V7a6 6 0 0 1 11 4 3.5 3.5 0 0 1 0 7Z"/><path stroke="currentColor" stroke-width="1.6" d="M2 13v4M5 10v8M8 8v10"/>'
  };
  const rank=t=>order.includes(t.src)?order.indexOf(t.src):order.length;
  for(const track of [...catalog.tracks].sort((a,b)=>rank(a)-rank(b))){
    const row=$('#row').content.firstElementChild.cloneNode(true);
    const title=track.title.replace(/^Chopin, /,'');
    const score=catalog.scores.find(s=>s.audio===track.src);
    row.dataset.audio=track.src;
    row.querySelector('.song').textContent=title;
    const by=row.querySelector('.by');
    by.textContent=track.artist||credits[rank(track)]||'';
    by.hidden=!by.textContent;
    row.querySelector('.length').textContent=Math.floor(track.duration/60)+':'+String(track.duration%60).padStart(2,'0');
    const links=document.createElement('div');
    links.className='resources';
    function resource(key,ua,en,href){
      const el=document.createElement(href?'a':'button');
      if(href) el.href=href;
      el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[key]+'</svg><span></span>';
      const label=el.lastChild;
      label.textContent=ua;
      bilingual.push([label,ua,en]);
      links.append(el);
      return el;
    }
    const id=videoId(track.youtubeUrl);
    if(/^[\w-]{11}$/.test(id)) resource('video','Відео','Video').onclick=()=>showVideo(id,title);
    if(score) resource('score','Ноти','Sheet music','score-'+score.id+'.html');
    if(/^https:\/\/([\w-]+\.)?soundcloud\.com\/.+/.test(track.soundcloudUrl)){
      const a=resource('cloud','SoundCloud ↗','SoundCloud ↗',track.soundcloudUrl);
      a.target='_blank';a.rel='noopener';
    }
    if(links.children.length) row.append(links);
    $('.playlist').append(row);
  }
  const tracks = $$('.track').map((row, index) => {
    const wave = row.querySelector('.wave');
    (extraWaves[row.dataset.audio] || envelopes[order.indexOf(row.dataset.audio)] || [[3],[3]]).forEach((values, format) => {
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
    status.textContent = english ? 'Playback failed. Try again.' : 'Не вдалося відтворити запис. Спробуй ще раз.';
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
  addEventListener('pagehide',()=>{audio.pause();movie.close();menu.close()});
})();
