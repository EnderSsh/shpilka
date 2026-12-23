/* Same dataset as the existing portfolio editor. Use local photos and text nodes. */
(() => {
  'use strict';
  const all = window.SHPILKA_PROJECTS;
  if (!Array.isArray(all)) return;
  const named = 'rekonstrukcia-3izbovy-podunajske-biskupice-66';
  const path = id => id === named ? '/realizacie/podunajske-biskupice/' :
    '/realizacie/projekt/?id=' + encodeURIComponent(id);
  const localImage = src => typeof src === 'string' && src.startsWith('/realizacie/foto/')
    && !src.includes('..') && !src.includes('\\');
  const srcOf = entry => typeof entry === 'string' ? entry : entry.src;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const makeImg = (src, title, lazy=true) => {
    const img = el('img');
    if (lazy) img.loading = 'lazy';
    img.alt = title;
    img.src = src;
    return img;
  };
  const meta = p => [p.location, p.area, p.duration].filter(Boolean).join(' · ');
  const list = document.querySelector('[data-projects]');
  const predefined = [...document.querySelectorAll('[data-project]')];
  const featured = document.querySelector('.featured');
  if (featured && !all.some(p => p.id === named)) {
    const first = all.find(p => localImage(p.cover));
    if (first) {
      featured.href = path(first.id);
      featured.querySelector('img').src = first.cover;
      featured.querySelector('img').alt = first.title;
      featured.querySelector('figcaption').replaceChildren(el('b','', 'Naša realizácia'),meta(first));
    } else featured.hidden = true;
  }
  if (list) {
    const presets = new Map(predefined.map(card => [card.dataset.project,card]));
    const pinned = list.dataset.order.split(',');
    const rank = item => pinned.indexOf(item.id);
    // New projects are appended by the editor and should appear first.
    const projects = all.slice().reverse().sort((a,b) => rank(a) - rank(b));
    const cards = projects.slice(0,Number(list.dataset.projects) || projects.length).map(p => {
      const old = presets.get(p.id);
      const a = el('a','project');
      a.href = path(p.id);
      const cover = old?.querySelector('img')?.getAttribute('src') || p.cover;
      const src = (p.images || []).some(i => srcOf(i) === cover) && (!p.cover || p.cover.endsWith('/001.jpg')) ? cover : p.cover;
      if (localImage(src)) a.append(makeImg(src,p.title));
      const body = el('div','project-copy');
      const title = old && old.dataset.original === p.title ? old.querySelector('h3').textContent : p.title;
      body.append(el('div','tag',meta(p)),el('h3','',title),el('p','','Pozrieť fotky →'));
      a.append(body);
      return a;
    });
    list.replaceChildren(...(cards.length ? cards : [el('p','','Realizácie pripravujeme.')]));
  }
  const main = document.querySelector('[data-detail]');
  if (!main) return;
  const id = main.dataset.detail || new URLSearchParams(location.search).get('id');
  const p = all.find(x => x.id === id);
  if (!p) {
    main.replaceChildren(el('h1','','Projekt sa nenašiel'));
    const back = el('a','textlink','Pozrieť všetky realizácie →');
    back.href = '/realizacie/';
    main.append(back);
    return;
  }
  document.title = p.title + ' — Shpilka';
  const canonical = document.querySelector('link[rel="canonical"]') || el('link');
  canonical.rel = 'canonical';
  canonical.href = 'https://shpilka.sk' + path(id);
  document.head.append(canonical);
  const photos = (p.images || []).filter(i => localImage(srcOf(i)));
  const cover = main.dataset.hero || p.cover;
  const src = photos.some(i => srcOf(i) === cover) ? cover : p.cover;
  const hero = el('section','hero-grid');
  const copy = el('div');
  const text = (p.description || '').trim().split(/\n\s*\n/);
  const lead = text.splice(0,1).join('');
  const cta = el('a','btn','Chcem podobnú realizáciu');
  cta.href = '/dopyt/?typ=ponuka';
  copy.append(el('div','eyebrow',meta(p)),el('h1','',p.title),el('p','lead',lead),cta);
  hero.append(copy);
  if (localImage(src)) {
    const shot = el('figure','shot');
    shot.append(makeImg(src,p.title,false),el('figcaption','',p.location));
    hero.append(shot);
  }
  const content = el('div','description');
  if (text.length || p.result) {
    const info = el('details','project-info');
    info.append(el('summary','','Rozsah prác a výsledok'),el('p','',text.join('\n\n')));
    if (p.result) info.append(el('h3','','Výsledok'),el('p','',p.result));
    content.append(info);
  }
  const note = p.note || (p.id === named && 'Kuchynská linka zobrazená na fotografiách nebola súčasťou našej realizácie.');
  if (note) content.append(el('p','note',note));
  const groups = new Map();
  for (const i of photos) {
    const stage = i.stage || 'Fotogaléria';
    if (!groups.has(stage)) groups.set(stage, []);
    groups.get(stage).push(srcOf(i));
  }
  const dialog = document.getElementById('photo-viewer');
  const image = dialog.querySelector('img');
  const counter = dialog.querySelector('output');
  const slides = [];
  let pos = 0;
  function show(index) {
    pos = (index + slides.length) % slides.length;
    image.src = slides[pos].src;
    image.alt = slides[pos].alt;
    counter.textContent = (pos + 1) + ' / ' + slides.length;
    if (!dialog.open) dialog.showModal();
  }
  for (const [stage, files] of groups) {
    const grid = el('div','photos');
    for (const file of files) {
      const index = slides.length;
      const alt = p.title + ' – ' + stage + ' ' + (index + 1);
      slides.push({src:file,alt});
      const a = el('a');
      a.href = file;
      a.append(makeImg(file, alt));
      a.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || !dialog.showModal) return;
        e.preventDefault();
        show(index);
      });
      grid.append(a);
    }
    content.append(el('h2','',stage),grid);
  }
  main.replaceChildren(hero,content);
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.querySelector('[data-prev]').onclick = () => show(pos - 1);
  dialog.querySelector('[data-next]').onclick = () => show(pos + 1);
  dialog.onclick = e => { if (e.target === dialog) dialog.close() };
  dialog.onkeydown = e => {
    if (e.key === 'ArrowLeft') show(pos-1);
    if (e.key === 'ArrowRight') show(pos+1);
  };
})();
