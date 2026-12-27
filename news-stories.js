// Shared archive. See NEWS-CONTENT.md for the record format.
(() => {
const records = [
  {
    id: "piaf",
    type:"author", status:"published", platform:"Facebook", posterWidth:910, posterHeight:1280,
    concert: {day:"2018-04-22", zone:"Europe/Kyiv"},
    cover: "assets/news/hymne-cover.webp",
    poster: "assets/news/hymne-poster.webp",
    published: "2018-04-21",
    source: "https://www.facebook.com/share/p/1ALKuT43h2/?mibextid=wwXIfr",
    uk: {
      alt: "Портрет Едіт Піаф у сепії",
      title: "Гімн Кохання",
      subtitle: "Музичний портрет Едіт Піаф",
      date: "22 квітня · 15:30",
      place: "Одеса",
      venue: "Золота зала Літературного музею",
      posterAlt: "Оригінальна афіша концерту «Гімн кохання» Одеської обласної філармонії",
      articleTitle: "Гімн кохання.",
      paragraphs: [
        "Є голоси, які неможливо сплутати з іншими. І є пісні, в яких навіть пауза має власну інтонацію.",
        "Особливе задоволення для мене — працювати з музикою Едіт Піаф. Її пісні вимагають від акомпаніатора виняткової чутливості до найтонших агогічних відхилень, до дихання солістки, до ледь помітних змін у тембрі голосу. Часом достатньо одного руху міхом, щоб змінити емоційний відтінок цілої фрази.",
        "У концертній програмі «Гімн кохання», присвяченій пам’яті Едіт Піаф, разом із прекрасною Оленою Ріхтер та моїми колегами по сцені ми звертаємося до музики, в якій за кількома хвилинами звучання нерідко стоїть ціле людське життя."
      ],
      castTitle: "На сцені",
      cast: [
        "Олена Ріхтер — сопрано",
        "Юрій Буднік — баян",
        "Віола Демидова — фортепіано, заслужена артистка України",
        "Олександр Омельченко — ударні",
        "Сергій Сеславинський — ведучий"
      ],
      credit: "Одеська обласна філармонія. Абонемент №16 «Музика для душі»."
    },
    en: {
      alt: "A sepia portrait of Édith Piaf",
      title: "Hymn to Love",
      subtitle: "A musical portrait of Édith Piaf",
      date: "22 April · 15:30",
      place: "Odesa",
      venue: "Golden Hall of the Literary Museum",
      posterAlt: "Original Odesa Regional Philharmonic poster for Hymn to Love",
      articleTitle: "Hymn to Love.",
      paragraphs: [
        "Some voices are unmistakable. And in some songs, even a pause has an inflection of its own.",
        "Working with Édith Piaf’s music is a particular pleasure for me. Her songs demand that an accompanist be exceptionally sensitive to the subtlest fluctuations in tempo, to the soloist’s breathing, to barely perceptible changes in the colour of her voice. Sometimes a single movement of the bellows is enough to change the emotional shading of an entire phrase.",
        "In “Hymn to Love”, a concert programme dedicated to the memory of Édith Piaf, I join the wonderful Olena Rikhter and my fellow musicians in exploring music in which a few minutes of sound often hold an entire lifetime."
      ],
      castTitle: "On stage",
      cast: [
        "Olena Rikhter — soprano",
        "Yurij Budnik — bayan",
        "Viola Demydova — piano, Honoured Artist of Ukraine",
        "Oleksandr Omelchenko — percussion",
        "Serhii Seslavynskyi — host"
      ],
      credit: "Odesa Regional Philharmonic. Subscription Series No. 16, “Music for the Soul”."
    }
  },
  {
    id: "sorochyntsi",
    type:"author", status:"published", image:"assets/news/sorochyntsi-2017.webp", squareCrop:true,
    concert: {day:"2017-08-22", zone:"Europe/Kyiv"},
    cover: "assets/news/sorochyntsi-2017.webp",
    uk: {
      alt: "Юрій Буднік на сцені Сорочинського ярмарку перед глядачами",
      title: "Сорочинський ярмарок",
      subtitle: "Бесарабія на Головній сцені",
      date: "22 серпня 2017 · 11:00",
      place: "Великі Сорочинці, Полтавщина",
      paragraphs: [
        "Є особливий момент перед концертом, який залишається за межами глядацьких відеозаписів. Сцена ще належить звукорежисерам, інструменти звучать уривками, а перед тобою вже збираються сотні людей.",
        "Саме такі миті люблю зберігати на фотографіях.",
        "Цього разу разом із гуртом «Бесарабія» ми відкриваємо концертну програму Національного Сорочинського ярмарку.",
        "У музиці Бессарабії є дивовижна властивість — її ритмічна пульсація здатна об'єднати абсолютно незнайомих людей задовго до того, як вони встигають розібрати слова пісні. А на такій великій сцені особливого задоволення додає можливість відчути, як одна музична фраза знаходить відгук у цілому людському морі.",
        "Упродовж шести днів ярмарку на його сценах — народні колективи та відомі українські артисти, серед яких Тіна Кароль, Ірина Білик, Олег Винник та DZIDZIO.",
        "А поки що — саундчек."
      ],
      closing: "І, судячи з того, що відбувається за моєю спиною, публіка вже готова.",
      event: [
        "Національний Сорочинський ярмарок",
        "22–27 серпня 2017 року",
        "Великі Сорочинці, Полтавська область",
        "Офіційне відкриття — 22 серпня, 11:00."
      ]
    },
    en: {
      alt: "Yurij Budnik on stage with the crowd at the Sorochyntsi Fair",
      title: "Sorochyntsi Fair",
      subtitle: "Besarabia on the Main Stage",
      date: "22 August 2017 · 11:00",
      place: "Velyki Sorochyntsi, Poltava region",
      paragraphs: [
        "There’s a special moment before a concert that never makes it into the audience’s videos. The stage still belongs to the sound engineers, you hear snatches of music from the instruments, and hundreds of people are already gathering in front of you.",
        "These are the moments I love to capture in photographs.",
        "This time, the band Besarabia and I are opening the concert programme of the National Sorochyntsi Fair.",
        "There’s something remarkable about the music of Bessarabia. Its rhythmic pulse can bring complete strangers together long before they can make out the words of a song. And on a stage this big, there’s a special joy in feeling a single musical phrase resonate through a whole sea of people.",
        "Over the six days of the fair, folk ensembles and well-known Ukrainian artists, including Tina Karol, Iryna Bilyk, Oleh Vynnyk and DZIDZIO, will take to its stages.",
        "For now, though, it’s time for soundcheck."
      ],
      closing: "And judging by what’s happening behind me, the crowd is ready to go.",
      event: [
        "National Sorochyntsi Fair",
        "22–27 August 2017",
        "Velyki Sorochyntsi, Poltava region",
        "Official opening — 22 August, 11:00."
      ]
    }
  },
  {
    id: "folk",
    photoOnly:true,
    cover: "assets/news/folk-bayan.webp",
    uk: { alt: "Юрій Буднік у святковому народному вбранні з баяном" },
    en: { alt: "Yurij Budnik in festive folk costume with his bayan" }
  }
];

const calendar = [
  {id:"rizdvo-v-odesi-2026",concert:{day:"2026-12-25",time:"19:00",zone:"Europe/Kyiv"},
   uk:{title:"Різдво в Одесі",subtitle:"Святковий вечір із гуртом «Бесарабія»",place:"Одеса",venue:"Ресторан «Куманець»"},
   en:{title:"Christmas in Odesa",subtitle:"A festive evening with Besarabia",place:"Odesa",venue:"Kumanets Restaurant"}},
  {id:"zodiak-2026",concert:{day:"2026-12-31",zone:"Europe/Kyiv"},
   uk:{title:"Новорічний виступ гурту «Бесарабія»",place:"Одеса",venue:"Ресторан «Зодіак»"},
   en:{title:"New Year’s Eve with Besarabia",place:"Odesa",venue:"Zodiak Restaurant"}},
  {id:"krakow-2027",concert:{day:"2027-03-25",zone:"Europe/Warsaw"},
   uk:{title:"Сольна програма BayaNova",place:"Краків, Польща",venue:"Філармонія"},
   en:{title:"BayaNova Solo Programme",place:"Kraków, Poland",venue:"Kraków Philharmonic"}}
];

// Additional publications go here. Never ship unapproved source materials.
const additions = [
  {
    "id": "rizdvo-v-odesi-2026",
    "type": "organizer",
    "status": "published",
    "replaces": "folk",
    "eventId": "rizdvo-v-odesi-2026",
    "cover": "assets/news/folk-bayan.webp",
    "poster": "assets/news/rizdvo-v-odesi-2026.webp",
    "published": "2026-12-15",
    "source": "https://www.instagram.com/p/Dg9nj68MqZC/",
    "platform": "Instagram",
    "handle": "@kumanets_odesa",
    "originalLang": "uk",
    "original": "На Різдво в @kumanets_odesa пануватиме справжня святкова атмосфера, сповнена традицій, затишку та тепла ✨\n\n🎄25 грудня — святкуємо Різдво Христове. Протягом усього дня ми також пригощаємо вас кутею та калачами, щоб свято було по-справжньому затишним і смачним 🌟\n\nА святковий настрій створюватиме гурт «Бесарабія» 🎤\n\n🕘 Початок: 19:00\n📞 Бронювання столиків обов’язкове і лише за номером телефону 048 770 67 67, в інстаграмі столики не бронюємо\n\nПроведіть ці світлі святкові дні в теплій атмосфері Куманця. Чекаємо в гості!",
    "uk": {
      "alt": "Юрій Буднік у святковому народному вбранні з баяном",
      "posterAlt": "Афіша різдвяного виступу гурту «Бесарабія» в ресторані «Куманець»",
      "author": "Ресторан «Куманець»"
    },
    "en": {
      "alt": "Yurij Budnik in festive folk costume with his bayan",
      "posterAlt": "Christmas concert poster for Besarabia at Kumanets Restaurant",
      "author": "Kumanets Restaurant"
    }
  }
];
function resolve(record) {
  const event=calendar.find(item=>item.id && item.id===record.eventId);
  if(!event) return record.eventId ? null : record;
  const {day,time}=event.concert;
  function localized(lang) {
    const date=new Intl.DateTimeFormat(lang==='uk'?'uk-UA':'en-GB',{
      day:'numeric',month:'long',year:'numeric',timeZone:'UTC'
    }).formatToParts(new Date(day)).filter(p=>['day','month','year'].includes(p.type)).map(p=>p.value).join(' ');
    return {...event[lang], date:[date,time].filter(Boolean).join(' · '), ...record[lang]};
  }
  return {...record,concert:event.concert,uk:localized('uk'),en:localized('en')};
}
function localFile(path) {
  return typeof path==='string' && /^assets\/[a-z0-9_./-]+$/i.test(path) && !path.includes('..');
}
function ready(item) {
  if(!item || !item.id || !localFile(item.cover) || item.status==='draft') return false;
  if([item.image,item.poster].some(path=>path && !localFile(path))) return false;
  if(item.media?.some(asset=>!localFile(asset.src) || (asset.poster && !localFile(asset.poster)))) return false;
  if(item.source && !/^https:\/\//i.test(item.source)) return false;
  if(item.published && !Number.isFinite(Date.parse(item.published))) return false;
  if(item.photoOnly) return true;
  if(item.status!=='published' || !item.uk?.title) return false;
  if(item.type==='organizer') return !!(item.original?.trim() && item.poster && item.uk.author && item.published && item.source);
  return ['press','author'].includes(item.type) && !!(item.uk.paragraphs?.length || item.media?.length || item.image || item.poster);
}
const active=[...records,...additions].map(resolve).filter(ready);
const replaced=new Set(active.map(item=>item.replaces).filter(Boolean));
const linked=new Set(active.map(item=>item.eventId).filter(Boolean));
const dateKey=item=>item.published || item.concert?.day || '';
window.BAYANOVA_STORIES=active.filter(item=>!replaced.has(item.id))
  .map(item=>({...item,en:item.en?.title || item.photoOnly ? item.en : item.uk}))
  .sort((a,b)=>dateKey(b).localeCompare(dateKey(a)));
window.BAYANOVA_CONCERTS=calendar.filter(item=>!linked.has(item.id));
})();
