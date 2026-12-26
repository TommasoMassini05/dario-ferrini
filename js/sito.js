// Parete della Home, gallerie, filtri, recensioni, vista a schermo intero e menu.
// Le opere sono elencate in js/opere.js.
{
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

  const richiesto = new URLSearchParams(location.search).get('opera');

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

  // Parete della Home: i dipinti elencati in js/tele.js, uno alla volta.
  // SECONDI: quanto resta ogni dipinto.
  const parete = $('#scorri');
  if (parete) {
    const SECONDI = 7;
    const resto = TELE.slice(1).sort(() => Math.random() - .5);
    const figure = [TELE[0], ...resto].map((t, k) => {
      const f = scheda(DIPINTI.find(o => o.file === t.file), 'dipinto'), i = $('img', f);
      i.src = f.dataset.grande; i.loading = k ? 'lazy' : 'eager'; i.draggable = false; f.tela = t;
      f.style.setProperty('--r', f.dati.w / f.dati.h);
      return f;
    });
    parete.replaceChildren(...figure);
    let ora = -1, attesa = 0, fermo = matchMedia('(prefers-reduced-motion:reduce)').matches, sopra = false, visibile = true;
    const targa = $('#targa'), tasto = $('#ferma'), disegno = $('path', tasto), radice = document.documentElement;
    const vai = i => {
      ora = (i + figure.length) % figure.length;
      const f = figure[ora];
      figure.forEach((x, k) => { x.classList.toggle('attivo', k === ora); x.inert = k !== ora; });
      targa.replaceChildren(...[...$('figcaption', f).childNodes].map(n => n.cloneNode(true)));
      radice.style.setProperty('--parete', f.tela.muro); radice.style.setProperty('--parete-testo', f.tela.testo); radice.style.setProperty('--parete-titolo', f.tela.titolo);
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
    new IntersectionObserver(v => { visibile = v[0].isIntersecting; }).observe(parete);
    vai(0);
    $('.comandi').hidden = false; stato(); conta();
  }

  // Opere scelte a mano: <div data-scelte="dipinto-cg-389-umanita disegno-...">, con i nomi dei file senza .webp
  $$('[data-scelte]').forEach(g => {
    g.append(...g.dataset.scelte.split(/\s+/).map(c => {
      const disegno = c.startsWith('disegno'), o = (disegno ? DISEGNI : DIPINTI).find(x => x.file === c + '.webp');
      if (!o) return '';
      const f = scheda(o, disegno ? 'disegno' : 'dipinto');
      f.style.setProperty('--r', o.w / o.h);
      if (!g.matches('.scala')) $('img', f).src = f.dataset.grande;
      return f;
    }));
  });

  // Volo tra i dipinti (Home): opere degli anni 80 a distanza regolare. L'ultima è "L'urlo (omaggio a Munch)".
  const volo = $('#volo');
  if (volo) {
    const urlo = DIPINTI.find(o => /^L'urlo/.test(o.titolo)), adatti = DIPINTI.filter(o => !o.copia && o.periodo === 'Anni 80' && o !== urlo), n = matchMedia('(max-width:820px)').matches ? 20 : 30;
    volo.append(...Array.from({ length: n }, (_, k) => scheda(adatti[Math.floor((k + .5) * adatti.length / n)], 'dipinto')), scheda(urlo, 'dipinto'));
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
      dispatchEvent(new Event('filtrate'));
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
      dispatchEvent(new CustomEvent('schermata', { detail: s }));
      if (!avvio) (torna && $('a[href="#' + prima + '"]', s) || s).focus({ preventScroll: true });
      prima = lettura ? s.id : '';
    };
    $('#recensioni').addEventListener('click', e => { if (e.target.closest('li a')) altezza = scrollY; });
    addEventListener('hashchange', () => apri(false));
    history.scrollRestoration = 'manual';
    apri(true);
    addEventListener('load', () => setTimeout(() => scrollTo({ top: 0, behavior: 'instant' })));
  }

  // Copia dell'indirizzo email, per chi non ha un programma di posta
  const EMAIL = 'g.ferrini@libero.it';
  const copia = async b => {
    let ok = true;
    try { await navigator.clipboard.writeText(EMAIL); } catch {
      const a = crea('textarea', { readonly: '' }); a.value = EMAIL; b.after(a); a.select(); ok = document.execCommand('copy'); a.remove(); b.focus();
    }
    const prima = b.dataset.testo || (b.dataset.testo = b.textContent);
    b.textContent = (ok ? 'Copiato: ' : 'Scrivi a ') + EMAIL;
    clearTimeout(b.torna); b.torna = setTimeout(() => { b.textContent = prima; }, 6000);
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-copia]'); if (b) copia(b); });

  // Email già scritta per chiedere di un'opera, con il link che la apre direttamente
  const SITO = 'https://tommasomassini05.github.io/dario-ferrini/';
  const richiesta = o => {
    const nome = '"' + o.titolo + '"', dati = [o.anno, o.tecnica.toLowerCase(), o.misure].filter(Boolean).join(', ');
    const pagina = o.file.startsWith('disegno') ? 'disegni.html' : 'dipinti.html';
    const testo = ['Buongiorno,', "ho visto sul sito l'opera " + nome + (dati ? ' (' + dati + ')' : '') + ' e vorrei avere qualche informazione in più.', '', 'Link: ' + SITO + pagina + '?opera=' + encodeURIComponent(o.file.replace('.webp', '')), '', 'Grazie'].join('\r\n');
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Informazioni su ' + nome + (o.anno ? ', ' + o.anno : '')) + '&body=' + encodeURIComponent(testo);
  };

  // Vista a schermo intero, per opere e recensioni
  if ($('.opera')) {
    const bott = (c, t, d) => {
      const b = crea('button', { type: 'button', class: c, 'aria-label': t });
      b.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
      return b;
    };
    const img = crea('img', { alt: '' }), did = crea('p', { 'aria-live': 'polite' }), foglio = crea('div', { class: 'foglio', tabindex: '-1' }, img);
    const chiudi = bott('chiudi', 'Chiudi', 'm5 5 14 14M19 5 5 19'), prec = bott('prec', 'Indietro', 'M15 4 7 12l8 8'), succ = bott('succ', 'Avanti', 'm9 4 8 8-8 8'), quale = crea('span', { class: 'quale' });
    const scrivi = crea('a', { class: 'link' }, "Chiedi di quest'opera"), chiedi = crea('div', { class: 'chiedi' }, scrivi, crea('button', { type: 'button', class: 'salto', 'data-copia': '', 'aria-live': 'polite' }, 'Copia indirizzo email'));
    const vista = crea('dialog', { id: 'vista', 'aria-label': 'Immagine a schermo intero' }, quale, chiudi, foglio, prec, did, chiedi, succ);
    document.body.append(vista);
    let serie = [], pos = 0, origine = null;
    const mostra = (i, verso = 0) => {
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
      vista.style.setProperty('--vista', o.dati && typeof TINTE !== 'undefined' && TINTE[o.dati.file] ? '#' + TINTE[o.dati.file] : '');
      chiedi.hidden = !o.dati;
      if (o.dati) scrivi.href = richiesta(o.dati);
      if (verso) vista.dispatchEvent(new CustomEvent('cambia', { detail: verso }));
    };
    const apri = b => {
      const o = b.closest('.opera'), g = o.parentElement;
      serie = $$('.opera', g).filter(x => !x.hidden); origine = b;
      vista.classList.toggle('lettura', g.classList.contains('fogli'));
      mostra(serie.indexOf(o)); vista.showModal();
      vista.dispatchEvent(new CustomEvent('apre', { detail: o }));
    };
    document.addEventListener('click', e => { const b = e.target.closest('.opera button'); if (b) apri(b); });
    // Link diretto a un'opera: dipinti.html?opera=dipinto-cg-389-umanita
    const diretta = richiesto && $$('.galleria .opera').find(o => o.dati.file === richiesto + '.webp');
    if (diretta) { diretta.scrollIntoView({ block: 'center' }); apri($('button', diretta)); }
    prec.addEventListener('click', () => mostra(pos - 1, -1));
    succ.addEventListener('click', () => mostra(pos + 1, 1));
    chiudi.addEventListener('click', () => vista.close());
    foglio.addEventListener('click', e => { if (e.target === foglio) vista.close(); });
    vista.addEventListener('close', () => { if (origine) origine.focus(); });
    // Sul telefono si passa da un'opera all'altra strisciando il dito
    let x0 = null, y0 = 0;
    foglio.addEventListener('touchstart', e => { x0 = e.touches.length === 1 && !vista.classList.contains('lettura') ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    foglio.addEventListener('touchend', e => {
      if (x0 === null || (window.visualViewport && visualViewport.scale > 1.05)) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) mostra(pos + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    vista.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') mostra(pos - 1, -1);
      if (e.key === 'ArrowRight') mostra(pos + 1, 1);
    });
  }
}
