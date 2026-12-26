// Il viaggio nella Home: quello che si muove dipende solo da quanto si è scorso nella pagina.
// Con le animazioni ridotte questo file non fa nulla e le stanze si leggono una sotto l'altra.
if (document.documentElement.classList.contains('vivo')) {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const fra = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), dolce = x => x * x * (3 - 2 * x), tratto = (p, a, b) => fra((p - a) / (b - a));
  const viaggio = $('#viaggio'), scene = [];
  // Ogni scena riceve p: 0 quando la sezione arriva in cima, 1 quando sta per andarsene
  const scena = (sez, f) => scene.push({ sez, f, p: null, vista: false });

  // Soglia: ci si avvicina all'autoritratto fino a entrare in un occhio
  $$('.soglia').forEach(sez => {
    const o = $('.opera', sez), tasto = $('button', o), did = $('figcaption', o), cifra = $('.cifra', sez), velo = $('.velo', sez), muro = sez.dataset.muro, dopo = sez.dataset.dopo;
    const stanza = sez.nextElementSibling, palco = $('.palco', stanza) || stanza, fondo = getComputedStyle(palco);
    velo.style.backgroundColor = getComputedStyle(stanza).backgroundColor; velo.style.backgroundImage = fondo.backgroundImage;
    const ex = parseFloat(o.parentElement.style.getPropertyValue('--ex')) / 100, ey = parseFloat(o.parentElement.style.getPropertyValue('--ey')) / 100;
    tasto.style.transformOrigin = ex * 100 + '% ' + ey * 100 + '%';
    scena(sez, p => {
      const q = tratto(p, .12, 1), s = Math.exp(q * q * 3.5), v = dolce(tratto(q, 0, .7));
      const w = tasto.offsetWidth, h = tasto.offsetHeight;
      // l'occhio va verso il centro dello schermo
      tasto.style.transform = q ? `translate(${((.5 - ex) * w * v).toFixed(1)}px,${((.5 - ey) * h * v).toFixed(1)}px) scale(${s.toFixed(4)})` : '';
      did.style.opacity = 1 - tratto(q, 0, .15);
      cifra.style.transform = `scale(${(1 + q * .5).toFixed(3)})`; cifra.style.opacity = 1 - tratto(q, .25, .6);
      velo.style.opacity = dolce(tratto(q, .74, .97)).toFixed(3);
      const m = q > .9 ? dopo : muro; if (sez.dataset.muro !== m) { sez.dataset.muro = m; dispatchEvent(new Event('scroll')); }
    });
  });

  // Materia: ogni quadro arriva a pennellate, sopra il precedente
  const materia = $('.materia');
  if (materia) {
    const N = 7, mari = $$('.mare', materia), onda = $('.onda', materia);
    const bordo = giu => Array.from({ length: 15 }, (_, k) => [k / 14 * 100, giu ? 86 + Math.random() * 14 : Math.random() * 14]);
    mari.forEach((m, k) => {
      const foto = new Image(); m.pezzi = [];
      for (let i = 0; i < N; i++) {
        const t = document.createElement('i'), punti = [...bordo(false), ...bordo(true).reverse()];
        t.style.top = i * 100 / N - 2.4 + '%'; t.style.height = 100 / N + 4.8 + '%'; t.style.backgroundImage = `url("${m.dataset.img}")`;
        t.style.clipPath = `polygon(${punti.map(([x, y]) => x.toFixed(1) + '% ' + (i === 0 && y < 50 ? 0 : i === N - 1 && y > 50 ? 100 : y).toFixed(1) + '%')})`;
        m.append(t); m.pezzi.push({ t, r: Math.random() * .25, v: i % 2 ? 1 : -1 });
      }
      const misura = () => {
        const W = m.clientWidth * 1.12, H = m.clientHeight, k = Math.max(W / foto.naturalWidth, H / foto.naturalHeight) * 1.02, w = foto.naturalWidth * k, h = foto.naturalHeight * k;
        m.pezzi.forEach(({ t }) => { t.style.backgroundSize = w + 'px ' + h + 'px'; t.style.backgroundPosition = (W - w) / 2 + 'px ' + ((H - h) / 2 - t.offsetTop) + 'px'; });
      };
      foto.onload = () => { misura(); new ResizeObserver(misura).observe(m); }; foto.src = m.dataset.img;
    });
    scena(materia, p => {
      const q = p * (mari.length - .55); let chi = 0;
      mari.forEach((m, k) => {
        m.pezzi.forEach(z => {
          const a = k ? dolce(tratto(q - (k - 1) - .15, z.r, z.r + .55)) : 1;
          z.t.style.transform = `translate3d(${((1 - a) * 108 * z.v + z.v * (q - k) * 1.2).toFixed(2)}%,0,0)`;
        });
        if (!k || q - (k - 1) > .55) chi = k;
      });
      if (onda.textContent !== mari[chi].dataset.did) onda.textContent = mari[chi].dataset.did;
    });
  }

  // Folla: la fila passa davanti, da destra a sinistra
  const folla = $('.folla');
  if (folla) {
    const fila = $('.fila', folla), gente = $$('.opera button', folla);
    scena(folla, p => {
      const corsa = fila.scrollWidth - innerWidth;
      fila.style.transform = `translate3d(${(-corsa * tratto(p, .06, .97)).toFixed(1)}px,0,0)`;
      gente.forEach((b, i) => { b.style.transform = `rotate(${(Math.sin(p * 26 + i * 1.7) * 1.1).toFixed(2)}deg)`; });
    });
    // chi usa la tastiera arriva al quadro giusto
    folla.addEventListener('focusin', e => {
      const o = e.target.closest('.opera'); if (!o || !e.target.matches(':focus-visible')) return;
      $('.palco', folla).scrollLeft = 0;
      const corsa = fila.scrollWidth - innerWidth, x = fra((o.offsetLeft + o.offsetWidth / 2 - innerWidth / 2) / corsa);
      scrollTo({ top: folla.offsetTop + (.06 + x * .91) * (folla.offsetHeight - innerHeight), behavior: 'instant' });
    });
  }

  // Abbracci: i quadri arrivano dall'alto e dal basso e si stringono
  const abbracci = $('.abbracci');
  if (abbracci) {
    const q = $$('.opera', abbracci), n = q.length;
    q.forEach((o, i) => { const a = i * 2.4 + .5, r = .3 + .7 * ((i * 3) % n) / n; o.x = Math.cos(a) * r; o.y = Math.sin(a) * r; o.g = (i % 2 ? 1 : -1) * (3 + i * 1.3 % 5); });
    scena(abbracci, p => {
      const box = $('.stretta', abbracci), W = box.clientWidth, H = box.clientHeight, stringe = dolce(tratto(p, .78, 1));
      q.forEach((o, i) => {
        const a = tratto(p, i / n * .62 - .04, i / n * .62 + .2), k = 1 - (1 - a) ** 3, lato = i % 2 ? 1 : -1;
        o.style.visibility = a ? 'visible' : 'hidden'; o.style.zIndex = i;
        const x = o.x * W * .32 * (1 - stringe * .3) + (1 - k) * innerWidth * .6, y = o.y * H * .26 * (1 - stringe * .3) + lato * (1 - k) * innerHeight * .8;
        o.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(o.g * (1 - stringe * .6) + lato * (1 - k) * 30).toFixed(2)}deg)`;
      });
    });
  }

  // Lo sguardo: un volto diventa il successivo, gli occhi restano fermi
  const sguardo = $('.sguardo');
  if (sguardo) {
    const v = $$('.volto', sguardo), n = v.length;
    scena(sguardo, p => {
      const q = tratto(p, .02, .93) * (n - 1), via = 1 - dolce(tratto(p, .97, 1)) * .85;
      v.forEach((f, i) => {
        const entra = i ? dolce(tratto(q, i - .62, i - .12)) : 1, coperto = q > i + 1.02;
        f.style.opacity = coperto ? 0 : (entra * via).toFixed(3);
        $('figcaption', f).style.opacity = Math.abs(q - i) < .5 || (i === n - 1 && q > i - .5) ? 1 : 0;
        $('span', f).style.transform = `scale(${(1 + (q - i) * .035).toFixed(4)})`;
      });
    });
  }

  // Linea degli anni
  const binario = $('.binario'), tappe = $$('a', binario).map(a => ({ a, s: $(a.hash) }));
  const segna = () => {
    const r = viaggio.getBoundingClientRect(), su = r.top < innerHeight * .3 && r.bottom > innerHeight * .9;
    binario.classList.toggle('su', su); if (!su) return;
    binario.dataset.muro = $('#testata').dataset.muro;
    let ora = null; tappe.forEach(t => { if (t.s.getBoundingClientRect().top < innerHeight * .5) ora = t; });
    tappe.forEach(t => { if (t === ora) t.a.setAttribute('aria-current', 'true'); else t.a.removeAttribute('aria-current'); });
  };

  // Gli anni portano proprio all'inizio della tappa, sotto la testata
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), s = a && !a.matches('.salta') && document.getElementById(a.hash.slice(1));
    if (!s) return;
    e.preventDefault(); history.replaceState(null, '', a.hash);
    scrollTo({ top: s.getBoundingClientRect().top + scrollY + 2, behavior: 'instant' });
    s.tabIndex = -1; s.focus({ preventScroll: true });
  });

  // Un solo giro per fotogramma, e solo finché qualcosa si muove
  let moto = 0, prima = 0;
  const giro = t => {
    const dt = Math.min(4, (t - prima || 16.7) / 16.7); prima = t; let ancora = false;
    scene.forEach(s => {
      if (!s.vista) return;
      const r = s.sez.getBoundingClientRect(), p = fra(-r.top / (r.height - innerHeight));
      const d = s.p === null ? 0 : p - s.p;
      s.p = Math.abs(d) < .0004 || Math.abs(d) > .5 || s.p === null ? p : s.p + d * (1 - .82 ** dt);
      if (s.p !== p) ancora = true;
      s.f(s.p);
    });
    moto = ancora ? requestAnimationFrame(giro) : 0;
  };
  const sveglia = () => { segna(); if (!moto) { prima = performance.now(); moto = requestAnimationFrame(giro); } };
  const occhio = new IntersectionObserver(v => { v.forEach(x => { const s = scene.find(k => k.sez === x.target); s.vista = x.isIntersecting; if (!s.vista) s.p = null; }); sveglia(); }, { rootMargin: '20% 0px' });
  scene.forEach(s => occhio.observe(s.sez));
  addEventListener('scroll', sveglia, { passive: true }); addEventListener('resize', sveglia); addEventListener('load', sveglia);
  sveglia();
}
