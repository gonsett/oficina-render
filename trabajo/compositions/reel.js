// La cinta del aguinaldo. La cinta (lienzo.js) es la que actúa; acá van el texto, la app real y la luz.
(function () {
  var DUR = 32, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR }), el = L.el;
  function ver(e, t) { tl.set(e, { autoAlpha: 1 }, t); }
  function mover(e, a, b, t, d, ease) { b.duration = d || .5; b.ease = ease || 'expo.out'; b.immediateRender = false; tl.fromTo(e, a, b, t); }
  function aparece(e, t, d) { ver(e, t); mover(e, { opacity: 0, y: 46, filter: 'blur(14px)' }, { opacity: 1, y: 0, filter: 'blur(0px)' }, t, d || .45); }
  function chau(e, t) { tl.to(e, { autoAlpha: 0, y: -16, filter: 'blur(10px)', duration: .14, ease: 'power2.in' }, t - .14); }
  function bloque(cls, css, html, desde, hasta, padre) { var e = el('div', cls + ' oculto', padre || root, css, html); if (desde != null) aparece(e, desde); if (hasta != null) chau(e, hasta); return e; }

  function pesos(n) { return '$ ' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'); }

  // contador por columnas; en reposo solo queda visible la cifra de cada columna
  function contador(padre, texto) {
    var c = el('span', 'cont', padre), cols = [];
    texto.split('').forEach(function (ch) {
      if (/\d/.test(ch)) {
        var col = el('span', 'col', c), s = el('span', 'rollo', col, '', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<b' + (n === +ch ? '' : ' style="visibility:hidden"') + '>' + n + '</b>'; }).join(''));
        gsap.set(s, { yPercent: -10 * ch }); cols.push({ s: s, n: +ch });
      } else el('span', 'fijo ' + (ch === '.' ? 'sep' : ch === ' ' ? 'esp' : 'peso'), c, '', ch === ' ' ? '' : ch);
    });
    c.cols = cols; return c;
  }
  function rodar(c, de, a, t, d) {
    var x = de.replace(/\D/g, ''), y = a.replace(/\D/g, ''); d = d || .6;
    c.cols.forEach(function (col, i) {
      var bs = col.s.children, ini = t + i * .025;
      tl.set(bs, { visibility: 'visible' }, ini);
      mover(col.s, { yPercent: -10 * x[i] }, { yPercent: -10 * y[i] }, ini, d, 'power3.out');
      var fin = ini + d + .001;
      for (var n = 0; n < 10; n++) tl.set(bs[n], { visibility: n === +y[i] ? 'visible' : 'hidden' }, fin);
    });
  }
  // sin negro previo: la cinta está tensa en el primer cuadro
  gsap.set('#negro', { visibility: 'hidden' }); tl.set('#negro', { visibility: 'visible' }, DUR - .35);

  var lienzo = el('canvas', '', root); lienzo.id = 'lienzo'; lienzo.width = 1080; lienzo.height = 1920;

  L.micros([['CAUDAL', 'DICIEMBRE · AGUINALDO', 0, 15.4], ['CAUDAL · PRESUPUESTO', 'DATOS DE EJEMPLO', 15.45, 21.5], ['CAUDAL · GASTOS', 'DATOS DE EJEMPLO', 21.55, 24.6], ['CAUDAL · METAS', 'DATOS DE EJEMPLO', 24.65, 29.1], ['CAUDAL', 'DICIEMBRE', 29.15, DUR]]);
  gsap.set('.micro', { opacity: 0 }); tl.set([document.querySelectorAll('.micro')[0], document.querySelectorAll('.micro')[1]], { opacity: 1, y: 0 }, 0.001);

  // ---------- 1 · gancho (0–2,2) ----------
  var g = el('div', 'gancho', root, 'top:400px', '<span>¿Cuánto te</span><span>queda el</span><span class="m">2 de enero?</span>');
  gsap.set(g, { autoAlpha: 1 });
  mover(g, { scale: 1.045 }, { scale: 1 }, 0, 1.6);
  tl.to(g, { autoAlpha: 0, y: -40, filter: 'blur(12px)', duration: .16 }, 2.04);
  L.golpe('#lienzo', .333, 14);

  // ---------- 2 · la regla (2,2–5,5) ----------
  L.titulos([[108, ['Diciembre lo corta', '<em class="acento fuerte">en pedazos.</em>'], 2.22, 5.22, 320]]);
  var rot = bloque('rotulo', 'top:640px', 'AGUINALDO', 2.4, 10.45);
  tl.to(rot, { y: -370, duration: .4, ease: 'power3.inOut' }, 5.2);
  var cifra = el('div', 'cifra oculto', root, 'top:696px');
  var c1 = contador(cifra, '$ 1.240.000');
  // la cifra sube desde $ 0 con la misma caja de columnas: nunca muestra más que el total
  var sube = el('div', 'cifra oculto', root, 'top:696px');
  aparece(sube, 2.4); tl.set(sube, { autoAlpha: 0 }, 3.5); tl.set(cifra, { autoAlpha: 1 }, 3.5);
  function subir(t) {
    var x = Math.min(1, Math.max(0, (t - 2.45) / 1.0)), v = Math.round(1240 * (1 - Math.pow(1 - x, 3))) * 1000;
    sube.innerHTML = '<span class="cont">' + pesos(v).split('').map(function (ch) {
      return /\d/.test(ch) ? '<span class="col"><span class="rollo"><b>' + ch + '</b></span></span>' : '<span class="fijo ' + (ch === '.' ? 'sep' : ch === ' ' ? 'esp' : 'peso') + '">' + (ch === ' ' ? '' : ch) + '</span>';
    }).join('') + '</span>';
  }
  tl.to(cifra, { y: -366, duration: .4, ease: 'power3.inOut' }, 5.2);
  rodar(c1, '1240000', '1060000', 5.82);
  chau(cifra, 7.34);
  var cifra2 = el('div', 'cifra seis oculto', root, 'top:322px'), c2 = contador(cifra2, '$ 965.000');
  ver(cifra2, 7.34); rodar(c2, '060000', '965000', 7.34, .4);
  rodar(c2, '965000', '545000', 8.72);
  rodar(c2, '545000', '000000', 9.72, .32);
  tl.set(cifra2, { autoAlpha: 0 }, 9.98);
  // el cero se ve antes de pasar de enero; después baja a su lugar
  var cero = el('div', 'cifra cero oculto', root, 'top:680px', '$ 0'); ver(cero, 9.98);
  tl.fromTo(cero, { y: -355, scale: .92, opacity: .9, filter: 'blur(4px)' }, { y: -350, scale: 1, opacity: 1, filter: 'blur(0px)', duration: .2, ease: 'expo.out', immediateRender: false }, 9.98);
  tl.to(cero, { y: 0, duration: .32, ease: 'power3.inOut' }, 10.2);
  tl.to(cero, { scale: 1.05, duration: 2.0, ease: 'none' }, 11.05);
  chau(cero, 13.1);

  // la regla graduada debajo de la cinta
  var marcas = '';
  for (var k = 0; k <= 62; k++) { var x = 60 + k * 960 / 62; var may = k % 31 === 0 || k === 16 || k === 47; marcas += '<line x1="' + x + '" x2="' + x + '" y1="0" y2="' + (may ? 40 : 18) + '" stroke="' + (may ? '#d6a548' : '#a87a22') + '" stroke-width="' + (may ? 4 : 2) + '"/>'; }
  var rg = el('div', 'regla oculto', root, 'top:1376px', '<svg width="1080" height="46">' + marcas + '</svg><div class="nums"><span>$ 0</span><span>$ 620.000</span><span>$ 1.240.000</span></div>');
  aparece(rg, 2.6);
  tl.to(rg, { y: -480, duration: .4, ease: 'power3.inOut' }, 5.2);
  tl.to(rg, { autoAlpha: 0, duration: .12 }, 10.22);
  var bajada = bloque('rotulo chico', 'top:1540px', '● AGUINALDO · DICIEMBRE · DATOS DE EJEMPLO', 2.9, 5.4);

  // ---------- 3 · los cuatro cortes ----------
  [['REGALOS', '$ 180.000', 5.80], ['LA CENA', '$ 95.000', 7.30], ['EL VIAJE', '$ 420.000', 8.70], ['SIN ANOTAR', '$ 545.000', 9.70]].forEach(function (f, i) {
    var fila = el('div', 'fila oculto', root, 'top:' + (1025 + i * 165) + 'px', '<span>' + f[0] + '</span><b>' + f[1] + '</b>');
    aparece(fila, f[2] + .06, .3); chau(fila, 10.45);
    var x = 60 + [1060, 965, 545, 0][i] * 960 / 1240;
    L.estallido(x, 700, f[2], 14, 20 + i); L.golpe('#lienzo', f[2], 10);
  });

  // ---------- 4 · el 2 de enero ----------
  L.titulos([[124, ['Y el 2 de enero,', '<em class="acento fuerte">nada que medir.</em>'], 10.48, 13.1, 330]]);
  bloque('rotulo chico', 'top:1700px', 'LO QUE QUEDA DEL AGUINALDO', 11.2, 13.1);

  // ---------- 5 · con Caudal ----------
  bloque('con', 'top:370px', 'Con Caudal,', 13.25, 15.4);
  L.titulos([[108, ['lo repartís antes', 'de cobrarlo.'], 13.95, 15.4, 610]]);
  var ent = bloque('rotulo', 'top:1440px', 'EL AGUINALDO, ENTERO', 13.4, 15.4);
  var cifra3 = el('div', 'cifra media oculto', root, 'top:1500px'), c3 = contador(cifra3, '$ 1.240.000');
  aparece(cifra3, 13.4); chau(cifra3, 15.4);

  // ---------- 6 · presupuesto (15,45–21,5) ----------
  L.titulos([[100, ['Cada pedazo,', '<em class="acento fuerte">con su nombre.</em>'], 15.55, 21.5, 268]]);
  var filasP = [['Regalos', 'Para la familia', '$ 180.000'], ['Cena', 'La mesa de Nochebuena', '$ 95.000'], ['Viaje', 'Pasajes y estadía', '$ 420.000'], ['Para enero', 'Lo que sobra, a una meta', '$ 545.000']];
  var pre = el('div', 'tarjeta oculto', root, 'top:590px;height:1070px', '<div class="cab"><span><em>●</em> PRESUPUESTO</span><span>DICIEMBRE 2026</span></div><div class="tot"><div><h2>Aguinaldo</h2><small>Ingreso · vie 18 dic</small></div><strong>$ 1.240.000</strong></div>' +
    filasP.map(function (f, i) { return '<div class="pf" style="top:' + (300 + i * 177) + 'px"><div class="n"><i>✓</i><div><b>' + f[0] + '</b><small>' + f[1] + '</small></div></div><strong>' + f[2] + '</strong><u></u></div>'; }).join('') +
    '<div class="pie">DATOS DE EJEMPLO</div>');
  pre.setAttribute('data-pantalla', 'presupuesto');
  ver(pre, 15.45); mover(pre, { y: 900 }, { y: 0 }, 15.45, .7);
  tl.to(pre, { x: -1010, duration: .5, ease: 'power2.inOut' }, 21.24); tl.set(pre, { autoAlpha: 0 }, 21.75);
  var checks = pre.querySelectorAll('.pf i');
  [16.30, 17.20, 18.10, 19.20].forEach(function (t, i) {
    mover(checks[i], { scale: 0 }, { scale: 1 }, t, .45, 'back.out(2.4)');
  });

  // ---------- 7 · gastos (21,55–24,6) ----------
  L.titulos([[104, ['Cada gasto,', '<em class="acento fuerte">anotado por vos.</em>'], 21.55, 24.6, 268]]);
  var gas = el('div', 'tarjeta oculto', root, 'top:590px;height:1140px',
    '<div class="cab"><span><em>●</em> ANOTAR UN GASTO</span><span>A MANO</span></div><div class="campo">MONTO</div><div class="monto"></div>' +
    '<div class="datos"><div><small>CATEGORÍA</small><b>Regalos</b></div><div><small>FECHA</small><b>Vie 18 dic</b></div><div><small>NOTA</small><b>Para Sofi</b></div></div>' +
    '<div class="boton">Anotar gasto</div><div class="resto"><span>Quedan en Regalos</span><strong></strong></div><div class="lista"></div>');
  gas.setAttribute('data-pantalla', 'gastos');
  ver(gas, 21.24); mover(gas, { x: 1010 }, { x: 0 }, 21.24, .5, 'power2.inOut');
  tl.to(gas, { x: -1010, duration: .42, ease: 'power2.inOut' }, 24.42); tl.set(gas, { autoAlpha: 0 }, 24.85);
  var monto = gas.querySelector('.monto');
  var pasos = ['$ 0', '$ 3', '$ 38', '$ 385', '$ 3.850', '$ 38.500'];
  pasos.forEach(function (v, i) { var s = el('span', '', monto, i ? 'visibility:hidden' : '', v + '<i></i>'); if (i) { tl.set(monto.children[i - 1], { visibility: 'hidden' }, 21.95 + i * .17); tl.set(s, { visibility: 'inherit' }, 21.95 + i * .17); } });
  var boton = gas.querySelector('.boton');
  tl.to(boton, { scale: .96, duration: .08 }, 23.25); tl.to(boton, { scale: 1, duration: .3, ease: 'back.out(3)' }, 23.33);
  var resto = gas.querySelector('.resto strong'), r1 = contador(resto, '$ 87.600');
  rodar(r1, '87600', '49100', 23.35);
  var lista = gas.querySelector('.lista');
  var nueva = el('div', 'gf nueva', lista, '', '<div><b>Regalo para Sofi</b><small>Vie 18 dic</small></div><strong>$ 38.500</strong>');
  var viejas = el('div', 'viejas', lista);
  [['Libro para papá', 'Jue 17 dic', '$ 18.900'], ['Perfume para mamá', 'Mié 16 dic', '$ 31.500'], ['Juguete de Tomi', 'Mar 15 dic', '$ 42.000']].forEach(function (f) { el('div', 'gf', viejas, '', '<div><b>' + f[0] + '</b><small>' + f[1] + '</small></div><strong>' + f[2] + '</strong>'); });
  gsap.set(viejas, { y: -84 }); gsap.set(nueva, { autoAlpha: 0 });
  tl.to(viejas, { y: 0, duration: .35, ease: 'power3.out' }, 23.3);
  tl.fromTo(nueva, { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: .35, ease: 'power3.out', immediateRender: false }, 23.45);
  bloque('rotulo chico', 'top:1790px', 'SIN CONECTAR EL BANCO', 22.0, 24.55);

  // ---------- 8 · metas y moño (24,65–29,1) ----------
  bloque('rotulo', 'top:292px', 'QUEDA PARA ENERO', 24.75, 29.1);
  var cifra4 = el('div', 'cifra meta oculto', root, 'top:352px', '$ 0');
  aparece(cifra4, 24.75); chau(cifra4, 29.1);
  var met = el('div', 'tarjeta oculto', root, 'top:580px;height:780px',
    '<div class="mt"><div class="cab"><span><em>●</em> METAS</span><span>CARGADO A MANO</span></div><h2>Colchón de enero</h2>' +
    '<div class="barra"><i></i></div><div class="de"><span><b class="v">$ 0</b> de $ 700.000</span><span><b class="pc">0 %</b></span></div>' +
    '<div class="gf"><div><b>Lo que sobró del aguinaldo</b><small>Aporte · vie 18 dic</small></div><strong>+ $ 545.000</strong></div>' +
    '<div class="gf"><div><b>Te falta</b><small>Para llegar a la meta</small></div><strong class="falta">$ 700.000</strong></div></div>');
  met.setAttribute('data-pantalla', 'metas');
  ver(met, 24.42); mover(met, { x: 1010 }, { x: 0 }, 24.42, .42, 'power2.inOut');
  tl.to(met, { y: 1400, duration: .65, ease: 'power3.in' }, 29.05); tl.set(met, { autoAlpha: 0 }, 29.72);
  // monto, porcentaje, barra y lo que falta salen del mismo valor, así nunca se contradicen
  function meta(t) {
    var x = Math.min(1, Math.max(0, (t - 24.95) / 1.6)), k = x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    var v = Math.round(545 * k) * 1000;
    cifra4.textContent = met.querySelector('.v').textContent = pesos(v);
    met.querySelector('.pc').textContent = Math.round(v / 7000) + ' %';
    met.querySelector('.falta').textContent = pesos(700000 - v);
    met.querySelector('.barra i').style.transform = 'scaleX(' + (v / 700000) + ')';
  }
  L.estallido(540, 1280, 26.86, 46, 5);

  // ---------- 9 · cierre ----------
  L.titulos([[140, ['Este año,', 'el aguinaldo', '<em class="acento fuerte">llega a enero.</em>'], 29.4, DUR, 330]]);
  var logo = bloque('logo', 'top:1640px', 'Caudal<svg width="240" height="36" viewBox="0 0 240 36"><path d="M6 20 C46 2 82 2 120 18 S194 34 234 14" fill="none" stroke="#d6a548" stroke-width="7" stroke-linecap="round"/></svg>', 30.2);

  L.golpe('#lienzo', 13.6, 9);

  // la cinta (si el render no la hornea aparte, se dibuja con el mismo timeline)
  var reloj = { t: 0 };
  tl.to(reloj, { t: DUR, duration: DUR, ease: 'none', onUpdate: function () { subir(tl.time()); meta(tl.time()); if (window.lienzoRender) window.lienzoRender(tl.time()); } }, 0);
})();
