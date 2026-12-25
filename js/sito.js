// Parete che scorre, gallerie, filtri, recensioni, vista a schermo intero e menu.
// Le opere sono elencate in js/opere.js.
{
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

  // Menu su schermi piccoli
  const mb = $('#menu-btn'), nav = $('#menu');
  const menu = si => {
    nav.classList.toggle('aperto', si); mb.setAttribute('aria-expanded', si); mb.textContent = si ? 'Chiudi' : 'Menu';
    document.documentElement.classList.toggle('fermo', si);
  };
  mb.addEventListener('click', () => menu(!nav.classList.contains('aperto')));
  matchMedia('(min-width:821px)').addEventListener('change', () => menu(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('aperto')) { menu(false); mb.focus(); }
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

  // Parete della Home: dipinti scelti a caso, che scorrono da soli.
  // SECONDI: quanto resta fermo ogni dipinto.
  const parete = $('#scorri');
  if (parete) {
    const SECONDI = 5;
    const lato = o => Math.max(o.larghezza, o.larghezza * o.h / o.w);
    const adatti = DIPINTI.filter(o => !o.copia && lato(o) >= 45 && lato(o) <= 106);
    let mazzo = [], ora = -1, fermo = matchMedia('(prefers-reduced-motion:reduce)').matches, attesa = 0, moto = 0, sopra = false, visibile = true;
    const calma = fermo, targa = $('#targa'), tasto = $('#ferma'), disegno = $('path', tasto);
    const pesca = () => {
      if (!mazzo.length) mazzo = [...adatti].sort(() => Math.random() - .5);
      return mazzo.pop();
    };
    const aggiungi = n => { while (n--) {
      const f = scheda(pesca(), 'dipinto'), i = $('img', f);
      f.style.setProperty('--r', f.dati.w / f.dati.h); i.src = f.dataset.grande; i.loading = parete.children.length < 5 ? 'eager' : 'lazy'; i.draggable = false;
      parete.append(f);
    } };
    parete.replaceChildren(); aggiungi(8);
    const centro = f => f.offsetLeft + f.offsetWidth / 2 - parete.clientWidth / 2;
    const segna = i => {
      if (i === ora) return;
      ora = i;
      [...parete.children].forEach((f, k) => f.classList.toggle('attivo', k === i));
      targa.replaceChildren(...[...$('figcaption', parete.children[i]).childNodes].map(n => n.cloneNode(true)));
      if (i > parete.children.length - 5) aggiungi(5);
    };
    const piuVicino = () => {
      let m = 0, d = 1e9;
      [...parete.children].forEach((f, k) => { const x = Math.abs(centro(f) - parete.scrollLeft); if (x < d) { d = x; m = k; } });
      return m;
    };
    const smetti = () => { cancelAnimationFrame(moto); moto = 0; parete.style.scrollSnapType = ''; };
    const vai = i => {
      i = Math.max(0, Math.min(i, parete.children.length - 1));
      smetti();
      const da = parete.scrollLeft, a = centro(parete.children[i]), t0 = performance.now(), durata = 1200;
      if (calma) { parete.scrollLeft = a; segna(i); return; }
      parete.style.scrollSnapType = 'none';
      const passo = t => {
        const x = Math.min(1, Math.max(0, (t - t0) / durata)), y = x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
        parete.scrollLeft = da + (a - da) * y;
        if (x < 1) moto = requestAnimationFrame(passo); else smetti();
      };
      moto = requestAnimationFrame(passo); segna(i);
    };
    const conta = () => { clearInterval(attesa); attesa = setInterval(() => {
      if (!fermo && !sopra && visibile && !document.hidden && !$('dialog[open]')) vai(ora + 1);
    }, SECONDI * 1000); };
    const stato = () => {
      disegno.setAttribute('d', fermo ? 'M8 5v14l11-7z' : 'M8 5v14M16 5v14');
      tasto.setAttribute('aria-label', fermo ? 'Avvia lo scorrimento' : 'Ferma lo scorrimento');
    };
    tasto.addEventListener('click', () => { fermo = !fermo; stato(); if (!fermo) vai(ora + 1); conta(); });
    $('#prima').addEventListener('click', () => { vai(ora - 1); conta(); });
    $('#dopo').addEventListener('click', () => { vai(ora + 1); conta(); });
    parete.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sopra = true; });
    parete.addEventListener('pointerleave', () => { sopra = false; });
    parete.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) sopra = true; });
    parete.addEventListener('focusout', () => { sopra = false; });
    ['touchstart', 'wheel'].forEach(t => parete.addEventListener(t, () => { smetti(); conta(); }, { passive: true }));
    parete.addEventListener('scroll', () => { if (!moto) segna(piuVicino()); }, { passive: true });
    new IntersectionObserver(v => { visibile = v[0].isIntersecting; }).observe(parete);
    let largo = '';
    new ResizeObserver(() => { const m = parete.clientWidth + 'x' + parete.clientHeight; if (m !== largo) { largo = m; smetti(); parete.scrollLeft = centro(parete.children[Math.max(ora, 0)]); } }).observe(parete);
    segna(2); parete.scrollLeft = centro(parete.children[2]);
    $('.comandi').hidden = false; stato(); conta();
  }

  // Filtri: pulsanti per il tema, menu a tendina per tutto il resto
  const pannello = $('#filtri');
  if (pannello) {
    const opere = $$('.galleria .opera'), scelte = { tema: '' }, azzera = $('#azzera'), cerca = $('#cerca'), altri = $('.altri', pannello);
    const liscio = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    opere.forEach(o => { o.testo = liscio([o.dati.titolo, o.dati.anno, o.dati.tecnica].join(' ')); });
    const temi = $$('button[data-tema]', pannello), tendine = $$('select', pannello);
    const filtra = () => {
      const parole = liscio(cerca.value).split(/\s+/).filter(Boolean);
      opere.forEach(o => {
        o.hidden = Object.entries(scelte).some(([k, v]) => v && ![o.dati[k]].flat().includes(v)) || !parole.every(p => o.testo.includes(p));
      });
      const n = opere.filter(o => !o.hidden).length;
      $('#conta').textContent = n + (n === 1 ? ' opera' : ' opere');
      $('#vuoto').hidden = n > 0;
      const usati = tendine.filter(s => s.value).length + (parole.length ? 1 : 0);
      $('#attivi').textContent = usati ? '(' + usati + ')' : '';
      azzera.hidden = !usati && !scelte.tema;
      temi.forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === scelte.tema));
      // I filtri restano nell'indirizzo: tornando indietro si ritrovano
      const q = new URLSearchParams(Object.entries(scelte).filter(([, v]) => v));
      if (cerca.value) q.set('cerca', cerca.value);
      try { history.replaceState(null, '', location.pathname + (String(q) && '?' + q)); } catch { /* senza server alcuni browser non lo permettono */ }
    };
    temi.forEach(b => b.addEventListener('click', () => { scelte.tema = b.dataset.tema; filtra(); }));
    tendine.forEach(s => s.addEventListener('change', () => { scelte[s.name] = s.value; filtra(); }));
    cerca.addEventListener('input', filtra);
    azzera.addEventListener('click', () => {
      Object.keys(scelte).forEach(k => { scelte[k] = ''; });
      cerca.value = ''; tendine.forEach(s => { s.value = ''; }); filtra();
      $('#conta').scrollIntoView({ block: 'center' });
    });
    const voluti = new URLSearchParams(location.search);
    tendine.forEach(s => { s.value = voluti.get(s.name) || ''; if (s.selectedIndex < 0) s.value = ''; scelte[s.name] = s.value; });
    if (temi.some(b => b.dataset.tema === voluti.get('tema'))) scelte.tema = voluti.get('tema');
    cerca.value = voluti.get('cerca') || '';
    const stretto = matchMedia('(max-width:820px)'), piega = () => { altri.open = !stretto.matches; };
    piega(); stretto.addEventListener('change', piega);
    filtra();
    const scelto = $('button[aria-pressed=true]', pannello);
    if (scelto) scelto.parentElement.scrollLeft = scelto.offsetLeft - 40;
  }

  // Critica: una schermata alla volta, scelta dall'indirizzo (#recensioni, #premi, ...)
  const schermate = $$('.schermata');
  if (schermate.length) {
    let altezza = 0, prima = '';
    const titolo = document.title;
    const apri = avvio => {
      const id = decodeURIComponent(location.hash.slice(1)), s = schermate.find(x => x.id === id) || schermate[0], lettura = s.classList.contains('scheda');
      schermate.forEach(x => { x.hidden = x !== s; });
      $('.critica').classList.toggle('legge', lettura);
      $$('.linguette a').forEach(a => { if (a.hash === '#' + s.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      document.title = lettura ? $('h1', s).textContent + ' - ' + titolo : titolo;
      const torna = s.id === 'recensioni' && prima;
      scrollTo({ top: torna ? altezza : 0, behavior: 'instant' });
      if (!avvio) (torna && $('a[href="#' + prima + '"]', s) || s).focus({ preventScroll: true });
      prima = lettura ? s.id : '';
    };
    $('#recensioni').addEventListener('click', e => { if (e.target.closest('li a')) altezza = scrollY; });
    addEventListener('hashchange', () => apri(false));
    history.scrollRestoration = 'manual';
    apri(true);
    addEventListener('load', () => setTimeout(() => scrollTo({ top: 0, behavior: 'instant' })));
  }

  // Vista a schermo intero, per opere e recensioni
  if ($('.opera')) {
    const bott = (c, t, d) => {
      const b = crea('button', { type: 'button', class: c, 'aria-label': t });
      b.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
      return b;
    };
    const img = crea('img', { alt: '' }), did = crea('p', { 'aria-live': 'polite' }), foglio = crea('div', { class: 'foglio', tabindex: '-1' }, img);
    const chiudi = bott('chiudi', 'Chiudi', 'm5 5 14 14M19 5 5 19'), prec = bott('prec', 'Indietro', 'M15 4 7 12l8 8'), succ = bott('succ', 'Avanti', 'm9 4 8 8-8 8'), quale = crea('span', { class: 'quale' });
    const vista = crea('dialog', { id: 'vista', 'aria-label': 'Immagine a schermo intero' }, quale, chiudi, foglio, prec, did, succ);
    document.body.append(vista);
    let serie = [], pos = 0, origine = null;
    const mostra = i => {
      pos = (i + serie.length) % serie.length;
      const o = serie[pos];
      img.src = o.dataset.grande; img.alt = $('img', o).alt; foglio.scrollTop = 0;
      const c = $('figcaption', o);
      did.replaceChildren(...(c ? [...c.childNodes].map(n => n.cloneNode(true)) : [o.dataset.did]));
      quale.textContent = o.closest('#scorri') ? '' : (pos + 1) + ' di ' + serie.length;
      prec.hidden = succ.hidden = serie.length < 2;
      // prepara le immagini vicine, così scorrono senza attese
      [1, -1].forEach(k => { new Image().src = serie[(pos + k + serie.length) % serie.length].dataset.grande; });
      foglio.classList.toggle('copia', !!(o.dati && o.dati.copia));
    };
    $$('.opera button').forEach(b => b.addEventListener('click', () => {
      const o = b.closest('.opera'), g = o.parentElement;
      serie = $$('.opera', g).filter(x => !x.hidden); origine = b;
      vista.classList.toggle('lettura', g.classList.contains('fogli'));
      mostra(serie.indexOf(o)); vista.showModal();
    }));
    prec.addEventListener('click', () => mostra(pos - 1));
    succ.addEventListener('click', () => mostra(pos + 1));
    chiudi.addEventListener('click', () => vista.close());
    foglio.addEventListener('click', e => { if (e.target === foglio) vista.close(); });
    vista.addEventListener('close', () => { if (origine) origine.focus(); });
    // Sul telefono si passa da un'opera all'altra strisciando il dito
    let x0 = null, y0 = 0;
    foglio.addEventListener('touchstart', e => { x0 = e.touches.length === 1 && !vista.classList.contains('lettura') ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    foglio.addEventListener('touchend', e => {
      if (x0 === null || (window.visualViewport && visualViewport.scale > 1.05)) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) mostra(pos + (dx < 0 ? 1 : -1));
    });
    vista.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') mostra(pos - 1);
      if (e.key === 'ArrowRight') mostra(pos + 1);
    });
  }
}
