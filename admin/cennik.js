'use strict';
(()=>{
const catalog=[
  {
    "id": "sadrokarton",
    "title": "Sadrokartónové práce",
    "rows": [
      [
        "Rovný sadrokartónový strop",
        24,
        "m²",
        "Konštrukcia, opláštenie a tmelenie Q2"
      ],
      [
        "Sadrokartónová priečka",
        27,
        "m²",
        "Jednoduché opláštenie"
      ],
      [
        "Predsadená stena",
        21,
        "m²",
        "Konštrukcia, opláštenie, Q2"
      ],
      [
        "Montáž izolácie",
        6,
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
        28,
        "m²",
        "Rovný pripravený podklad"
      ],
      [
        "Veľkoformátová dlažba",
        38,
        "m²",
        "Podľa rozmeru a spôsobu manipulácie"
      ],
      [
        "Hydroizolácia",
        9,
        "m²",
        "Práca, materiál zvlášť"
      ],
      [
        "Rez hrán 45°",
        12,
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
        8,
        "m²",
        "Bežný podklad"
      ],
      [
        "Finálna jemná stierka",
        6,
        "m²",
        "Na vhodný pripravený podklad"
      ],
      [
        "Penetrácia podkladu",
        1,
        "m²",
        "Nanesenie penetračného náteru"
      ],
      [
        "Oprava prasklín s páskou",
        5,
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
        4.5,
        "m²",
        "Pripravený podklad"
      ],
      [
        "Farebná maľovka, dve vrstvy",
        5.5,
        "m²",
        "Podľa odtieňa a podkladu"
      ],
      [
        "Penetrácia",
        1,
        "m²",
        "Práca, materiál zvlášť"
      ],
      [
        "Lokálne opravy podkladu",
        5,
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
        9,
        "m²",
        "Pripravený rovný podklad"
      ],
      [
        "Montáž soklových líšt",
        4,
        "bm",
        "Bežné lišty"
      ],
      [
        "Nivelácia podkladu",
        6,
        "m²",
        "Rozliatie a vyrovnanie nivelačnej hmoty"
      ],
      [
        "Demontáž plávajúcej podlahy",
        5,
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
        19,
        "m²",
        "Bežná závesná konštrukcia a kazety"
      ],
      [
        "Montáž tepelnej alebo akustickej izolácie",
        6,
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
        300,
        "m²",
        "Demontáž pôvodných povrchov, úpravy priečok, obnova kúpeľne, stierky, maľovanie a podlahy. Rozvody naceníme osobitne."
      ],
      [
        "Čiastočná rekonštrukcia",
        45,
        "m²",
        "Obnova vybraných izieb bez zmeny dispozície. Demontáž plávajúcej podlahy, lokálne opravy stien, maľovanie a nový laminát s lištami."
      ],
      [
        "Dokončenie holobytu",
        150,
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
window.setupRates=({api,decodeGithubText,isConnected,isBusy})=>{
 const el=id=>document.getElementById(id);
 const path='/contents/assets/cennik.json', key='shpilka-prices-draft-1';
 const list=el('ratesList'),publish=el('ratePublish');
 const notify=t=>{el('rateStatus').textContent=t;el('rateBottom').textContent=t};
 let sha='', dirty=false, loading=false, initial='', seen=false;
 const node=(type,value,parent)=>{
   const n=document.createElement(type);n.textContent=value;parent.append(n);return n;
 };
 function publicPrices(services) {
   return Object.fromEntries(Object.entries(services).filter(([,s]) => s.visible === true));
 }
 const valid=v=>Number.isFinite(v)&&v>0&&v<=100000&&Math.abs(v*100-Math.round(v*100))<1e-7;
 function render(data){
   const fragment=document.createDocumentFragment();
   for(const g of catalog){
     const old=data[g.id];
     if(old&&(typeof old.visible!=='boolean'||!Array.isArray(old.values)||old.values.length!==g.rows.length||!old.values.every(valid)))throw Error('Neplatné ceny: '+g.title);
     const box=node('details','',fragment);box.open=g===catalog[0];
     const title=node('summary',g.title,box);
     const label=node('label','',box),toggle=node('input','',label);
     toggle.type='checkbox';toggle.checked=!!old?.visible;
     node('span','Zobraziť na webe',label);
     const fields=g.rows.map(([name,value,unit,detail],i)=>{
       const row=node('label','',box),caption=node('span',name,row);
       node('small',detail,caption);
       const input=node('input','',row);
       Object.assign(input,{type:'number',required:true,min:'0.01',max:'100000',step:'0.01',inputMode:'decimal',value:old?.values[i]??value});
       node('b','€/'+unit,row);
       return input;
     });
     const total=node('p','',box);
     function refresh(){
       title.textContent=g.title+(toggle.checked?' · zobraziť':' · skryť');
       const sum=g.terms.reduce((s,[i,n])=>s+n*fields[i].valueAsNumber,0);
       total.textContent=g.example+' '+(fields.every(f=>valid(f.valueAsNumber))?'Od '+sum.toLocaleString('sk-SK',{maximumFractionDigits:2})+' €':'Skontrolujte ceny.');
     }
     box.oninput=refresh;refresh();
   }
   list.replaceChildren(fragment);
 }
 function read(){
   const data={};
   catalog.forEach((g,i)=>{
     const box=list.children[i];
     const values=Array.from(box.querySelectorAll('input[type=number]'),field=>{
       if(!valid(field.valueAsNumber)){box.open=true;field.focus();field.reportValidity();throw Error('Skontrolujte cenu v časti '+g.title);}
       return field.valueAsNumber;
     });
     data[g.id]={visible:box.querySelector('input').checked,values};
   });
   return data;
 }
 function sync(){
   publish.disabled=loading||!isConnected()||!sha;
   el('rateReload').disabled=loading||!isConnected();
   el('rateSave').disabled=loading||!sha;
   list.inert=loading;
 }
 function switchTab(prices){
   el('portfolioPanel').classList.toggle('hide',prices);el('ratesPanel').classList.toggle('hide',!prices);
   el('projectsTab').classList.toggle('primary',!prices);el('pricesTab').classList.toggle('primary',prices);
   if(prices&&!seen&&isConnected())load(true);
   else if(prices&&!isConnected())notify('Najprv kliknite na Pripojiť. Návrhy cien nie sú automaticky publikované.');
   sync();
 }
 el('projectsTab').onclick=()=>switchTab(false);
 el('pricesTab').onclick=()=>switchTab(true);
 new MutationObserver(()=>{sync();if(isConnected()&&!seen&&!el('ratesPanel').classList.contains('hide'))load(true)}).observe(el('disconnect'),{attributes:true,attributeFilter:['disabled']});
 list.oninput=()=>{dirty=true;notify('Zmeny ešte nie sú publikované.')};
 function getRemote(){return api(path+'?ref=main&t='+Date.now())}
 async function load(restore){
   if(loading||!isConnected())return;
   if(!restore&&!confirm('Nahradiť rozpísané ceny a miestny koncept aktuálnym cenníkom z GitHubu?'))return;
   loading=true;sync();notify('Načítavam cenník…');
   try{
     const file=await getRemote(),data=JSON.parse(decodeGithubText(file));
     if(data.version!==1||!data.services||Object.keys(data.services).some(k=>!catalog.some(g=>g.id===k)))throw Error('Neznáma verzia cenníka.');
     render(data.services);initial=JSON.stringify(publicPrices(read()));sha=file.sha;seen=true;dirty=false;
     notify('Načítané. Pred zverejnením skontrolujte ceny aj viditeľnosť.');
     try{
       if(!restore)localStorage.removeItem(key);
       const draft=JSON.parse(localStorage.getItem(key));
       if(draft?.sha===sha){render(draft.data);notify('Načítaný miestny koncept. Zmeny ešte nie sú publikované.')}
       else if(draft)notify('Starší koncept nezodpovedá webu. Zobrazujú sa aktuálne údaje z GitHubu.');
     }catch{notify('Načítaný GitHub. Miestny koncept nie je dostupný.')}
   }catch(e){notify('Načítanie zlyhalo. '+e.message)}
   finally{loading=false;sync()}
 }
 el('rateReload').onclick=()=>load(false);
 el('rateSave').onclick=()=>{
   try{localStorage.setItem(key,JSON.stringify({sha,data:read()}));dirty=false;notify('Koncept je uložený iba v tomto prehliadači.')}
   catch(e){notify('Koncept sa nepodarilo uložiť. '+e.message)}
 };
 publish.onclick=async()=>{
   if(!sha||!isConnected()||loading||isBusy())return notify('Skontrolujte pripojenie a počkajte na dokončenie publikovania.');
   try{
     const services=read();
     const selected=publicPrices(services);
     if(JSON.stringify(selected)===initial)return notify('Zverejnené ceny sú bez zmien. Rozpracované ceny uložte ako koncept.');
     const names=catalog.filter(g=>services[g.id].visible).map(g=>g.title);
     if(!confirm('Publikovať ceny na shpilka.sk? Viditeľné služby: '+(names.join(', ')||'žiadne')+'. Ostatné cenníky sa skryjú.'))return;
     loading=true;sync();notify('Publikujem cenník…');
     if((await getRemote()).sha!==sha)throw Error('Ceny boli medzičasom upravené. Načítajte aktuálnu verziu z GitHubu.');
     const data={version:1,services:selected};
     const result=await api(path,{method:'PUT',body:{branch:'main',message:'Aktualizácia cenníka služieb',sha,content:btoa(JSON.stringify(data,null,2))}});
     sha=result.content.sha;initial=JSON.stringify(selected);dirty=false;
     try{
       if(names.length===catalog.length)localStorage.removeItem(key);
       else localStorage.setItem(key,JSON.stringify({sha,data:services}));
     }catch{
       return notify('Cenník bol publikovaný. Miestny koncept skrytých cien sa nepodarilo uložiť.');
     }
     notify('Cenník uložený na GitHube. Po nasadení sa zobrazí na webe. Počet zobrazených služieb: '+names.length);
   }catch(e){notify('Cenník nebol publikovaný. '+e.message)}
   finally{loading=false;sync()}
 };
 window.addEventListener('beforeunload',e=>{if(dirty||loading){e.preventDefault();e.returnValue=''}});
 sync();
};
})();
