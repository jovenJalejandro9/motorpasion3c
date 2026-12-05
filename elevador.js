/* Motorpasion3c · portada: un elevador que sube el coche que eliges.
   Todo se mide en metros reales: la escena tiene 6,4 m de ancho y una sola escala
   (--m) para la columna, los brazos y todos los coches. */
(() => {
  const R2 = window.R2;
  if (!R2) return;
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Coches que han pasado por el taller. largo y altura libre reales (m).
  const COCHES = [
    { id: 'peugeot_308sw', nombre: 'Peugeot 308 SW', corto: 'Peugeot 308', largo: 4.50, libre: 0.14 },
    { id: 'citroen_ds3', nombre: 'Citroën DS3', largo: 3.95, libre: 0.13 },
    { id: 'mercedes_vito', nombre: 'Mercedes Vito', largo: 4.76, libre: 0.16 },
    { id: 'porsche_911', nombre: 'Porsche 911', largo: 4.43, libre: 0.11 },
    { id: 'bmw_e46_coupe', nombre: 'BMW Serie 3 Coupé', corto: 'BMW Serie 3', largo: 4.49, libre: 0.13 },
    { id: 'vw_touareg', nombre: 'VW Touareg', largo: 4.75, libre: 0.21 },
    { id: 'mazda_mx5', nombre: 'Mazda MX-5', largo: 3.98, libre: 0.12 },
    { id: 'volvo_s60', nombre: 'Volvo S60', largo: 4.76, libre: 0.14 },
    { id: 'mercedes_g', nombre: 'Mercedes Clase G', corto: 'Mercedes G', largo: 4.66, libre: 0.24 },
    { id: 'mercedes_sl', nombre: 'Mercedes SL de los 80', corto: 'Mercedes SL', largo: 4.39, libre: 0.13 },
    { id: 'bmw_rally_mp', nombre: 'Nuestro BMW de rallies', corto: 'BMW de rallies', largo: 4.21, libre: 0.15 },
  ].filter(c => R2.coches[c.id]);

  const ANCHO = 5.6, SUELO = 0.30;      // m
  const EJE = 2.85;                      // x de la columna (m desde la izquierda)
  const ARRIBA = 1.10;                   // altura de los tacos con el coche subido (m)
  const m = v => `calc(var(--m) * ${v.toFixed(3)})`;

  const escena = document.getElementById('escena');
  const sube = document.getElementById('sube');
  const cajaCoches = document.getElementById('coches');
  const brazos = sube.querySelector('.elevador__brazos');
  const columna = escena.querySelector('.elevador__columna');
  const sombra = document.getElementById('sombra');
  const nombre = document.getElementById('etiqueta-coche');
  const etiqueta = document.getElementById('etiqueta');
  const fila = document.getElementById('fila');
  const pausa = document.getElementById('pausa');

  // Columna (fija, por delante) y brazos (suben)
  const C = R2.columna, B = R2.brazos;
  Object.assign(columna.style, { width: m(C.w), height: m(C.h), left: m(EJE - C.eje), bottom: m(SUELO) });
  // sombra de contacto de la placa base (con su forma: rectángulo de la placa, difuminado)
  const base = document.createElement('div'); base.className = 'elevador__base-sombra'; base.setAttribute('aria-hidden', 'true');
  Object.assign(base.style, { width: m(C.w * 1.15), height: m(.05), left: m(EJE - C.w * .575), bottom: m(SUELO - .025) });
  escena.insertBefore(base, columna);
  // Brazos telescópicos: base (carro y brazos gruesos) fija al eje; a cada lado el tubo que sale,
  // el ojo, el vástago (se alarga si un estribo está más alto: extensor) y el taco de goma.
  const TG = R2.tacos.geo, px = v => v / TG.pxm;
  const ALTO_TACO = px(TG.H - 265);                    // de la base del brazo a la cara del taco
  const baseIzq = EJE - B.eje + px(TG.base[0]), baseDer = EJE - B.eje + px(TG.base[1]);
  Object.assign(brazos.style, { left: '0', width: '100%', height: m(px(TG.H)) });
  const pieza = (n, z) => { const i = new Image(); i.src = `img/r2/brazo-${n}.webp`; i.alt = ''; i.className = 'brazo-pieza'; i.style.zIndex = z; brazos.appendChild(i); return i; };
  const pz = { base: pieza('base', 2) };
  ['izq', 'der'].forEach(l => { pz['tubo-' + l] = pieza('tubo-' + l, 1); pz['ojo-' + l] = pieza('ojo-' + l, 3); pz['vastago-' + l] = pieza('vastago-' + l, 3); pz['taco-' + l] = pieza('taco-' + l, 4); });
  const caja = (el, left, bottom, w, h) => Object.assign(el.style, { left: m(left), bottom: m(bottom), width: m(Math.max(0, w)), height: m(h) });
  caja(pz.base, baseIzq, 0, baseDer - baseIzq, px(TG.H));
  // geometría de cada coche: puntos de elevación (m desde el morro) y altura del estribo sobre el suelo
  const GEO = {};
  function geo(c) {
    if (GEO[c.id]) return GEO[c.id];
    const [[xf, hf], [xr, hr]] = R2.tacos.coches[c.id];
    const hmin = Math.min(hf, hr), semi = (xr - xf) / 2;
    const a0 = hmin - ALTO_TACO;                          // a qué altura de los brazos tocan los tacos con el coche en el suelo
    return (GEO[c.id] = { izq: EJE - semi, der: EJE + semi, ext: [hf - hmin, hr - hmin], left: EJE - (xf + xr) / 2,
      sube: ARRIBA - hmin, brazosReposo: Math.min(0, a0), a0, brazosArriba: ARRIBA - ALTO_TACO });
  }
  let brazosActual = null;                               // geometría que tienen ahora los brazos (para interpolar)
  function ponBrazos(c) { brazosEn(geo(c)); }
  function brazosEn(g) {
    brazosActual = { izq: g.izq, der: g.der, ext: [...g.ext], brazosReposo: g.brazosReposo };
    [['izq', g.izq, g.ext[0], 1], ['der', g.der, g.ext[1], -1]].forEach(([l, x, ext, s]) => {
      const x0 = s > 0 ? x - px(32) : x + px(32) - px(64);           // caja del taco (64 px de ancho, centro a 32)
      caja(pz['taco-' + l], x0, px(TG.H - 282) + ext, px(64), px(17));
      caja(pz['vastago-' + l], s > 0 ? x0 + px(19) : x0 + px(64) - px(45), px(TG.H - 303), px(26), px(21) + ext);
      const ojo0 = s > 0 ? x0 : x0 + px(64) - px(50);
      caja(pz['ojo-' + l], ojo0, 0, px(50), px(TG.H - 303));
      if (s > 0) caja(pz['tubo-' + l], ojo0 + px(50) - .01, 0, baseIzq + .03 - (ojo0 + px(50) - .01), px(TG.H - 300));
      else caja(pz['tubo-' + l], baseDer - .03, 0, ojo0 + .01 - (baseDer - .03), px(TG.H - 300));
    });
    brazos.style.bottom = m(SUELO + g.brazosReposo);
  }
  // alturas en un instante: p = recorrido de los brazos (0 abajo, 1 arriba)
  function alturas(c, p) {
    const g = geo(c), recorrido = g.brazosArriba - g.brazosReposo;
    const a = p * recorrido;                                   // lo que han subido los brazos
    const coche = Math.max(0, a + g.brazosReposo - g.a0);      // el coche sube cuando los tacos lo tocan
    return { brazos: a, coche };
  }
  const tr0 = h => `translate3d(0, calc(var(--m) * ${(-h).toFixed(4)}), 0)`;
  function pon(cap, p, extra = 0) { const h = alturas(cap.c, p); brazos.style.transform = tr0(h.brazos + extra); cap.im.style.transform = tr0(h.coche + extra); }
  const anima = (ms, fn, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) => new Promise(res => {
    const t0 = performance.now();
    const paso = now => { const t = Math.min(1, (now - t0) / ms); fn(ease(t), t); t < 1 ? requestAnimationFrame(paso) : res(); };
    requestAnimationFrame(paso);
  });

  // Coches: misma escala para todos (ancho = largo real). Cada coche: carrocería con el paso de
  // rueda pintado por dentro + dos ruedas enteras (disco centrado en el buje) que giran al rodar.
  const RUEDAS = R2.ruedas || {};
  const capas = {};
  COCHES.forEach(c => {
    const d = R2.coches[c.id];
    const caja = document.createElement('div');
    caja.className = 'elevador__coche';
    const alto = c.largo * d.px[1] / d.px[0];
    // carrocería con el paso de rueda pintado por dentro (oscuro), rueda entera que gira y pinzas fijas encima
    caja.innerHTML = `<img class="elevador__carroceria" src="img/r2/${c.id}-carro.webp" width="${d.px[0]}" height="${d.px[1]}" alt="" decoding="async">`;
    const ruedas = (RUEDAS[c.id] || []).map(([cx, cy, r, bx, pinza], n) => {
      const caja2 = { left: `${bx[0] * 100}%`, top: `${bx[1] * 100}%`, width: `${bx[2] * 100}%`, height: `${bx[3] * 100}%` };
      // detrás de la rueda, el interior oscuro del paso de rueda (nunca asoma fondo)
      const paso = document.createElement('div'); paso.className = 'elevador__paso';
      const asp = d.px[0] / d.px[1];
      Object.assign(paso.style, { left: `${(cx - r * 1.04) * 100}%`, top: `${(cy - r * 1.04 * asp) * 100}%`, width: `${r * 2.08 * 100}%`, height: `${r * 2.08 * asp * 100}%` });
      caja.appendChild(paso);
      const el = document.createElement('img');
      el.className = 'elevador__rueda'; el.alt = ''; el.src = `img/r2/${c.id}-rueda${n}.webp`; el.decoding = 'async';
      // giro sobre el centro exacto del buje dentro de su caja
      Object.assign(el.style, caja2, { transformOrigin: `${((cx - bx[0]) / bx[2] * 100).toFixed(3)}% ${((cy - bx[1]) / bx[3] * 100).toFixed(3)}%` });
      caja.appendChild(el);
      if (pinza) { const p = document.createElement('img'); p.className = 'elevador__pinza'; p.alt = ''; p.src = `img/r2/${c.id}-pinza${n}.webp`; Object.assign(p.style, caja2); caja.appendChild(p); }
      return { el, radio: r * c.largo };                   // radio del neumático en metros
    });
    const cuerpo = caja.querySelector('.elevador__carroceria');
    Object.assign(caja.style, { width: m(c.largo), height: m(alto), left: m(geo(c).left), bottom: m(SUELO), opacity: 0 });
    cajaCoches.appendChild(caja);
    capas[c.id] = { im: caja, c, alto, ruedas, cuerpo };
  });

  // Fila de espera
  const huecos = COCHES.map((c, i) => {
    const d = R2.coches[c.id];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hueco'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    b.tabIndex = i ? -1 : 0;
    b.innerHTML = `<span class="hueco__coche"><img src="img/r2/${c.id}-mini.webp" alt="" width="${d.mini[0]}" height="${d.mini[1]}" style="width:calc(var(--pm) * ${c.largo});"></span><span class="hueco__nombre">${c.corto || c.nombre}</span>`;
    b.addEventListener('click', () => { interaccion(); elige(i, true); eligeTu(i); });
    fila.appendChild(b);
    return b;
  });
  // Cinta infinita: la fila se duplica (copia oculta a lectores y al teclado) y se desplaza despacio
  const pista = document.createElement('div'); pista.className = 'espera__pista';
  huecos.forEach(b => pista.appendChild(b));
  const copias = huecos.map((b, i) => {
    const c = b.cloneNode(true); c.removeAttribute('role'); c.removeAttribute('aria-checked'); c.tabIndex = -1;
    c.setAttribute('aria-hidden', 'true'); c.classList.add('hueco--copia');
    c.addEventListener('click', () => { if (arrastrado) return; interaccion(); elige(i, true); eligeTu(i); });
    pista.appendChild(c); return c;
  });
  fila.appendChild(pista);
  let desp = 0, pausada = false, ultimo = 0, arrastrado = false, x0 = null, desp0 = 0, reanuda = null;
  const VEL = 24;  // px/s
  const medio = () => pista.scrollWidth / 2;
  const pinta = () => { const w = medio(); if (w) { desp = ((desp % w) + w) % w; } pista.style.transform = `translate3d(${-desp}px,0,0)`; unaMarcada(); };
  // la cinta repite la fila: de las dos tarjetas del coche elegido solo se marca la que queda más dentro de la vista
  function unaMarcada() {
    let i = 0; try { i = actual; } catch (e) { return; } const o = huecos[i], c = copias[i]; if (!o || !c) return;
    const centro = fila.clientWidth / 2, d = b => Math.abs(b.offsetLeft - desp + b.offsetWidth / 2 - centro);
    const copiaGana = d(c) < d(o);
    o.classList.toggle('apagada', copiaGana); c.classList.toggle('apagada', !copiaGana);
  }
  // arranca con la primera tarjeta ya fuera del degradado del borde izquierdo (la cinta es continua: a su izquierda asoma el final de la copia)
  if (!reducido) desp = -Math.round(fila.clientWidth * .075 + 8);
  function paso(t) {
    if (!reducido && !pausada && !document.hidden && ultimo) desp += VEL * (t - ultimo) / 1000;
    ultimo = t; pinta(); requestAnimationFrame(paso);
  }
  if (!reducido) {
    requestAnimationFrame(paso);
    const pon = v => { pausada = v; };
    fila.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pon(true); });
    fila.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') pon(false); });
    fila.addEventListener('focusin', e => { pon(true); const b = e.target.closest('.hueco'); if (b) { const r = b.offsetLeft - desp; if (r < 0 || r + b.offsetWidth > fila.clientWidth) { desp = b.offsetLeft - 24; pinta(); } } });
    fila.addEventListener('focusout', () => pon(false));
    // arrastre (móvil y ratón)
    fila.addEventListener('pointerdown', e => { x0 = e.clientX; desp0 = desp; arrastrado = false; pon(true); clearTimeout(reanuda); });
    addEventListener('pointermove', e => { if (x0 === null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 6) arrastrado = true; if (arrastrado) { desp = desp0 - dx; pinta(); } });
    addEventListener('pointerup', e => { if (x0 === null) return; x0 = null; if (e.pointerType !== 'mouse') reanuda = setTimeout(() => pon(false), 2500); setTimeout(() => { arrastrado = false; }, 0); });
  }
  huecos.forEach(b => b.addEventListener('click', e => { if (arrastrado) { e.stopImmediatePropagation(); } }, true));

  fila.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!k) return;
    e.preventDefault(); interaccion();
    const n = (actual + k + COCHES.length) % COCHES.length;
    elige(n, true); eligeTu(n); huecos[n].focus();
  });

  // el cliente ha tocado un coche: eso sí cuenta como su elección
  const eligeTu = i => dispatchEvent(new CustomEvent('elevador:elegido', { detail: COCHES[i].id }));

  // Estado
  let actual = 0, hechoAlgo = false;
  const MS_BAJA = 550, MS_RUEDA = 550, MS_SUBE = 560;


  const etq = document.getElementById('etiqueta');
  function marcaFila(i) {
    huecos.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; });
    if (typeof copias !== 'undefined') copias.forEach((b, k) => b.classList.toggle('elegida', k === i));
  }
  function pintaSeleccion(i, conEtiqueta = true) {
    dispatchEvent(new CustomEvent('elevador:coche', { detail: COCHES[i].id }));
    if (conEtiqueta) marcaFila(i);
    const c = COCHES[i];
    if (conEtiqueta) nombre.textContent = c.nombre;
    escena.setAttribute('aria-label', `Un ${c.nombre} subido en nuestro elevador`.replace('Un Nuestro', 'Nuestro'));
    const h = huecos[i]; // con movimiento reducido la tira es un scroll normal: que se vea la elegida
    if (reducido && fila.scrollWidth > fila.clientWidth) fila.scrollTo({ left: h.offsetLeft - fila.clientWidth / 2 + h.offsetWidth / 2 });
  }

  // Coloca sin animar: coche i arriba
  function fija(i) {
    const { c, im } = capas[COCHES[i].id];
    Object.values(capas).forEach(o => { o.im.getAnimations().forEach(a => a.cancel()); o.im.style.opacity = 0; o.im.style.transform = ''; });
    im.style.opacity = 1;
    sube.style.transform = '';
    ponBrazos(c); pon(capas[c.id], 1);
    ponSombra(c); sombra.style.opacity = ALTA.o; sombra.style.filter = ALTA.f;
    pintaSeleccion(i);
  }

  // Sombra de contacto: la silueta del propio coche, aplastada contra el suelo
  const BAJA = { o: .75, f: 'blur(2px)' }, ALTA = { o: .4, f: 'blur(9px)' };
  function ponSombra(c) {
    sombra.firstElementChild.src = `img/r2/${c.id}-700.webp`;
    Object.assign(sombra.style, { width: m(c.largo * .96), height: m(capas[c.id].alto), left: m(geo(c).left + c.largo * .02), bottom: m(SUELO - .05) });
  }
  const tr = h => `translate3d(0, calc(var(--m) * ${(-h).toFixed(3)}), 0)`;
  const espera = a => a.finished.catch(() => {});

  /* Máquina de estados única: «objetivo» es el coche que se quiere arriba; un solo bucle (corre)
     hace las transiciones de una en una hasta alcanzarlo, y un solo temporizador (reloj) programa
     el pase automático, siempre cancelado antes de reprogramar. */
  let objetivo = 0, corriendo = false;
  const traza = { cambios: [], activos: 0, maxActivos: 0, fase: 'quieto', fases: [] };
  function elige(i, manual = false) {
    objetivo = i; para();
    if (manual) marcaFila(i);
    if (!corriendo) corre();
  }
  async function corre() {
    corriendo = true;
    while (objetivo !== actual) {
      traza.activos++; traza.maxActivos = Math.max(traza.maxActivos, traza.activos); traza.cambios.push(performance.now());
      try { await transicion(objetivo); } finally { traza.activos--; }
    }
    corriendo = false; programa();
  }
  async function transicion(i) {
    const viejo = capas[COCHES[actual].id], nuevo = capas[COCHES[i].id];
    actual = i; pintaSeleccion(i, reducido);
    if (reducido) {   // sin subir ni bajar: fundido

      ponBrazos(nuevo.c); pon(nuevo, 1); viejo.im.style.transform = tr0(alturas(viejo.c, 1).coche);
      ponSombra(nuevo.c);
      await Promise.all([
        espera(viejo.im.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' })),
        espera(nuevo.im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'forwards' })),
      ]);
      viejo.im.style.opacity = 0; nuevo.im.style.opacity = 1;
      viejo.im.getAnimations().forEach(a => a.cancel()); nuevo.im.getAnimations().forEach(a => a.cancel());
      return;
    }
    // 1 · baja: el coche se posa en el suelo y los brazos siguen hasta abajo del todo
    const opB = { duration: MS_BAJA, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' };
    sombra.animate([{ opacity: ALTA.o, filter: ALTA.f }, { opacity: BAJA.o, filter: BAJA.f }], opB);
    traza.fase = 'baja'; traza.fases.push(['baja', performance.now()]);
    await anima(MS_BAJA, p => pon(viejo, 1 - p));
    // asiento de suspensión al posarse (2–3 px)
    await espera(viejo.cuerpo.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(calc(var(--m) * .02))' }, { transform: 'translateY(0)' }], { duration: 150, easing: 'ease-out' }));
    // 2 · sale rodando hacia delante (el morro mira a la izquierda) y 3 · entra el siguiente desde atrás
    sombra.getAnimations().forEach(a => a.cancel()); sombra.style.opacity = BAJA.o; sombra.style.filter = BAJA.f;
 const fuera = -(geo(viejo.c).left + viejo.c.largo + .3);                  // hasta salir por la izquierda
    const dentro = ANCHO - geo(nuevo.c).left + .3;            // desde fuera, por la derecha
    const tx = x => `translate3d(calc(var(--m) * ${x.toFixed(3)}), 0, 0)`;
    const gira = (ruedas, desde, hasta, op) => ruedas.map(r => espera(r.el.animate(
      [{ transform: `rotate(${(desde / r.radio * 180 / Math.PI).toFixed(1)}deg)` }, { transform: `rotate(${(hasta / r.radio * 180 / Math.PI).toFixed(1)}deg)` }], op)));
    const opSal = { duration: MS_RUEDA, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' };
    etq.animate([{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(-24px)' }], { duration: MS_RUEDA * .6, easing: 'ease-in', fill: 'forwards' });
    traza.fase = 'sale'; traza.fases.push(['sale', performance.now()]);
    await Promise.all([
      espera(viejo.im.animate([{ transform: tx(0) }, { transform: tx(fuera) }], opSal)),
      espera(sombra.animate([{ transform: tx(0) }, { transform: tx(fuera) }], opSal)),
      ...gira(viejo.ruedas, 0, fuera, opSal),
      espera(viejo.cuerpo.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(1.3deg)', offset: .4 }, { transform: 'rotate(.7deg)' }], { duration: MS_RUEDA, easing: 'ease-out' })),
    ]);
    viejo.im.getAnimations().forEach(a => a.cancel()); viejo.cuerpo.getAnimations().forEach(a => a.cancel()); viejo.ruedas.forEach(r => r.el.getAnimations().forEach(a => a.cancel()));
    viejo.im.style.opacity = 0; viejo.im.style.transform = '';
    traza.fase = 'entra'; traza.fases.push(['entra', performance.now()]);
    sombra.getAnimations().forEach(a => a.cancel()); ponSombra(nuevo.c);
    nuevo.im.style.opacity = 1;
    const opEnt = { duration: MS_RUEDA, easing: 'cubic-bezier(.15,.55,.35,1)', fill: 'forwards' };
    await Promise.all([
      espera(nuevo.im.animate([{ transform: tx(dentro) }, { transform: tx(0) }], opEnt)),
      espera(sombra.animate([{ transform: tx(dentro) }, { transform: tx(0) }], opEnt)),
      ...gira(nuevo.ruedas, dentro, 0, opEnt),
      espera(nuevo.cuerpo.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(0deg)', offset: .45 }, { transform: 'rotate(-1.4deg)', offset: .9 }, { transform: 'rotate(0deg)' }], { duration: MS_RUEDA + 160, easing: 'ease-in-out' })),
    ]);
    nuevo.ruedas.forEach(r => r.el.getAnimations().forEach(a => a.cancel())); nuevo.cuerpo.getAnimations().forEach(a => a.cancel());
    // el coche ya está parado en el suelo: los brazos se deslizan (≈450 ms) hasta sus puntos de elevación
    nuevo.im.getAnimations().forEach(a => a.cancel()); nuevo.im.style.transform = tr0(0);
    traza.fase = 'brazos'; traza.fases.push(['brazos', performance.now()]);
    const de = brazosActual || geo(nuevo.c), a = geo(nuevo.c), mez = (x, y, t) => x + (y - x) * t;
    await anima(450, t => brazosEn({ izq: mez(de.izq, a.izq, t), der: mez(de.der, a.der, t), ext: [mez(de.ext[0], a.ext[0], t), mez(de.ext[1], a.ext[1], t)], brazosReposo: mez(de.brazosReposo, a.brazosReposo, t) }),
      t => 1 - Math.pow(1 - t, 3));
    ponBrazos(nuevo.c); pon(nuevo, 0);
    nombre.textContent = COCHES[actual].nombre; if (objetivo === actual) marcaFila(actual);
    etq.getAnimations().forEach(a => a.cancel());
    etq.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
    sombra.getAnimations().forEach(a => a.cancel()); sombra.style.transform = '';
    // 3 · sube, con el pequeño asiento del seguro al final
    const asiento = 0.02;
    traza.fase = 'sube'; traza.fases.push(['sube', performance.now()]);
    sombra.animate([{ opacity: BAJA.o, filter: BAJA.f }, { opacity: ALTA.o, filter: ALTA.f }], { duration: MS_SUBE, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
    await anima(MS_SUBE, p => pon(nuevo, p, asiento * Math.sin(Math.min(1, p) * Math.PI / 2) ** 8));
    await anima(120, p => pon(nuevo, 1, asiento * (1 - p)), t => 1 - (1 - t) * (1 - t));
    nuevo.im.style.opacity = 1; pon(nuevo, 1);
    traza.fase = 'quieto'; traza.fases.push(['quieto', performance.now()]);
    sombra.getAnimations().forEach(a => a.cancel()); sombra.style.opacity = ALTA.o; sombra.style.filter = ALTA.f;
  }

  // Pase automático: cambia solo hasta que alguien toque
  let parado = reducido, reloj = null, visible = true;
  const QUIETO = 1800;   // arriba, quieto; el cambio dura ~2,5 s → ciclo de ~4,3 s
  const pintaPausa = () => { pausa.setAttribute('aria-pressed', parado); pausa.setAttribute('aria-label', parado ? 'Seguir cambiando de coche solo' : 'Parar el cambio automático de coche'); };
  const para = () => { clearTimeout(reloj); reloj = null; };
  const programa = () => { para(); if (parado || !visible || document.hidden || corriendo) return; reloj = setTimeout(() => { reloj = null; elige((actual + 1) % COCHES.length); }, QUIETO); };
  function interaccion() { etiqueta.setAttribute('aria-live', 'polite'); if (!hechoAlgo) { hechoAlgo = true; parado = true; pintaPausa(); para(); } }
  pausa.addEventListener('click', () => { hechoAlgo = true; parado = !parado; pintaPausa(); programa(); });
  const elev = document.getElementById('elevador');
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; visible ? programa() : para(); }), { threshold: .35 }).observe(escena);
  document.addEventListener('visibilitychange', () => document.hidden ? para() : programa());

  // Arranque: el primer coche arriba; si se mueve, entra subiendo desde el suelo
  pintaPausa();
  const pide = new URLSearchParams(location.search).get('coche');
  const ini = Math.max(0, COCHES.findIndex(c => c.id === pide));
  actual = objetivo = ini; fija(ini);
  window.__elevador = { elige, COCHES, traza, get actual() { return actual; }, get corriendo() { return corriendo; }, get reloj() { return reloj; }, esperado: id => { const c = COCHES.find(x => x.id === id); return geo(c).sube; } };
})();
