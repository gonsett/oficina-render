// Plantilla de la línea (11/12): lo que se hizo a mano en los dos reels vara aprobados el 11/12,
// vuelto piezas. Todo cuelga de UN timeline pausado y es determinista (azar con semilla), así se puede hornear por partes.
//   var L = Linea(tl, root, { dur: 34 });                  // { dur, apertura: false } = gancho desde el cuadro 0, sin fundido de entrada
//   L.titulos([[170, ['Treinta y ocho', '<em>esperando.</em>'], 0.2, 1.8], ...]);   // dos pesos: el <em> va en 500
//   L.micros([['MIÉRCOLES 23', 'BARBERÍA', 0.1, 4.2], ...]);                          // rótulos con la regla fina
//   L.fuga(4.2); L.destello(980, 4.2); L.estallido(540, 1100, 18.6, 40, 7);          // luz en los cortes, chispas en el clímax
// El acento (un solo color) es var(--acento) de la marca: <em class="acento">.
(function () {
  function azar(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  window.Linea = function (tl, root, o) {
    o = o || {};
    var DUR = o.dur;
    function el(tag, cls, padre, css, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (css) e.style.cssText = css; if (html != null) e.innerHTML = html; (padre || root).appendChild(e); return e; }
    function capa(id, html) { var c = el('div', 'capa', root, '', html); c.id = id; return c; }

    // Capas de luz y acabado, siempre por encima de la escena.
    var regla = el('div', ''); regla.id = 'regla';
    var flares = capa('flares'), chispas = capa('chispas');
    capa('fuga', '<i></i>'); capa('paso'); capa('vin');
    var grano = el('div', ''); grano.id = 'grano';
    capa('negro');

    // Entrada desenfocada (expo.out .5 s) y salida corta: la firma de la vara.
    function entra(e, t) { tl.fromTo(e, { opacity: 0, y: 56, scale: 1.06, filter: 'blur(16px)', transformOrigin: '0% 100%' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: .5, ease: 'expo.out', immediateRender: false }, t); }
    function sale(e, t) { tl.to(e, { opacity: 0, y: -18, filter: 'blur(10px)', duration: .14, ease: 'power2.in' }, t); }
    // Destello horizontal en un corte (y en px). acento=true lo tiñe con el color de la marca.
    function destello(y, t, f, acento) {
      var d = el('div', 'flare' + (acento ? ' acento' : ''), flares, 'top:' + y + 'px');
      tl.fromTo(d, { opacity: 0, scaleX: .2 }, { opacity: f || 1, scaleX: 1, duration: .08, ease: 'power2.out', immediateRender: false }, t);
      tl.to(d, { opacity: 0, scaleX: 1.3, duration: .6, ease: 'power2.out' }, t + .08);
    }
    // Fuga de luz cálida que cruza el cuadro en el corte.
    function fuga(t) {
      tl.fromTo('#fuga', { opacity: 0 }, { opacity: 1, duration: .12, ease: 'power2.out', immediateRender: false }, t);
      tl.fromTo('#fuga i', { x: 0 }, { x: 2900, duration: .7, ease: 'power2.inOut', immediateRender: false }, t);
      tl.to('#fuga', { opacity: 0, duration: .25 }, t + .45);
    }
    // Golpe de luz blanca suave (paso de escena).
    function paso(t, f) { tl.fromTo('#paso', { opacity: f || .5 }, { opacity: 0, duration: .45, ease: 'power2.out', immediateRender: false }, t); }
    // Ráfaga radial de chispas (clímax). Semilla fija: mismo cuadro siempre.
    function estallido(cx, cy, t, n, seed) {
      var r = azar(seed || 1);
      for (var k = 0; k < n; k++) {
        var a = r() * Math.PI * 2, d = 160 + r() * 520, w = 20 + r() * 60, c = el('div', 'chispa', chispas, 'width:' + w + 'px;height:' + (1.5 + r() * 2) + 'px');
        var t0 = t + r() * .08;
        tl.set(c, { x: cx, y: cy, rotation: a * 180 / Math.PI, opacity: 0 }, 0);
        tl.set(c, { opacity: 1 }, t0);
        tl.to(c, { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d + 60, opacity: 0, scaleX: .2, duration: .9 + r() * .7, ease: 'expo.out' }, t0);
      }
    }
    // Temblor seco (impacto).
    function golpe(sel, t, a) {
      a = a || 7;
      tl.to(sel, { x: a, y: -a * .4, duration: .035, ease: 'none' }, t);
      tl.to(sel, { x: -a * .55, y: a * .25, duration: .05, ease: 'none' }, t + .035);
      tl.to(sel, { x: 0, y: 0, duration: .12, ease: 'power2.out' }, t + .085);
    }
    // Rótulos micro con la regla fina: [izquierda, derecha, desde, hasta].
    function micros(lista) {
      tl.fromTo(regla, { scaleX: .35 }, { scaleX: 1, duration: .8, ease: 'expo.out', immediateRender: true }, 0);
      lista.forEach(function (m) {
        var a = el('div', 'micro izq', root, '', m[0]), b = el('div', 'micro der', root, '', m[1]);
        tl.fromTo([a, b], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out', immediateRender: false }, m[2]);
        if (m[3] < DUR) tl.to([a, b], { opacity: 0, duration: .1 }, m[3] - .1);
      });
    }
    // Títulos en dos pesos: [tamaño px, [líneas], desde, hasta, top opcional]. Cada línea entra .14 s después de la anterior.
    function titulos(lista) {
      return lista.map(function (T) {
        var e = el('div', 'titular', root, 'font-size:' + T[0] + 'px' + (T[4] != null ? ';top:' + T[4] + 'px' : ''), T[1].map(function (l) { return '<span>' + l + '</span>'; }).join(''));
        var sp = e.querySelectorAll('span');
        sp.forEach(function (s, k) { entra(s, T[2] + k * .14); });
        if (T[3] < DUR) sale(sp, T[3] - .1);
        return e;
      });
    }
    // Apertura desde negro, cierre a negro y grano vivo (15 cuadros por segundo de textura).
    // 24/12 causa 29: { apertura: false } arranca sin fundido (gancho desde el cuadro 0) con un set del timeline, que el render respeta.
    // Nunca matar tweens ni tocar #negro.style a mano: la vista previa lo muestra bien y el render sale negro entero.
    if (o.apertura === false) tl.set('#negro', { opacity: 0 }, 0);
    else tl.fromTo('#negro', { opacity: 1 }, { opacity: 0, duration: .35, ease: 'power2.out', immediateRender: true }, 0);
    tl.to('#negro', { opacity: 1, duration: .28, ease: 'power2.in' }, DUR - .3);
    var rg = azar(99);
    for (var t = 0; t < DUR; t += 1 / 15) tl.set(grano, { x: (rg() - .5) * 240, y: (rg() - .5) * 240 }, t);

    return { el: el, azar: azar, entra: entra, sale: sale, destello: destello, fuga: fuga, paso: paso, estallido: estallido, golpe: golpe, micros: micros, titulos: titulos };
  };
})();
