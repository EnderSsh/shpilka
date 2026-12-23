'use strict';
(async()=>{
const catalog=[
  {
    "id": "sadrokarton",
    "title": "Sadrokartónové práce",
    "rows": [
      [
        "Rovný sadrokartónový strop",
        null,
        "m²",
        "Konštrukcia, opláštenie a tmelenie Q2"
      ],
      [
        "Sadrokartónová priečka",
        null,
        "m²",
        "Jednoduché opláštenie"
      ],
      [
        "Predsadená stena",
        null,
        "m²",
        "Konštrukcia, opláštenie, Q2"
      ],
      [
        "Montáž izolácie",
        null,
        "m²",
        "Práca, bez izolačného materiálu"
      ]
    ],
    "example": "Rovný strop v izbe 5 × 4 m s montážou izolácie na celej ploche. Bez svetelných ník a maľovania.",
    "terms": [
      [
        0,
        20
      ],
      [
        3,
        20
      ]
    ]
  },
  {
    "id": "obklady-dlazby",
    "title": "Obklady a dlažby",
    "rows": [
      [
        "Pokládka bežných formátov",
        null,
        "m²",
        "Rovný pripravený podklad"
      ],
      [
        "Veľkoformátová dlažba",
        null,
        "m²",
        "Podľa rozmeru a spôsobu manipulácie"
      ],
      [
        "Hydroizolácia",
        null,
        "m²",
        "Práca, materiál zvlášť"
      ],
      [
        "Rez hrán 45°",
        null,
        "bm",
        "Podľa typu obkladu"
      ]
    ],
    "example": "Kúpeľňa s 22 m² obkladov a dlažby bežného formátu. Na 8 m² z tejto plochy počítame aj s hydroizoláciou. Bez búrania a rezov pod uhlom 45°.",
    "terms": [
      [
        0,
        22
      ],
      [
        2,
        8
      ]
    ]
  },
  {
    "id": "stierkovanie",
    "title": "Stierkovanie stien",
    "rows": [
      [
        "Celoplošná sadrová stierka",
        null,
        "m²",
        "Bežný podklad"
      ],
      [
        "Finálna jemná stierka",
        null,
        "m²",
        "Na vhodný pripravený podklad"
      ],
      [
        "Penetrácia podkladu",
        null,
        "m²",
        "Nanesenie penetračného náteru"
      ],
      [
        "Oprava prasklín s páskou",
        null,
        "bm",
        "Podľa charakteru praskliny"
      ]
    ],
    "example": "Steny s výmerou 40 m² potrebujú penetráciu a celoplošnú sadrovú stierku. Jemnú stierku, opravy prasklín ani maľovanie do príkladu nezapočítavame.",
    "terms": [
      [
        2,
        40
      ],
      [
        0,
        40
      ]
    ]
  },
  {
    "id": "malovanie",
    "title": "Maľovanie interiérov",
    "rows": [
      [
        "Biela maľovka, dve vrstvy",
        null,
        "m²",
        "Pripravený podklad"
      ],
      [
        "Farebná maľovka, dve vrstvy",
        null,
        "m²",
        "Podľa odtieňa a podkladu"
      ],
      [
        "Penetrácia",
        null,
        "m²",
        "Práca, materiál zvlášť"
      ],
      [
        "Lokálne opravy podkladu",
        null,
        "bm",
        "Rozsah podľa obhliadky"
      ]
    ],
    "example": "Biely náter stien a stropu v uvedenej izbe po odpočítaní 4,8 m² otvorov. Cena za dve vrstvy sa počíta z 62 m² iba raz. Podklad je už pripravený.",
    "terms": [
      [
        0,
        62
      ]
    ]
  },
  {
    "id": "podlahy",
    "title": "Pokládka podláh",
    "rows": [
      [
        "Pokládka laminátovej podlahy",
        null,
        "m²",
        "Pripravený rovný podklad"
      ],
      [
        "Montáž soklových líšt",
        null,
        "bm",
        "Bežné lišty"
      ],
      [
        "Nivelácia podkladu",
        null,
        "m²",
        "Rozliatie a vyrovnanie nivelačnej hmoty"
      ],
      [
        "Demontáž plávajúcej podlahy",
        null,
        "m²",
        "Bez odvozu odpadu"
      ]
    ],
    "example": "Izba 5 × 4 m s jedným metrovým dverným otvorom. Na pripravený podklad položíme 20 m² laminátu a namontujeme 17 bežných metrov soklových líšt.",
    "terms": [
      [
        0,
        20
      ],
      [
        1,
        17
      ]
    ]
  },
  {
    "id": "kazetove-stropy",
    "title": "Kazetové stropy",
    "rows": [
      [
        "Montáž kazetového stropu",
        null,
        "m²",
        "Bežná závesná konštrukcia a kazety"
      ],
      [
        "Montáž tepelnej alebo akustickej izolácie",
        null,
        "m²",
        "Práca, materiál zvlášť"
      ]
    ],
    "example": "Kancelária 8 × 5 m s kazetovým stropom a montážou izolácie na celej ploche. Montáž svietidiel nie je súčasťou príkladu.",
    "terms": [
      [
        0,
        40
      ],
      [
        1,
        40
      ]
    ]
  },
  {
    "id": "rekonstrukcia-bytu",
    "title": "Rekonštrukcie bytov",
    "rows": [
      [
        "Kompletná rekonštrukcia bytu",
        null,
        "m²",
        "Demontáž pôvodných povrchov, úpravy priečok, obnova kúpeľne, stierky, maľovanie a podlahy. Rozvody naceníme osobitne."
      ],
      [
        "Čiastočná rekonštrukcia",
        null,
        "m²",
        "Obnova vybraných izieb bez zmeny dispozície. Demontáž plávajúcej podlahy, lokálne opravy stien, maľovanie a nový laminát s lištami."
      ],
      [
        "Dokončenie holobytu",
        null,
        "m²",
        "Novostavba s pripravenými rozvodmi a potermi. Maľovanie, podlahy, obklady a dlažba v kúpeľni, montáž interiérových dverí."
      ]
    ],
    "example": "Pri kompletnej rekonštrukcii bytu s rozlohou 60 m² vychádzame z podlahovej plochy. Príklad nezahŕňa zmeny rozvodov ani materiál.",
    "terms": [
      [
        0,
        60
      ]
    ]
  }
];
const section=document.getElementById('priceSection');
if(!section)return;
const g=catalog.find(group=>group.id===section.dataset.service);
if(!g)return;
try{
 const response=await fetch('/assets/cennik.json',{cache:'no-store'});
 if(!response.ok)return;
 const data=await response.json(),service=data.services?.[g.id];
 if(data.version!==1||service?.visible!==true)return;
 const rates=service.values;
 if(!Array.isArray(rates)||rates.length!==g.rows.length||!rates.every(v=>Number.isFinite(v)&&v>0&&v<=100000))return;
 const root=section.firstElementChild;
 const money=n=>'od '+n.toLocaleString('sk-SK',{maximumFractionDigits:2})+' €';
 function add(tag,txt,parent=root){
   const el=document.createElement(tag);el.textContent=txt;parent.append(el);return el;
 }
 add('h2','Orientačný cenník');
 add('p','Ceny za prácu vrátane DPH, bez materiálu.');
 const dl=add('dl','');
 for(const i of g.id==='rekonstrukcia-bytu'?[1,2,0]:g.rows.map((_,i)=>i)){
   const [label,,unit,note]=g.rows[i];
   const row=add('div','',dl);
   row.style.cssText='display:flex;flex-wrap:wrap;gap:6px 20px;align-items:baseline;padding:16px 0;border-bottom:1px solid #8886';
   const dt=add('dt','',row);dt.style.flex='1 1 240px';
   add('strong',label,dt);add('br','',dt);add('small',note,dt);
   const dd=add('dd',money(rates[i])+' / '+unit,row);dd.style.cssText='margin:0;font-weight:700;white-space:nowrap';
 }
 add('h3','Príklad rozpočtu');
 add('p',g.example);
 add('strong','Spolu '+money(g.terms.reduce((s,[i,n])=>s+n*rates[i],0)));
 section.hidden=false;
}catch(e){console.warn('Cenník nie je dostupný.',e)}
})();
