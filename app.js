/* Motorpasion3c · cabecera, «¿Qué le pasa al coche?» y «abierto ahora» */
(() => {
  /* ---------- Cabecera y barra móvil ---------- */
  const cab = document.querySelector('.cabecera');
  const barra = document.querySelector('.barra-movil');
  const herramienta = document.getElementById('que-le-pasa');
  function pinta() {
    cab.classList.toggle('con-borde', scrollY > 8);
    const r = herramienta.getBoundingClientRect();
    const enHerramienta = r.top < innerHeight && r.bottom > 0;
    barra.classList.toggle('visible', scrollY > 520 && !enHerramienta);
  }
  addEventListener('scroll', pinta, { passive: true }); pinta();

  /* ---------- 2 · ¿Qué le pasa al coche? ---------- */
  const WHATSAPP = '34680671153';   // oficina (Rosa): a confirmar que tiene WhatsApp
  const $ = id => document.getElementById(id);
  const f = $('formulario');
  const campoOtro = $('campo-otro');
  const txt = $('mensaje'), rehacer = $('rehacer'), wa = $('whatsapp'), aviso = $('aviso');
  const tCoche = $('ticket-coche'), tSint = $('ticket-sintomas');
  const campoDia = $('campo-dia'), avisoDia = $('aviso-dia');
  const MARCAS = window.MARCAS || {};
  const OTRO = '__otro';

  /* Combobox propio: al abrir se ve SIEMPRE la lista completa, con lo elegido marcado;
     se puede buscar escribiendo y cambiar sin borrar nada. */
  function combo(raiz, { vacio, alElegir }) {
    const boton = raiz.querySelector('.combo__boton'), valorEl = raiz.querySelector('.combo__valor');
    const panel = raiz.querySelector('.combo__panel'), buscar = raiz.querySelector('.combo__buscar'), ul = raiz.querySelector('.combo__lista');
    let items = [], valor = '', activo = -1;
    const norm = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    function pinta(filtro = '') {
      ul.innerHTML = ''; const q = norm(filtro.trim());
      let n = 0;
      items.forEach(it => {
        if (it.grupo) { if (!q) { const li = document.createElement('li'); li.className = 'combo__grupo'; li.setAttribute('role', 'presentation'); li.textContent = it.grupo; ul.appendChild(li); } return; }
        if (q && it.valor !== OTRO && !norm(it.texto).includes(q)) return;
        if (q && it.dup) return;
        const li = document.createElement('li');
        li.id = `${ul.id}-${n++}`; li.setAttribute('role', 'option'); li.dataset.valor = it.valor; li.textContent = it.texto;
        li.setAttribute('aria-selected', it.valor === valor && valor !== '');
        if (it.valor === OTRO) li.classList.add('combo__otro');
        li.addEventListener('pointerdown', e => e.preventDefault());
        li.addEventListener('click', () => elige(it.valor));
        ul.appendChild(li);
      });
      if (!ul.querySelector('[role=option]')) { const li = document.createElement('li'); li.className = 'combo__nada'; li.textContent = 'No está en la lista: elige «Otro» y escríbelo.'; ul.appendChild(li); }
    }
    const opciones = () => [...ul.querySelectorAll('[role=option]')];
    function marca(i) {
      const o = opciones(); o.forEach(x => x.classList.remove('activo'));
      activo = Math.max(0, Math.min(i, o.length - 1)); const el = o[activo];
      if (!el) return; el.classList.add('activo'); buscar.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' });
    }
    function abre() {
      if (boton.disabled) return;
      document.querySelectorAll('.combo.abierto').forEach(c => c !== raiz && c.cerrar && c.cerrar());
      raiz.classList.add('abierto'); panel.hidden = false; boton.setAttribute('aria-expanded', 'true');
      buscar.value = ''; pinta();
      const sel = opciones().findIndex(o => o.dataset.valor === valor);
      marca(sel >= 0 ? sel : 0);
      const o = opciones()[sel]; if (o) ul.scrollTop = o.offsetTop - ul.clientHeight / 2 + o.offsetHeight / 2;
      buscar.focus({ preventScroll: true });
    }
    function cierra(foco) { raiz.classList.remove('abierto'); panel.hidden = true; boton.setAttribute('aria-expanded', 'false'); if (foco) boton.focus(); }
    raiz.cerrar = () => cierra(false);
    function elige(v) {
      valor = v; const it = items.find(i => i.valor === v && !i.grupo);
      valorEl.textContent = it ? it.texto : vacio; raiz.classList.toggle('lleno', !!it);
      cierra(true); alElegir(v);
    }
    boton.addEventListener('click', () => raiz.classList.contains('abierto') ? cierra(true) : abre());
    boton.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abre(); } });
    buscar.addEventListener('input', () => { pinta(buscar.value); marca(0); });
    buscar.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); marca(activo + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); marca(activo - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); const o = opciones()[activo]; if (o) elige(o.dataset.valor); }
      else if (e.key === 'Escape') { e.preventDefault(); cierra(true); }
      else if (e.key === 'Tab') cierra(false);
    });
    document.addEventListener('pointerdown', e => { if (!raiz.contains(e.target)) cierra(false); });
    return {
      pon(lista, v = '') { items = lista; valor = items.some(i => i.valor === v && !i.grupo) ? v : ''; const it = items.find(i => i.valor === valor && !i.grupo); valorEl.textContent = it ? it.texto : vacio; raiz.classList.toggle('lleno', !!it); },
      get valor() { return valor; },
      fija(v) { valor = v; const it = items.find(i => i.valor === v && !i.grupo); valorEl.textContent = it ? it.texto : vacio; raiz.classList.toggle('lleno', !!it); },
      activo(si, texto) { boton.disabled = !si; if (texto) valorEl.textContent = texto; },
      abre,
    };
  }

  const habituales = (window.MARCAS_HABITUALES || []).filter(m => MARCAS[m]);
  const todas = Object.keys(MARCAS).sort((a, b) => a.localeCompare(b, 'es'));
  let cocheTuyo = false;
  const cMarca = combo($('combo-marca'), { vacio: 'Elige la marca', alElegir: m => {
    cocheTuyo = true;
    const antes = cModelo.valor;
    rellenaModelos(antes);
    actualiza();
    if (m && m !== OTRO && !cModelo.valor) setTimeout(() => cModelo.abre(), 60);   // sigue con el modelo
  } });
  const cModelo = combo($('combo-modelo'), { vacio: 'Elige el modelo', alElegir: v => {
    cocheTuyo = true;
    campoOtro.hidden = v !== OTRO; if (v === OTRO) f.otro.focus();
    actualiza();
  } });
  cMarca.pon([{ grupo: 'Las más habituales' }, ...habituales.map(m => ({ valor: m, texto: m })), { grupo: 'Todas las marcas' }, ...todas.map(m => ({ valor: m, texto: m, dup: habituales.includes(m) })), { valor: OTRO, texto: 'Otra marca…' }]);

  // Cambiar de marca no borra nada: el modelo se conserva si existe en la nueva marca,
  // y lo escrito a mano se queda escrito.
  function rellenaModelos(antes = '') {
    const marca = cMarca.valor;
    if (!marca) { cModelo.pon([]); cModelo.activo(false, 'Primero, la marca'); campoOtro.hidden = true; return; }
    if (marca === OTRO) { cModelo.pon([]); cModelo.activo(false, 'Escríbelo abajo'); campoOtro.hidden = false; return; }
    const hab = ((window.MODELOS_HABITUALES || {})[marca] || []).filter(m => MARCAS[marca].includes(m));
    const orden = [...MARCAS[marca]].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
    const lista = (hab.length ? [{ grupo: 'Los más habituales' }, ...hab.map(m => ({ valor: m, texto: m })), { grupo: 'Todos los modelos' }] : [])
      .concat(orden.map(m => ({ valor: m, texto: m, dup: hab.includes(m) })), { valor: OTRO, texto: 'Otro modelo…' });
    cModelo.pon(lista, antes);
    cModelo.activo(true);
    campoOtro.hidden = cModelo.valor !== OTRO;
  }
  rellenaModelos();

  // Hasta que el cliente elija su coche, el ticket lleva el que está en el elevador de la portada
  const DE_PORTADA = { peugeot_308sw: ['Peugeot', '308 SW'], citroen_ds3: ['Citroën', 'DS3'], mercedes_vito: ['Mercedes-Benz', 'Vito'], porsche_911: ['Porsche', '911'], bmw_e46_coupe: ['BMW', 'Serie 3'], vw_touareg: ['Volkswagen', 'Touareg'], mazda_mx5: ['Mazda', 'MX-5'], volvo_s60: ['Volvo', 'S60'], mercedes_g: ['Mercedes-Benz', 'Clase G'], mercedes_sl: ['Mercedes-Benz', 'Clase SL'], bmw_rally_mp: ['BMW', 'Serie 3 Compact'] };
  // (solo como sugerencia visual: el mensaje no nombra coche hasta que el cliente lo elige)
  let sugerido = null;
  function siguePortada(id) { if (cocheTuyo || !DE_PORTADA[id]) return; sugerido = DE_PORTADA[id]; actualiza(); }
  addEventListener('elevador:coche', e => siguePortada(e.detail));
  addEventListener('elevador:elegido', e => {   // tocó un coche en la portada: ahora sí es el suyo
    const c = DE_PORTADA[e.detail]; if (!c) return;
    cocheTuyo = true; sugerido = null;
    cMarca.fija(c[0]); rellenaModelos(c[1]); cModelo.fija(c[1]); campoOtro.hidden = true;
    actualiza();
  });

  // Fechas: desde mañana
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoy = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Madrid' }));
  // festivos: nacionales y de la Comunidad de Madrid y locales de Tres Cantos (la misma lista verificada de Arco Reflejo)
  const FESTIVOS = new Set(['2026-03-21', '2026-04-02', '2026-04-03', '2026-05-01', '2026-05-02', '2026-06-24', '2026-08-15', '2026-10-12', '2026-11-02', '2026-12-07', '2026-12-08', '2026-12-25',
    '2027-01-01', '2027-01-06', '2027-03-19', '2027-03-25', '2027-03-26', '2027-05-01', '2027-08-16', '2027-10-12', '2027-11-01', '2027-12-06', '2027-12-08', '2027-12-25']);
  const abreEse = d => d.getDay() >= 1 && d.getDay() <= 5 && !FESTIVOS.has(iso(d));
  const laborable = new Date(hoy); laborable.setDate(laborable.getDate() + 1);
  while (!abreEse(laborable)) laborable.setDate(laborable.getDate() + 1);
  const esManana = (laborable - hoy) < 36e5 * 36 && laborable.getDate() !== hoy.getDate();
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const textoPrimero = esManana && laborable.getDay() === (hoy.getDay() + 1) % 7 ? 'mañana' : 'el ' + DIAS[laborable.getDay()];
  $('op-manana').textContent = textoPrimero[0].toUpperCase() + textoPrimero.slice(1);
  if (hoy.getDay() >= 5 || hoy.getDay() === 0 || (hoy.getDay() === 4 && hoy.getHours() >= 18)) $('op-semana').hidden = true;  // ya no queda semana
  f.dia.min = iso(laborable);
  const fechaBonita = v => new Date(v + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

  const limpia = s => (s || '').trim().replace(/\s+/g, ' ');
  const frase = s => { s = limpia(s); if (!s) return s; s = s[0].toUpperCase() + s.slice(1); return /[.!?…]$/.test(s) ? s : s + '.'; };
  const lista = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];

  function datos() {
    const sint = [...f.querySelectorAll('input[name=sintoma]:checked')];
    const marca = cMarca.valor === OTRO ? '' : cMarca.valor;
    const modelo = cModelo.valor === OTRO || cMarca.valor === OTRO ? limpia(f.otro.value) : cModelo.valor;
    const c = f.querySelector('input[name=cuando]:checked');
    let cuando = c ? c.value : '';
    if (cuando === 'manana') cuando = textoPrimero;
    if (cuando === 'dia') { const dd = f.dia.value ? new Date(f.dia.value + 'T12:00:00').getDay() : -1; cuando = f.dia.value && f.dia.value >= f.dia.min && dd > 0 && dd < 6 ? 'el ' + fechaBonita(f.dia.value) : ''; }
    return {
      sintomas: sint.map(i => i.value), etiquetas: sint.map(i => i.parentElement.querySelector('b').textContent),
      iconos: sint.map(i => i.parentElement.querySelector('svg').outerHTML),
      detalle: frase(f.detalle.value), marca, modelo,
      anio: (f.anio.value.match(/\d{4}/) || [''])[0], matricula: limpia(f.matricula.value).toUpperCase(),
      cuando, nombre: limpia(f.nombre.value),
    };
  }
  // los coches de la portada: si es uno de ellos, sale su recorte en el ticket
  const FOTOS = { 'Peugeot|308 SW': 'peugeot_308sw', 'Citroën|DS3': 'citroen_ds3', 'Mercedes-Benz|Vito': 'mercedes_vito', 'Mercedes-Benz|Viano': 'mercedes_vito', 'Porsche|911': 'porsche_911', 'BMW|Serie 3': 'bmw_e46_coupe', 'Volkswagen|Touareg': 'vw_touareg', 'Mazda|MX-5': 'mazda_mx5', 'Volvo|S60': 'volvo_s60', 'Mercedes-Benz|Clase G': 'mercedes_g', 'Mercedes-Benz|Clase SL': 'mercedes_sl', 'BMW|Serie 3 Compact': 'bmw_rally_mp' };
  Object.keys(FOTOS).forEach(k => FOTOS[k] = `img/r2/${FOTOS[k]}-700.webp`);
  const nombreCoche = d => limpia(`${d.marca} ${d.modelo}`);

  function escribe(d) {
    const l = ['Hola, quería pedir hueco en el taller.', ''];
    if (d.sintomas.length === 1 && !d.detalle) l.push(frase(d.sintomas[0]));
    else if (d.sintomas.length || d.detalle) { d.sintomas.forEach(x => l.push('· ' + frase(x))); if (d.detalle) l.push((d.sintomas.length ? '· ' : '') + d.detalle); }
    const coche = nombreCoche(d);
    if (coche) l.push(`Es un ${coche}${d.anio ? ' de ' + d.anio : ''}${d.matricula ? ', matrícula ' + d.matricula : ''}.`);
    else if (d.anio) l.push(`Mi coche es de ${d.anio}${d.matricula ? ', matrícula ' + d.matricula : ''}.`);
    else if (d.matricula) l.push(`Matrícula: ${d.matricula}.`);
    if (d.cuando) l.push(`Puedo traerlo ${d.cuando}.`);
    if (l.length > 2) l.push('');
    l.push('¿Cuándo os viene bien?' + (d.nombre ? `\n\nGracias,\n${d.nombre}` : ''));
    return l.join('\n');
  }

  let editado = false, base = '';
  function actualiza() {
    const d = datos();
    const coche = nombreCoche(d);
    const sug = !coche && sugerido && !cocheTuyo ? sugerido : null;
    const visto = coche || (sug ? sug.join(' ').replace('Mercedes-Benz', 'Mercedes') : '');
    
    tCoche.textContent = visto || 'Tu coche aparecerá aquí';
    tCoche.classList.toggle('lleno', !!visto);
    tCoche.classList.toggle('sugerido', !!sug);
    $('ticket-anio').hidden = !d.anio; $('ticket-anio').textContent = d.anio ? `Del ${d.anio}${d.matricula ? ' · ' + d.matricula : ''}` : '';
    const foto = FOTOS[sug ? sug.join('|') : `${d.marca}|${d.modelo}`];
    const tf = $('ticket-foto'); tf.hidden = !foto; if (foto && !tf.src.endsWith(foto)) tf.src = foto;
    tSint.innerHTML = d.etiquetas.length
      ? d.etiquetas.map((e, i) => `<li>${d.iconos[i]}${e}</li>`).join('')
      : '';
    campoDia.hidden = (f.querySelector('input[name=cuando]:checked') || {}).value !== 'dia';
    const dsem = f.dia.value && !campoDia.hidden ? new Date(f.dia.value + 'T12:00:00').getDay() : -1;
    avisoDia.textContent = dsem === 0 || dsem === 6 ? 'Ese día está cerrado: abrimos de lunes a viernes.' : dsem > 0 && FESTIVOS.has(f.dia.value) ? 'Ese día es festivo: está cerrado.' : (f.dia.value && f.dia.value < f.dia.min && !campoDia.hidden ? 'Elige un día a partir de mañana.' : '');
    const nuevo = escribe(d);
    if (!editado) txt.value = nuevo;
    else if (nuevo !== base) {
      // lo escrito a mano se conserva: se mete en el mensaje nuevo en el mismo sitio
      let i = 0; while (i < base.length && base[i] === txt.value[i]) i++;
      let j = 0; while (j < base.length - i && base[base.length - 1 - j] === txt.value[txt.value.length - 1 - j]) j++;
      const quitado = base.slice(i, base.length - j), puesto = txt.value.slice(i, txt.value.length - j);
      if (!quitado) {
        const ancla = base.slice(0, i), cola = base.slice(base.length - j);
        if (!cola) txt.value = nuevo + puesto;
        else if (!ancla) txt.value = puesto + nuevo;
        else { const k = nuevo.indexOf(cola.trimStart().slice(0, 18)); txt.value = k > 0 ? nuevo.slice(0, k) + puesto + nuevo.slice(k) : nuevo + puesto; }
        rehacer.hidden = true;
      } else rehacer.hidden = false;   // cambios de fondo: se ofrece rehacerlo
    }
    base = nuevo;
    $('resumen-coche').textContent = coche || 'Tu mensaje';
    $('resumen-mas').textContent = [d.etiquetas.length ? d.etiquetas.join(', ') : '', d.cuando ? 'lo traes ' + d.cuando : ''].filter(Boolean).join(' · ') || 'Hola, quería pedir hueco en el taller.';
    enlace();
    if (aviso.textContent && (d.sintomas.length || d.detalle)) aviso.textContent = '';
  }
  const enlace = () => { wa.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(txt.value.trim()); };
  f.addEventListener('input', actualiza);
  f.addEventListener('change', actualiza);
  f.addEventListener('submit', e => e.preventDefault());
  txt.addEventListener('input', () => { editado = true; enlace(); });
  rehacer.addEventListener('click', () => { editado = false; rehacer.hidden = true; actualiza(); txt.focus(); });

  $('copiar').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(txt.value); }
    catch { txt.select(); try { document.execCommand('copy'); } catch {} }
    b.classList.add('hecho'); b.setAttribute('aria-label', 'Mensaje copiado');
    setTimeout(() => { b.classList.remove('hecho'); b.setAttribute('aria-label', 'Copiar el mensaje'); }, 1800);
  });

  wa.addEventListener('click', e => {
    if (editado) return;
    const d = datos(), faltan = [];
    if (!d.sintomas.length && !d.detalle) faltan.push('qué le notas');

    if (faltan.length) {
      e.preventDefault();
      aviso.textContent = 'Antes de mandarlo, dinos ' + faltan.join(' y ') + '.';
      (!d.sintomas.length && !d.detalle ? f.querySelector('input[name=sintoma]') : $('combo-marca').querySelector('button')).focus();
    }
  });
  actualiza();
  if (window.__elevador) siguePortada(window.__elevador.COCHES[window.__elevador.actual].id);

  // la barra «Tu mensaje» del móvil se aparta al escribir y cuando ya se ve el ticket
  const resumen = $('resumen');
  let escribiendo = false, ticketVisible = false;
  const pintaResumen = () => resumen.classList.toggle('oculto', escribiendo || ticketVisible);
  f.addEventListener('focusin', e => { escribiendo = /INPUT|TEXTAREA/.test(e.target.tagName) && !e.target.closest('.sintoma, .opcion'); pintaResumen(); });
  f.addEventListener('focusout', () => { escribiendo = false; pintaResumen(); });
  new IntersectionObserver(es => es.forEach(e => { ticketVisible = e.isIntersecting; pintaResumen(); }), { threshold: .15 }).observe(document.querySelector('.ticket'));

  /* ---------- 5 · Abierto ahora ---------- */
  ['estado', 'estado-pie', 'estado-portada'].map($).filter(Boolean).forEach(ab => {
    const ahora = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Madrid' }));
    const dia = ahora.getDay(), h = ahora.getHours() + ahora.getMinutes() / 60;
    const cierra = !abreEse(ahora) ? 0 : dia <= 4 ? 18 : 14;
    const abierto = cierra && h >= 8 && h < cierra;
    let texto;
    if (abierto) texto = `Abierto · hasta las ${cierra}:00`;
    else if (cierra && h < 8) texto = 'Cerrado · abre hoy a las 8:00';
    else {
      const p = new Date(ahora); let s = 0;
      do { p.setDate(p.getDate() + 1); s++; } while (!abreEse(p) && s < 15);
      texto = `Cerrado · abre ${s === 1 ? 'mañana' : 'el ' + DIAS[p.getDay()] + (s > 6 ? ' ' + p.getDate() : '')} a las 8:00`;
    }
    ab.querySelector('span').textContent = texto;
    ab.classList.toggle('estado--si', !!abierto);
  });
})();
