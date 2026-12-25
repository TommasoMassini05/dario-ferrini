// Gallerie di dipinti e disegni, vista a schermo intero e menu.
// Le opere sono elencate in js/opere.js.
{
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

  // Menu su schermi piccoli
  const mb = $('#menu-btn'), nav = $('#menu');
  mb.addEventListener('click', () => mb.setAttribute('aria-expanded', nav.classList.toggle('aperto')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('aperto')) { nav.classList.remove('aperto'); mb.setAttribute('aria-expanded', 'false'); mb.focus(); }
  });

  const crea = (tag, attr = {}, ...figli) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) n.setAttribute(k, v);
    n.append(...figli);
    return n;
  };

  // Costruzione delle gallerie: <div class="scala" data-opere="dipinti" data-home>
  const scheda = (o, tipo) => {
    const testo = [o.titolo, o.anno, o.tecnica, o.misure].filter(Boolean).join(', ');
    const sotto = [o.tecnica, o.misure].filter(Boolean).join(', ');
    const img = crea('img', { src: 'img/opere/piccole/' + o.file, width: o.w, height: o.h, loading: 'lazy', alt: [o.titolo, o.anno, tipo].filter(Boolean).join(', ') });
    const did = crea('figcaption', {}, crea('b', {}, o.titolo), o.anno ? ', ' + o.anno : '');
    if (sotto) did.append(crea('br'), sotto);
    const f = crea('figure', { class: 'opera', style: '--l:' + o.larghezza }, crea('button', { type: 'button', 'aria-label': 'Ingrandisci: ' + testo }, img), did);
    f.dataset.grande = 'img/opere/grandi/' + o.file;
    f.dataset.did = testo;
    f.dati = o;
    return f;
  };
  // Dimensioni (lato più lungo, in cm) e formato, per i filtri. I limiti sono gli stessi scritti nelle tendine.
  const LIMITI = { dipinti: [70, 90], disegni: [40, 70] };
  const misura = (o, [piccole, medie]) => {
    const lato = Math.max(0, ...(o.misure.match(/\d+/g) || []).map(Number));
    o.dimensione = !lato ? '' : lato <= piccole ? 'piccole' : lato <= medie ? 'medie' : 'grandi';
    o.formato = o.w >= o.h ? 'Orizzontale' : 'Verticale';
  };
  $$('[data-opere]').forEach(g => {
    const disegni = g.dataset.opere === 'disegni';
    let elenco = disegni ? DISEGNI : DIPINTI;
    if ('home' in g.dataset) elenco = elenco.filter(o => o.home).sort((a, b) => a.home - b.home);
    elenco.forEach(o => misura(o, LIMITI[g.dataset.opere]));
    g.append(...elenco.map(o => scheda(o, disegni ? 'disegno' : 'dipinto')));
  });

  // Filtri: pulsanti per il tema, menu a tendina per tutto il resto
  const pannello = $('#filtri');
  if (pannello) {
    const opere = $$('.galleria .opera'), scelte = { tema: '' }, azzera = $('#azzera');
    const filtra = () => {
      opere.forEach(o => { o.hidden = Object.entries(scelte).some(([k, v]) => v && ![o.dati[k]].flat().includes(v)); });
      const n = opere.filter(o => !o.hidden).length;
      $('#conta').textContent = n + (n === 1 ? ' opera' : ' opere');
      $('#vuoto').hidden = n > 0;
      azzera.hidden = !Object.values(scelte).some(Boolean);
    };
    const temi = $$('button[data-tema]', pannello), tendine = $$('select', pannello);
    const segna = v => temi.forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === v));
    temi.forEach(b => b.addEventListener('click', () => { scelte.tema = b.dataset.tema; segna(scelte.tema); filtra(); }));
    tendine.forEach(s => s.addEventListener('change', () => { scelte[s.name] = s.value; filtra(); }));
    azzera.addEventListener('click', () => {
      Object.keys(scelte).forEach(k => { scelte[k] = ''; });
      segna(''); tendine.forEach(s => { s.value = ''; }); filtra();
      tendine[0].focus();
    });
    tendine.forEach(s => { scelte[s.name] = s.value; });
    filtra();
  }

  // Vista a schermo intero, per opere e recensioni
  if ($('.opera')) {
    const bott = (c, t) => crea('button', { type: 'button', class: c }, t);
    const img = crea('img', { alt: '' }), did = crea('p', { 'aria-live': 'polite' }), foglio = crea('div', { class: 'foglio', tabindex: '-1' }, img);
    const chiudi = bott('chiudi', 'Chiudi'), prec = bott('prec', 'Indietro'), succ = bott('succ', 'Avanti');
    const vista = crea('dialog', { id: 'vista', 'aria-label': 'Immagine a schermo intero' }, chiudi, foglio, prec, did, succ);
    document.body.append(vista);
    let serie = [], pos = 0, origine = null;
    const mostra = i => {
      pos = (i + serie.length) % serie.length;
      const o = serie[pos];
      img.src = o.dataset.grande; img.alt = $('img', o).alt; foglio.scrollTop = 0;
      did.textContent = o.dataset.did + (vista.classList.contains('lettura') ? '' : ' (' + (pos + 1) + ' di ' + serie.length + ')');
      foglio.classList.toggle('copia', !!(o.dati && o.dati.copia));
    };
    $$('.opera button').forEach(b => b.addEventListener('click', () => {
      const o = b.closest('.opera'), g = o.parentElement;
      serie = $$('.opera', g).filter(x => !x.hidden); origine = b;
      vista.classList.toggle('lettura', g.classList.contains('scansioni'));
      mostra(serie.indexOf(o)); vista.showModal();
    }));
    prec.addEventListener('click', () => mostra(pos - 1));
    succ.addEventListener('click', () => mostra(pos + 1));
    chiudi.addEventListener('click', () => vista.close());
    foglio.addEventListener('click', e => { if (e.target === foglio) vista.close(); });
    vista.addEventListener('close', () => { if (origine) origine.focus(); });
    vista.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') mostra(pos - 1);
      if (e.key === 'ArrowRight') mostra(pos + 1);
    });
  }
}
