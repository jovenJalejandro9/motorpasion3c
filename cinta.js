/* Motorpasion3c · cinta de marcas siempre llena.
   El juego de logos se repite las veces necesarias para cubrir el ancho de la cinta (también a 2560 y 3840 px)
   y la pista se desplaza exactamente el ancho de N juegos, así el bucle no da saltos.
   Con «reducir movimiento» queda quieta, centrada y llenando el ancho. */
(() => {
  const cinta = document.querySelector('.cinta');
  if (!cinta) return;
  const pista = cinta.querySelector('.cinta__pista');
  const juego = pista.querySelector('.cinta__juego');
  const quieta = matchMedia('(prefers-reduced-motion: reduce)');
  const VEL = 38; // px por segundo
  let anim = null, ultimoAncho = 0;

  function monta() {
    const ancho = cinta.clientWidth;
    const aj = juego.getBoundingClientRect().width;
    if (!aj || !ancho) return;
    ultimoAncho = ancho;
    pista.querySelectorAll('.cinta__juego[data-copia]').forEach(n => n.remove());
    if (anim) { anim.cancel(); anim = null; }
    const n = Math.ceil(ancho / aj);              // juegos que caben en el ancho visible
    const total = quieta.matches ? n + 1 : 2 * n; // en movimiento: N visibles + N de relevo
    for (let i = 1; i < total; i++) {
      const c = juego.cloneNode(true);
      c.dataset.copia = '';
      c.setAttribute('aria-hidden', 'true');
      pista.appendChild(c);
    }
    if (quieta.matches) {
      // quieta: centrada, sobresale por los dos lados
      pista.style.transform = `translateX(${-(total * aj - ancho) / 2}px)`;
      return;
    }
    pista.style.transform = '';
    const dist = n * aj;
    anim = pista.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-dist}px)` }],
      { duration: dist / VEL * 1000, iterations: Infinity, easing: 'linear' });
  }

  let t;
  addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => { if (cinta.clientWidth !== ultimoAncho) monta(); }, 150);
  });
  quieta.addEventListener('change', monta);
  cinta.addEventListener('pointerenter', () => anim && anim.pause());
  cinta.addEventListener('pointerleave', () => anim && anim.play());
  if (document.readyState === 'complete') monta(); else addEventListener('load', monta);
  monta();
})();
