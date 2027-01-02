(()=>{
const $=s=>document.querySelector(s), menu=$('#mobile-nav'), trigger=$('.menu-button');
trigger.onclick=()=>{menu.showModal(); trigger.setAttribute('aria-expanded','true')};
menu.onclick=e=>{if(e.target.closest('button,a')) menu.close()};
menu.onclose=()=>trigger.setAttribute('aria-expanded','false');
const hall=$('.hall'), buy=$('.buy'), touch=matchMedia('(hover:none), (max-width:760px)');
// Decode the hidden layer before the first pointer interaction.
const lightsImage=hall.querySelector('.lights');
if (lightsImage.decode) lightsImage.decode().catch(()=>{});
const backTop=$('.back-top');
let topShown,lit;
function scrollState(){
  const y=scrollY, show=y>110, lights=touch.matches && y>0;
  if (lit!==lights) {
    lit=lights;
    hall.classList.toggle('lit',lit);
  }
  if(y===0) hall.classList.remove('pressed');
  if (topShown!==show) {
    topShown=show;
    backTop.classList.toggle('shown',topShown);
  }
}
for(const event of ['scroll','resize','pageshow']) addEventListener(event,scrollState,{passive:true});
buy.onclick=e=>{
  e.preventDefault();
  hall.classList.add('pressed');
  clearTimeout(buy.timer);
  buy.timer=setTimeout(()=>{
    $('#dates').focus({preventScroll:true});
    $('#dates').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  },500);
};
scrollState();
const events=[...BAYANOVA_STORIES.filter(x=>x.concert),...BAYANOVA_CONCERTS];
const strings=[...document.querySelectorAll('[data-en]')].map(el=>[el,el.textContent]);
const labels=[...document.querySelectorAll('[data-label]')].map(el=>[el,el.getAttribute('aria-label')]);
function language(code){
  const en=code==='en',lang=en?'en':'uk';
  document.documentElement.lang=lang;
  for(const [el,uk] of strings) el.textContent=en?el.dataset.en:uk;
  for(const [el,uk] of labels) el.setAttribute('aria-label',en?el.dataset.label:uk);
  document.title=$('h1').textContent+' · BayaNova';
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===code));
  try{localStorage.setItem('selectedLang',code)}catch{}
  const past=$('#past'), future=$('#future');
  past.replaceChildren();future.replaceChildren();
  for(const item of events.slice().sort((a,b)=>a.concert.day.localeCompare(b.concert.day))){
    const {day,zone,url}=item.concert, data=item[lang];
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(new Date());
    const upcoming=day>=today;
    const [year,,num]=day.split('-');
    const month=new Intl.DateTimeFormat(en?'en-GB':'uk-UA',{day:'numeric',month:'long',timeZone:'UTC'}).formatToParts(new Date(day)).find(x=>x.type==='month').value;
    const row=document.createElement('article');
    row.innerHTML='<time><b></b> <span></span></time><div><h3></h3><p></p></div><div class="actions"></div>';
    row.querySelector('time').dateTime=day;
    row.querySelector('b').textContent=num;
    row.querySelector('span').textContent=month+' '+year;
    row.querySelector('h3').textContent=data.title;
    row.querySelector('p').textContent=[data.place,data.venue,item.concert.time].filter(Boolean).join(' · ');
    if(item.id && item.type){
      const link=document.createElement('a');
      link.href='news.html?story='+encodeURIComponent(item.id)+'#article';
      link.textContent=en?'About the event ↗':'Про подію ↗';
      row.lastChild.append(link);
    }
    if(upcoming){
      const btn=document.createElement(url?'a':'button');
      btn.className='buy';btn.textContent=en?'Tickets →':'Квитки →';
      if(url) btn.href=url;
      else btn.onclick=()=>{
        const subject=(en?'Tickets — ':'Квитки — ')+data.title+', '+num+' '+month+' '+year;
        $('#subject').textContent=subject;
        $('#tickets a').href='mailto:budnikyurij@gmail.com?subject='+encodeURIComponent(subject);
        $('#tickets').showModal();
      };
      row.lastChild.append(btn);
      future.append(row);
    } else past.prepend(row);
  }
  if(!future.children.length) future.textContent=en?'New dates coming soon.':'Нові дати оголосимо згодом.';
}
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>language(b.dataset.lang));
let saved;try{saved=localStorage.getItem('selectedLang')}catch{}
language(saved==='en'?'en':'ua');
})();
