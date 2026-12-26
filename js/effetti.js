// Animazioni. Il sito funziona anche senza questo file: qui si aggiunge solo il movimento.
// Chi ha chiesto al proprio dispositivo di ridurre le animazioni vede le pagine ferme.
{
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const html = document.documentElement, pagina = document.body.dataset.pagina;
  const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const topo = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const fra = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), caso = (a, b) => a + Math.random() * (b - a);
  const SVG = 'http://www.w3.org/2000/svg';
  const svg = (tag, attr = {}, ...figli) => { const n = document.createElementNS(SVG, tag); for (const k in attr) n.setAttribute(k, attr[k]); n.append(...figli); return n; };
  const el = (tag, classe = '', ...figli) => { const n = document.createElement(tag); if (classe) n.className = classe; n.append(...figli); return n; };
  if (!calma) html.classList.add('vivo');

  // ---- Un solo orologio per tutto, che gira solo per ciò che si vede
  const passi = new Set();
  let gira = 0, sy = scrollY, vel = 0, prima = 0, mx = -1e4, my = -1e4;
  // quota di avvicinamento per fotogramma, uguale su schermi a 60 e a 240 Hz
  const liscia = (k, dt) => 1 - (1 - k) ** dt;
  const orologio = t => {
    const dt = Math.min(40, t - prima || 16) / 16.7; prima = t;
    vel += ((scrollY - sy) / dt - vel) * liscia(.18, dt); sy = scrollY; if (Math.abs(vel) < .02) vel = 0;
    passi.forEach(f => f(dt, t));
    gira = passi.size ? requestAnimationFrame(orologio) : 0;
  };
  const aggiungi = f => { passi.add(f); if (!gira) { prima = performance.now(); sy = scrollY; gira = requestAnimationFrame(orologio); } };
  const finche = (e, f, margine = '10%') => new IntersectionObserver(v => { if (v[v.length - 1].isIntersecting) aggiungi(f); else passi.delete(f); }, { rootMargin: margine }).observe(e);
  const arriva = (nodi, f, margine = '0px 0px -12% 0px') => {
    const o = new IntersectionObserver(v => v.filter(x => x.isIntersecting).forEach((x, i) => { o.unobserve(x.target); f(x.target, i); }), { rootMargin: margine });
    nodi.forEach(n => o.observe(n));
  };
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });

  // ---- Testata: colore della parete che sta passando sotto
  const testata = $('#testata'), pareti = $$('[data-muro]').filter(x => x !== testata && !x.closest('.temi'));
  const tinge = () => {
    let m = testata.dataset.muro;
    for (const p of pareti) { const r = p.getBoundingClientRect(); if (r.height && r.top <= 34 && r.bottom > 34) m = p.dataset.muro; }
    if (m !== testata.dataset.muro) testata.dataset.muro = m;
  };
  addEventListener('scroll', tinge, { passive: true });

  // ---- Colate di colore da una parete all'altra
  $$('[data-colata]').forEach(s => {
    let su = s.previousElementSibling || (s.tagName === 'FOOTER' ? null : s.parentElement);
    if (su && su.tagName === 'MAIN') su = su.lastElementChild;
    if (!su) return;
    const p = svg('path'), g = svg('svg', { class: 'colata', 'aria-hidden': 'true' }, p);
    const m = su.dataset.muro, colora = () => g.style.setProperty('--sopra', m === 'parete' ? 'var(--parete)' : m === 'tinta' ? 'var(--tinta)' : getComputedStyle(su).backgroundColor);
    s.prepend(g);
    let gocce = [], largo = 0, ultimo = -1;
    const semina = () => {
      largo = s.clientWidth; gocce = []; ultimo = -1;
      const alto = largo < 700 ? 74 : 165;
      for (let x = caso(4, 30); x < largo - 30;) {
        const r = caso(4, 15) * (largo < 700 ? .8 : 1.15);
        gocce.push({ x: x + r + 9, r, l: caso(.08, 1) ** 1.7 * alto + r, d: caso(0, .45) });
        x += r * 2 + 18 + caso(2, 58);
      }
    };
    const disegna = () => {
      if (s.clientWidth !== largo) semina();
      const q = calma ? .6 : fra((innerHeight - s.getBoundingClientRect().top) / (innerHeight * .95));
      if (Math.abs(q - ultimo) < .002) return;
      ultimo = q;
      let d = 'M0 0V6';
      for (const o of gocce) {
        const a = fra((q - o.d) / (1 - o.d)), y = 6 + o.l * (1 - (1 - a) ** 2.2), r = o.r * (.55 + .45 * a), k = Math.min(9, y - 6), x = o.x;
        d += `L${x - r - k} 6Q${x - r} 6 ${x - r} ${6 + k}V${y}C${x - r * 1.25} ${y + r * 1.8} ${x + r * 1.25} ${y + r * 1.8} ${x + r} ${y}V${6 + k}Q${x + r} 6 ${x + r + k} 6`;
      }
      p.setAttribute('d', d + `L${largo} 6V0Z`);
    };
    colora(); disegna();
    if (calma) addEventListener('resize', disegna); else finche(s, disegna);
  });

  // ---- Lettere che cadono al loro posto e scappano dal mouse
  const lettere = h => {
    if (calma || !h) return;
    const testo = h.textContent.trim(); let i = 0;
    const vis = el('span'); vis.setAttribute('aria-hidden', 'true');
    testo.split(/\s+/).forEach((w, k) => {
      const p = el('span', 'parola');
      [...w].forEach(c => { const l = el('span', 'l', c); l.style.setProperty('--i', i++); p.append(l); });
      vis.append(...(k ? [' ', p] : [p]));
    });
    h.replaceChildren(el('span', 'solo-voce', testo), vis);
    h.classList.add('aspetta');
    const st = $$('.l', h).map(e => ({ e, x: 0, y: 0, a: 0, vx: 0, vy: 0 }));
    let libero = false;
    arriva([h], () => {
      h.classList.remove('aspetta'); h.classList.add('entrano');
      setTimeout(() => { h.classList.remove('entrano'); libero = true; }, 900 + st.length * 38);
    }, '0px 0px -4% 0px');
    if (!topo) return;
    finche(h, dt => {
      if (!libero) return;
      const b = vis.getBoundingClientRect(), raggio = parseFloat(getComputedStyle(h).fontSize) * .75;
      const vicino = mx > b.left - raggio && mx < b.right + raggio && my > b.top - raggio && my < b.bottom + raggio;
      if (!vicino && !st.mosso) return;
      st.mosso = false;
      const pos = vicino ? st.map(s => { const r = s.e.getBoundingClientRect(); return [r.left + r.width / 2 - s.x, r.top + r.height / 2 - s.y]; }) : null;
      st.forEach((s, k) => {
        let fx = 0, fy = 0;
        if (pos) { const dx = pos[k][0] - mx, dy = pos[k][1] - my, d = Math.hypot(dx, dy) || 1; if (d < raggio) { const f = (1 - d / raggio) ** 2 * raggio * .075; fx = dx / d * f; fy = dy / d * f; } }
        s.vx = (s.vx + (fx - s.x * .075) * dt) * .84 ** dt; s.vy = (s.vy + (fy - s.y * .075) * dt) * .84 ** dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) > .08) { st.mosso = true; s.e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) rotate(${(s.x * .22).toFixed(1)}deg)`; }
        else if (s.x) { s.x = s.y = s.vx = s.vy = 0; s.e.style.transform = ''; }
      });
    });
  };

  // ---- Testo che si accende parola per parola, scorrendo
  const accendi = e => {
    if (calma || !e) return;
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), nodi = [];
    while (w.nextNode()) nodi.push(w.currentNode);
    nodi.forEach(n => n.replaceWith(...n.data.split(/(\s+)/).filter(Boolean).map(t => /\S/.test(t) ? el('span', 'p', t) : t)));
    const p = $$('.p', e); let accese = 0;
    finche(e, () => {
      const r = e.getBoundingClientRect(), fondo = scrollY + innerHeight > html.scrollHeight - 40;
      const q = fondo ? 1 : fra((innerHeight * .92 - r.top) / (r.height + innerHeight * .3)), n = Math.max(accese, Math.ceil(q * p.length));
      for (; accese < n; accese++) p[accese].classList.add('on');
    });
  };

  // ---- Immagini che si dipingono (pennellate) o si disegnano (matita)
  let numero = 0;
  const scopri = (img, matita) => {
    if (!img) return;
    let box = img.parentElement;
    if (!box.matches('button')) { box = el('span', 'avvolge'); img.replaceWith(box); box.append(img); }
    if (calma) return;
    img.classList.add('da-scoprire'); img.loading = 'eager';
    arriva([box], async (_, i) => {
      const fine = () => { img.classList.remove('da-scoprire'); img.classList.add('scoperta'); };
      try { await img.decode(); } catch { fine(); return; }
      const w = 400, h = Math.round(400 * img.naturalHeight / img.naturalWidth), id = 'scopri' + numero++, m = svg('mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h });
      const tratti = [];
      const linea = (d, s) => { const p = svg('path', { d, 'stroke-width': s, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }); m.append(p); tratti.push(p); };
      if (matita) {
        // tratteggio in diagonale, avanti e indietro, passato due volte
        for (const [n, s] of [[17, .042], [13, .098]]) {
          let d = ''; const tot = w + h;
          for (let k = 0; k <= n; k++) { const c = k / n * tot * 1.02, a = [Math.min(c, w) + caso(-6, 14), Math.max(0, c - w) - caso(0, 14)], b = [Math.max(0, c - h) - caso(0, 14), Math.min(c, h) + caso(-6, 14)]; const [p, q] = k % 2 ? [a, b] : [b, a]; d += `${k ? 'L' : 'M'}${p}L${q}`; }
          linea(d, tot * s);
        }
      } else {
        // sei passate larghe, ognuna fatta di setole che partono in ritardo
        for (let k = 0; k < 6; k++) for (let z = 0; z < 6; z++) {
          const y = (k + (z + .5) / 6) * h / 6, d = caso(-5, 5), da = k % 2 ? w + 20 : -20, a = k % 2 ? -20 : w + 20;
          linea(`M${da} ${y + 14}Q${w / 2} ${y - 12 + d} ${a} ${y - 8}`, h / 36 * 1.75);
        }
      }
      const g = svg('svg', { class: 'scopri', viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' }, m, svg('image', { href: img.currentSrc || img.src, width: w, height: h, preserveAspectRatio: 'none', mask: `url(#${id})` }));
      box.append(g);
      const an = tratti.map((p, k) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], matita
        ? { duration: k ? 1300 : 1500, delay: i * 180 + k * 1100, easing: 'linear', fill: 'both' }
        : { duration: 420, delay: Math.floor(k / 6) * 190 + caso(0, 130), easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' }));
      Promise.all(an.map(a => a.finished)).catch(() => {}).then(() => { fine(); g.remove(); });
    });
  };

  // ---- Contatti: i colori della parete
  const pittura = $('.parete');
  if (pittura && !$('#scorri')) for (const [k, v] of [['', '#a83216'], ['-testo', '#fff1da'], ['-titolo', '#f6cf6a']]) html.style.setProperty('--parete' + k, v);

  // ---- Volo tra i dipinti
  const volo = $('#volo');
  if (volo) {
    const carte = $$('.opera', volo), palco = volo.parentElement, sez = palco.parentElement, PASSO = 300, PROF = carte.length * PASSO;
    carte.forEach((c, i) => {
      const a = i * 2.39996 + .6; c.x = Math.cos(a) * (33 + (i * 7) % 15); c.y = Math.sin(a) * (30 + (i * 5) % 12); c.z = -i * PASSO; c.g = caso(-5, 5);
    });
    // l'ultimo quadro arriva al centro e resta
    const ultimo = carte[carte.length - 1], centro = $('.centro', palco); ultimo.x = ultimo.y = ultimo.g = 0; ultimo.fine = calma ? undefined : 540; ultimo.style.setProperty('--l', 74); $('img', ultimo).src = ultimo.dataset.grande;
    arriva([sez], () => carte.forEach(c => { $('img', c).loading = 'eager'; }), '1200px 0px');
    let ox = 0, oy = 0;
    const scena = (dt = 1) => {
      const r = sez.getBoundingClientRect(), p = calma ? .3 : fra(-r.top / (r.height - innerHeight), -.12, 1), cam = -500 + p * (PROF + 900);
      if (topo && !calma && mx > -1e3) { ox += ((mx / innerWidth - .5) * -9 - ox) * liscia(.06, dt); oy += ((my / innerHeight - .5) * -7 - oy) * liscia(.06, dt); }
      const vw = innerWidth / 100, vh = innerHeight / 100, largo = innerWidth < 821 ? 1.35 : 1;
      if (!calma) { const f = fra((p - .8) / .1); centro.style.opacity = 1 - f; centro.style.visibility = f === 1 ? 'hidden' : ''; }
      carte.forEach(c => {
        const z = Math.min(c.z + cam, c.fine ?? 1e6), visto = z > -4200 && z < 830;
        if (!visto) { if (c.visto) { c.style.visibility = 'hidden'; c.visto = false; } return; }
        if (!c.visto) { c.style.visibility = 'visible'; c.visto = true; }
        const l = fra((z + 4200) / 1500) * fra((830 - z) / 200), f = z / 900;
        c.style.transform = `translate3d(${((c.x * largo + ox * (1 + f)) * vw).toFixed(1)}px,${((c.y + oy * (1 + f)) * vh).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(-c.x * .55).toFixed(1)}deg) rotateZ(${(c.g + vel * .05).toFixed(2)}deg)`;
        c.style.opacity = l.toFixed(3); c.style.zIndex = z > 560 && !calma ? 60 : 10 + Math.min(39, Math.round((z + 4200) / 110));
        c.style.pointerEvents = l > .8 ? 'auto' : 'none';
      });
    };
    scena();
    if (calma) addEventListener('resize', () => scena()); else finche(sez, scena);
  }

  // ---- Quadri appesi: pendoli veri, spinti dal mouse e dallo scorrimento
  $$('.temi a').forEach((a, i) => {
    const img = $('img', a), filo = svg('svg', { viewBox: '0 0 100 90', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { d: 'M14 90L50 0L86 90', 'vector-effect': 'non-scaling-stroke' }));
    const g = el('span', 'gancio', filo); img.replaceWith(g); g.append(img);
    if (calma) return;
    let th = 0, w = 0, ex = null;
    a.addEventListener('pointermove', e => { if (ex !== null) w += fra((e.clientX - ex) * -.00055, -.03, .03); ex = e.clientX; }, { passive: true });
    a.addEventListener('pointerleave', () => { ex = null; });
    finche(a, dt => {
      w += (-.0075 * Math.sin(th) + fra(vel, -60, 60) * .000026 * (i % 2 ? 1 : -1)) * dt; w *= .982 ** dt; th = fra(th + w * dt, -.6, .6);
      if (Math.abs(th) + Math.abs(w) > .0004) g.style.transform = `rotate(${th.toFixed(4)}rad)`;
    });
  });

  // ---- Carboncino: sui disegni il mouse lascia il segno, che poi svanisce
  const carboncino = (sez, fisso) => {
    if (calma || !topo || !sez) return;
    const c = el('canvas', 'carbone' + (fisso ? ' fisso' : '')), x = c.getContext('2d'); c.setAttribute('aria-hidden', 'true'); sez.prepend(c);
    const misura = () => { c.width = fisso ? innerWidth : sez.clientWidth; c.height = fisso ? innerHeight : sez.clientHeight; };
    new ResizeObserver(misura).observe(fisso ? html : sez);
    let ult = null, vivo = 0, conta = 0;
    sez.addEventListener('pointermove', e => {
      const b = c.getBoundingClientRect(), p = [e.clientX - b.left, e.clientY - b.top];
      if (ult && Math.hypot(p[0] - ult[0], p[1] - ult[1]) < 260) {
        const v = Math.hypot(p[0] - ult[0], p[1] - ult[1]), s = fra(9 - v * .07, 2.5, 9);
        for (let k = 0; k < 9; k++) {
          const a = caso(-s, s), d = caso(-s, s);
          x.strokeStyle = `rgba(28,20,16,${caso(.05, .34)})`; x.lineWidth = caso(.5, 2.4);
          x.beginPath(); x.moveTo(ult[0] + a, ult[1] + d); x.lineTo(p[0] + a + caso(-2, 2), p[1] + d + caso(-2, 2)); x.stroke();
        }
        vivo = 700;
      }
      ult = p;
    }, { passive: true });
    sez.addEventListener('pointerleave', () => { ult = null; });
    finche(sez, dt => {
      if (vivo <= 0) return;
      if ((vivo -= dt) <= 0) { x.clearRect(0, 0, c.width, c.height); return; }
      if ((conta += dt) < 8) return;
      conta = 0;
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.035)'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over';
    });
  };

  // ---- Nastri con i nomi dei critici
  const critici = $('.critici');
  if (critici && !calma) {
    const nomi = critici.textContent.replace(/^.*?\.\.\.\s*/, '').split(/,\s*/), n = el('div', 'nastri'); n.dataset.muro = 'rosso'; n.setAttribute('aria-hidden', 'true');
    const righe = [0, 1, 2].map(r => {
      const fila = nomi.filter((_, i) => i % 3 === r), d = el('div', 'nastro');
      for (let k = 0; k < 2; k++) fila.forEach(t => d.append(el('span', '', t)));
      if (fila.length % 2) [...d.children].forEach((s, i) => { s.style.color = i % fila.length % 2 ? 'var(--blu)' : 'inherit'; });
      n.append(d); return { d, x: 0, v: r % 2 ? 1 : -1, l: 0 };
    });
    critici.closest('section').after(n); pareti.push(n);
    let ferma = false, freno = 1; n.addEventListener('pointerenter', () => { ferma = topo; }); n.addEventListener('pointerleave', () => { ferma = false; });
    const misura = () => righe.forEach(r => { r.l = r.d.scrollWidth / 2; });
    new ResizeObserver(misura).observe(n); document.fonts.ready.then(misura);
    finche(n, dt => {
      freno += ((ferma ? 0 : 1) - freno) * liscia(.08, dt);
      righe.forEach(r => {
        r.x += r.v * (1.1 * freno + Math.abs(vel) * .35) * dt; if (r.l) r.x = ((r.x % r.l) - r.l) % r.l;
        r.d.style.transform = `translate3d(${r.x.toFixed(1)}px,0,0) skewX(${fra(vel * -.35 * r.v, -16, 16).toFixed(2)}deg)`;
      });
    });
  }

  // ---- Cosa si anima, pagina per pagina
  if (pagina === 'index') {
    $$('.dedica p, .cit p').forEach(accendi);
    scopri($('.omaggio img')); scopri($('.vita img'));
    $$('.disegni .opera img, .appunti:not(.dipinti) .opera img').forEach(i => scopri(i, true));
    $$('.appunti.dipinti .opera img').forEach(i => scopri(i));
    carboncino($('.disegni'));
    $$('main h2:not(.solo-voce)').forEach(lettere);
  } else if (pagina !== 'contatti') $$('main h1').filter(h => !h.closest('.scheda')).forEach(lettere);
  if (pagina === 'mostre') { scopri($('.vita img')); $$('.due h2').forEach(lettere); accendi($('.cit p')); }
  if (pagina === 'critica') scopri($('.apre img'));
  if (!(pittura && !$('#scorri'))) lettere($('.firma')); else lettere($('footer .firma'));

  // Biografia: il testo si accende e la parete cambia colore lungo la vita
  if (pagina === 'biografia') {
    scopri($('.intera img')); $$('.intera p').forEach(accendi);
    const s = $('.intera'), tappe = ['#14100e', '#5a1410', '#7a2a0c', '#15305f', '#0c4246', '#14100e'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
    if (!calma) {
      s.dataset.muro = testata.dataset.muro = 'tinta'; let ora = '';
      finche(s, () => {
        const r = s.getBoundingClientRect(), q = fra(-r.top / (r.height - innerHeight)) * (tappe.length - 1), i = Math.min(tappe.length - 2, Math.floor(q)), f = q - i;
        const c = `rgb(${tappe[i].map((v, k) => Math.round(v + (tappe[i + 1][k] - v) * f))})`;
        if (c !== ora) html.style.setProperty('--tinta', ora = c);
      });
    }
  }

  // Opere: ventaglio di quadri
  $$('.cornice').forEach((c, i) => {
    const altri = (i ? DISEGNI : DIPINTI).filter(o => !o.copia && o.h > o.w), primo = $('img', c);
    [-2, 2, -1, 1].forEach(k => { const o = altri[Math.floor(altri.length * (k + 3) / 6.3)], m = el('img'); m.src = 'img/opere/piccole/' + o.file; m.width = o.w; m.height = o.h; m.alt = ''; m.style.setProperty('--k', k); primo.before(m); });
    primo.style.setProperty('--k', 0);
  });

  // Gallerie: le opere si appendono, galleggiano, si inclinano; la parete prende il loro colore
  const galleria = $('.galleria');
  if (galleria) {
    const sez = galleria.closest('section'), opere = $$('.opera', galleria), dipinti = galleria.dataset.opere === 'dipinti';
    if (dipinti) { sez.dataset.muro = testata.dataset.muro = 'tinta'; }
    else { sez.style.isolation = 'isolate'; carboncino(sez, true); $$(':scope>:not(.carbone)', sez).forEach(x => { x.style.position = 'relative'; x.style.zIndex = 1; }); }
    if (!calma) {
      opere.forEach(o => { const b = $('button', o); b.classList.add('attesa'); o.k = caso(.25, 1.25); });
      const appendi = (o, i) => { const b = $('button', o); b.style.setProperty('--g', caso(-24, 24).toFixed(0) + 'deg'); b.style.setProperty('--d', Math.min(i, 14) * 55 + 'ms'); b.classList.remove('attesa', 'appende'); void b.offsetWidth; b.classList.add('appende'); };
      galleria.addEventListener('animationend', e => { if (e.animationName === 'appende') e.target.classList.remove('appende'); });
      arriva(opere, appendi, '0px 0px -3% 0px');
      const vista = new Set();
      const occhio = new IntersectionObserver(v => v.forEach(x => { if (x.isIntersecting) vista.add(x.target); else { vista.delete(x.target); x.target.style.transform = ''; } }), { rootMargin: '80px' });
      opere.forEach(o => occhio.observe(o));
      let fermo = true;
      finche(galleria, () => {
        if (!vel && fermo) return;
        fermo = !vel;
        vista.forEach(o => { if (o.k) o.style.transform = vel ? `translate3d(0,${(fra(vel, -70, 70) * o.k).toFixed(1)}px,0)` : ''; });
      });
      // Dopo un filtro le opere rimaste si riappendono
      let attesa = 0;
      addEventListener('filtrate', () => { clearTimeout(attesa); attesa = setTimeout(() => {
        opere.filter(o => { if (o.hidden) return false; const r = o.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }).forEach(appendi);
      }, 60); });
    }
    if (topo && dipinti) {
      let sotto = null, spegni = 0;
      const lascia = () => { if (sotto) $('img', sotto).style.transform = ''; sotto = null; };
      galleria.addEventListener('pointermove', e => {
        const b = e.target.closest('.opera button');
        if (b !== sotto) {
          lascia(); sotto = b; clearTimeout(spegni);
          if (b) html.style.setProperty('--tinta', '#' + (TINTE[b.parentElement.dati.file] || '14100e'));
          else spegni = setTimeout(() => html.style.setProperty('--tinta', '#14100e'), 500);
        }
        if (!b || calma) return;
        const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        $('img', b).style.transform = `perspective(700px) rotateY(${(x * 22).toFixed(1)}deg) rotateX(${(y * -18).toFixed(1)}deg) scale(1.07)`;
      }, { passive: true });
      galleria.addEventListener('pointerleave', () => { lascia(); spegni = setTimeout(() => html.style.setProperty('--tinta', '#14100e'), 500); });
    }
  }

  // Elenchi: le righe salgono, gli anni girano come un contatore
  if (!calma) {
    const righe = $$('.voci li, .decennio li'); righe.forEach(r => r.classList.add('sale'));
    arriva(righe, (r, i) => {
      r.style.setProperty('--d', Math.min(i, 12) * 45 + 'ms'); r.classList.remove('sale'); r.classList.add('salito');
      const b = $('b', r); if (!b || !r.closest('.anni, .premi')) return;
      const vero = b.textContent, t0 = performance.now() + Math.min(i, 12) * 45;
      const conta = t => { const q = (t - t0) / 800; if (q >= 1) { b.textContent = vero; return; } b.textContent = vero.replace(/\d/g, (c, k) => q * vero.length > k ? c : Math.floor(Math.random() * 10)); requestAnimationFrame(conta); };
      requestAnimationFrame(conta);
    }, '0px 0px -4% 0px');
  }

  // Critica: l'articolo segue il mouse, i fogli cadono sul tavolo
  const elenco = $('#recensioni');
  if (elenco && !calma) {
    if (topo) {
      const v = el('img', 'volante'); v.alt = ''; document.body.append(v);
      let x = mx, y = my, ultima = null;
      elenco.addEventListener('pointerover', e => { const a = e.target.closest('li a'); if (a && a !== ultima) { v.src = $('img', a).src; if (!ultima) { x = mx; y = my; } } ultima = a; v.classList.toggle('su', !!a); });
      elenco.addEventListener('pointerleave', () => { ultima = null; v.classList.remove('su'); });
      addEventListener('hashchange', () => { ultima = null; v.classList.remove('su'); });
      finche(elenco, dt => { const dx = mx - x, k = liscia(.14, dt); x += dx * k; y += (my - y) * k; v.style.transform = `translate3d(${Math.min(x + 40, innerWidth - 300).toFixed(1)}px,${(y - 170).toFixed(1)}px,0) rotate(${fra(dx * .07, -18, 18).toFixed(1)}deg)`; });
    }
    const cadono = s => $$('.fogli .opera', s).forEach((f, i) => f.animate([{ opacity: 0, transform: `translate(${caso(-160, 160)}px,-320px) rotate(${caso(-38, 38)}deg) scale(1.25)` }, { opacity: 1, offset: .4 }, { opacity: 1, transform: 'none' }], { duration: 850, delay: i * 130, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }));
    addEventListener('schermata', e => { cadono(e.detail); requestAnimationFrame(tinge); });
    const aperta = $('.scheda:not([hidden])'); if (aperta) cadono(aperta);
  }

  // ---- Schermo intero: l'opera si stacca dalla parete e viene avanti
  const vista = $('#vista');
  if (vista && !calma) {
    const img = $('.foglio img', vista);
    let volta = 0;
    vista.addEventListener('apre', async e => {
      const io = ++volta, da = $('img', e.detail), r = da.getBoundingClientRect(), k = da.naturalWidth / da.naturalHeight || r.width / r.height;
      img.style.opacity = 0;
      await Promise.race([img.decode().catch(() => {}), new Promise(s => setTimeout(s, 450))]);
      img.style.opacity = ''; if (io !== volta || !vista.open) return;
      const b = img.getBoundingClientRect(), w = Math.min(b.width, b.height * k); if (!w || !r.width) return;
      const x = r.left + r.width / 2 - b.left - b.width / 2, y = r.top + r.height / 2 - b.top - b.height / 2;
      img.animate([{ transform: `translate(${x}px,${y}px) scale(${r.width / w}) rotate(0deg)` }, { transform: `translate(${x * .35}px,${y * .35 - 20}px) scale(${.35 * r.width / w + .65}) rotate(${fra(x * -.012, -7, 7)}deg)`, offset: .55 }, { transform: 'none' }], { duration: 720, easing: 'cubic-bezier(.3,0,.15,1)' });
    });
    vista.addEventListener('cambia', async e => {
      const io = ++volta; img.style.opacity = 0;
      await Promise.race([img.decode().catch(() => {}), new Promise(s => setTimeout(s, 450))]);
      img.style.opacity = ''; if (io !== volta) return;
      img.animate([{ opacity: 0, transform: `translateX(${e.detail * 38}%) rotate(${e.detail * 11}deg) scale(.82)` }, { opacity: 1, offset: .5 }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,1.2,.35,1)' });
    });
    vista.addEventListener('close', () => { volta++; img.style.opacity = ''; });
  }

  // ---- Sipario: tra una pagina e l'altra passa il pennello
  if (!calma) {
    const COLORI = ['#c02a14', '#d9a012', '#1b3f86', '#0c4a4f', '#14100e'];
    let colore = COLORI[0], via = false;
    const memoria = v => { try { if (v === undefined) { const x = sessionStorage.sipario; delete sessionStorage.sipario; return x; } sessionStorage.sipario = v; } catch { /* navigazione privata */ } };
    const passata = apre => {
      $('#sipario')?.remove();
      const g = svg('svg', { id: 'sipario', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      const an = Array.from({ length: 6 }, (_, i) => {
        const y = 8 + i * 17, [a, b] = i % 2 ? [108, -8] : [-8, 108], p = svg('path', { d: `M${a} ${y + 3}Q50 ${y - 5} ${b} ${y + 1}`, pathLength: 1, 'stroke-dasharray': '1 1.2', stroke: colore }); g.append(p);
        return p.animate([{ strokeDashoffset: apre ? 0 : 1 }, { strokeDashoffset: apre ? -1 : 0 }], { duration: 330, delay: i * 45, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' }).finished;
      });
      document.body.append(g); return Promise.all(an);
    };
    const venuto = memoria();
    if (venuto) { colore = venuto; passata(true).then(() => $('#sipario')?.remove(), () => {}); }
    html.classList.remove('arriva');
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || via || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.protocol !== location.protocol || u.host !== location.host || !/(\.html|\/)$/.test(u.pathname) || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault(); via = true; colore = COLORI[Math.floor(Math.random() * COLORI.length)]; memoria(colore);
      Promise.race([passata(false), new Promise(s => setTimeout(s, 900))]).then(() => { location.href = u.href; }, () => { location.href = u.href; });
    });
    // tornando indietro col browser la pagina riappare com'era: via il sipario
    addEventListener('pageshow', e => { if (e.persisted) { via = false; memoria(); $('#sipario')?.remove(); } });
  } else html.classList.remove('arriva');

  // ---- Goccia di colore che insegue il mouse
  if (topo && !calma) {
    const g = el('div', 'pennello'); g.setAttribute('aria-hidden', 'true'); document.body.append(g);
    let x = mx, y = my, s = .5, mira = .5, dorme = true;
    const segue = dt => {
      const f = 1 - .78 ** dt, dx = (mx - x) * f, dy = (my - y) * f, v = Math.hypot(dx, dy); x += dx; y += dy; s += (mira - s) * .2 * dt;
      g.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${Math.atan2(dy, dx).toFixed(3)}rad) scale(${(s * (1 + Math.min(v * .035, 1.1))).toFixed(3)},${(s * (1 - Math.min(v * .012, .45))).toFixed(3)})`;
      if (v < .03 && Math.abs(mira - s) < .004) { passi.delete(segue); dorme = true; }
    };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      g.style.opacity = 1; mira = e.target.closest?.('a,button,select,input') && !e.target.closest('.scorri') ? 1.9 : .5;
      if (dorme) { dorme = false; aggiungi(segue); }
    }, { passive: true });
    addEventListener('scroll', () => { mira = .5; if (dorme) { dorme = false; aggiungi(segue); } }, { passive: true });
    html.addEventListener('pointerleave', () => { g.style.opacity = 0; });
  }

  tinge();
}
