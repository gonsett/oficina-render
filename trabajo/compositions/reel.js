// Reel «El día más corto, el día más largo»: un solo timeline pausado. El 3D está en lienzo.js;
// acá van textos, app, las dos líneas que se juntan y el cierre.
(function () {
  var DUR = 35, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR });
  // La línea se ve desde el primer cuadro: sin negro de entrada (el de salida queda).
  tl.fromTo('#negro', { opacity: 0 }, { opacity: 0, duration: .36, immediateRender: true }, 0);

  var $ = function (s, e) { return (e || root).querySelector(s); };
  function capa(id, html) { var c = L.el('div', 'capa esc', root, '', html || ''); c.id = id; return c; }
  function ver(el, desde, hasta) { tl.set(el, { visibility: 'visible' }, desde); if (hasta < DUR) tl.set(el, { visibility: 'hidden' }, hasta); }
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var sm = function (a, b, x) { var k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  var reloj = { t: 0 }, cuadros = [];
  function porCuadro(f) { cuadros.push(f); }

  /* ---------- velos para que el texto respire sobre el cielo ---------- */
  var velos = capa('velos', '<i class="v1"></i><i class="v2"></i>');
  ver(velos, 0, 10.3);

  /* ---------- relojes y lados ---------- */
  var r1 = capa('h1', '<div class="hora n"><b>17:30</b><span>Norte · ya es de noche</span></div>');
  var r2 = capa('h2', '<div class="hora s"><b>21:00</b><span>Sur · todavía hay sol</span></div>');
  ver(r1, 2.6, 7.4); ver(r2, 2.9, 9.7);
  L.entra(r1.firstChild, 2.6); L.sale(r1.firstChild, 7.2);
  L.entra(r2.firstChild, 2.9); L.sale(r2.firstChild, 9.4);

  /* la división se mueve: relojes, velo y titular la siguen */
  var costura = function (t) { return window.lienzoCostura ? window.lienzoCostura(t) : 960; };
  porCuadro(function (t) { var c = costura(t); r1.firstChild.style.top = (c - 236) + 'px'; $('.v2', velos).style.top = (c + 3) + 'px'; });

  /* ---------- la app: un solo tramo continuo, a velocidad real ---------- */
  var RUTA = 'M50 334 C110 326 76 236 160 222 C244 208 200 120 282 104 C356 90 340 236 420 246 C500 256 446 112 522 118 C580 122 570 70 618 52';
  var enMapa = function (km) { return (km - 20) / 22; }; // el mapa muestra del km 20 al 42
  var tel = capa('tel',
    '<div class="ambiente"></div><svg class="hilos" viewBox="0 0 1080 1920"></svg>' +
    '<div class="cel"><i class="lomo"></i><img src="compositions/img/telefono-titanio.webp" alt="">' +
    '<div class="pantalla" data-pantalla="actividad-camino-inca">' +
      '<i class="isla"></i><div class="estado"><span>21:06</span><span>5G · 74 %</span></div>' +
      '<div class="cab"><div><b>Carrera terminada</b><span>Lunes 21 de diciembre</span></div><em>✓</em></div>' +
      '<div class="km"><b>6,40</b><small>km</small></div>' +
      '<div class="datos"><div><b>35:12</b><span>Tiempo</span></div><div><b>5\'30"</b><span>Ritmo /km</span></div><div><b>412</b><span>Calorías</span></div></div>' +
      '<div class="tarjeta"><div class="t-cab"><img src="compositions/img/inca.webp" alt=""><div><span id="a-sub">Sumando a tu ruta</span><b>Camino Inca</b></div></div>' +
        '<div class="mapa"><svg viewBox="0 0 660 380"></svg></div>' +
        '<div class="total"><b id="a-tot">29,60</b><i>de 42 km</i><em id="a-mas">+6,40 km</em></div>' +
        '<div class="barra"><i></i></div></div>' +
      '<div class="prox"><div><span>Próximo punto</span><b id="a-prox">Wiñay Wayna</b></div><em id="a-falta">a 7,4 km</em></div>' +
      '<div class="reflejo"><i></i></div>' +
    '</div><svg class="entrada" viewBox="0 0 30 1531"></svg></div>');
  var rutaRoja, punta;
  (function () {
    var NS = 'http://www.w3.org/2000/svg', svg = $('.mapa svg', tel);
    function n(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); svg.appendChild(e); return e; }
    n('rect', { x: 0, y: 0, width: 660, height: 380, fill: '#17181a' });
    // curvas de nivel del valle
    var r = L.azar(14);
    [[150, 90], [470, 300], [590, 40], [60, 210], [330, 330]].forEach(function (c) {
      var fase = r() * 6;
      for (var k = 1; k < 8; k++) { var d = 'M'; for (var a = 0; a <= 60; a++) { var an = a / 60 * 6.2832, R = k * 19 * (1 + .16 * Math.sin(an * 3 + fase) + .08 * Math.sin(an * 5 + k)); d += (c[0] + Math.cos(an) * R * 1.25).toFixed(1) + ' ' + (c[1] + Math.sin(an) * R * .85).toFixed(1) + (a < 60 ? ' L' : ''); } n('path', { d: d, fill: 'none', stroke: '#34363a', 'stroke-width': 1.6 }); }
    });
    n('path', { d: 'M-10 120 C90 170 130 330 260 340 C380 350 420 250 520 268 C590 280 620 220 680 230', fill: 'none', stroke: '#2f5a66', 'stroke-width': 9 });
    n('path', { d: RUTA, fill: 'none', stroke: '#62646a', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-dasharray': '2 16' });
    n('path', { d: RUTA, fill: 'none', stroke: 'rgba(255,59,31,.28)', 'stroke-width': 24, 'stroke-linecap': 'round', class: 'aura' });
    rutaRoja = n('path', { d: RUTA, fill: 'none', stroke: '#ff3b1f', 'stroke-width': 10, 'stroke-linecap': 'round' });
    var tot = rutaRoja.getTotalLength();
    [['Warmiwañusca', 22, 26, 8], ['Wiñay Wayna', 37, -196, -20], ['Inti Punku', 41, -176, -10]].forEach(function (p) {
      var q = rutaRoja.getPointAtLength(tot * enMapa(p[1]));
      n('circle', { cx: q.x, cy: q.y, r: 10, fill: '#f4f4f2', stroke: '#17181a', 'stroke-width': 4 });
      n('text', { x: q.x + p[2], y: q.y + p[3], fill: '#f4f4f2', 'font-size': 29, 'font-family': 'Titulos', 'font-weight': 500, stroke: '#17181a', 'stroke-width': 7, 'paint-order': 'stroke' }).textContent = p[0];
      if (p[1] === 37) { var w = svg.lastChild; w.setAttribute('x', q.x + 19); w.setAttribute('y', q.y + 7); w.setAttribute('font-size', 27); }
    });
    punta = n('circle', { cx: 0, cy: 0, r: 12, fill: '#ff3b1f', stroke: '#f4f4f2', 'stroke-width': 5 });
  })();
  // canto de titanio: láminas hacia atrás que dan grosor al girar
  (function () { var l = $('.lomo', tel); for (var i = 1; i <= 16; i++) { var d = L.el('i', '', l); d.style.transform = 'translate3d(' + (i * .9) + 'px,' + (i * .45) + 'px,' + (-i * 2.4) + 'px)'; } })();
  ver(tel, 10.3, 16.15);
  tl.fromTo($('.cel', tel), { y: 760, rotationX: 22, rotationY: -30, scale: .9, opacity: 0, transformPerspective: 2400 }, { y: 0, rotationX: 0, rotationY: 0, scale: 1, opacity: 1, duration: .68, ease: 'power3.out', immediateRender: true }, 10.3); // arranca junto con la capa: si no, se ve entero 2 cuadros antes de entrar
  tl.to($('.cel', tel), { rotationY: 9, rotationX: 1, duration: .4, ease: 'power2.in' }, 14.65);
  tl.fromTo($('.reflejo i', tel), { x: -600 }, { x: 1300, duration: 1.7, ease: 'power1.inOut', immediateRender: false }, 10.7);
  tl.fromTo($('.reflejo i', tel), { x: -600 }, { x: 1300, duration: 1.7, ease: 'power1.inOut', immediateRender: false }, 12.9);
  tl.to($('.cel', tel), { opacity: 0, scale: .92, duration: .3, ease: 'power2.in' }, 14.75);
  porCuadro(function (t) {
    var k = sm(11.6, 13.8, t), km = 29.6 + 6.4 * k, tot = rutaRoja.getTotalLength(), l = tot * enMapa(km), q = rutaRoja.getPointAtLength(l);
    [rutaRoja, $('.aura', tel)].forEach(function (p) { p.style.strokeDasharray = tot; p.style.strokeDashoffset = tot - l * sm(11.3, 11.75, t); });
    punta.setAttribute('cx', q.x); punta.setAttribute('cy', q.y); punta.style.opacity = sm(11.55, 11.8, t);
    $('#a-tot', tel).textContent = km.toFixed(2).replace('.', ',');
    $('.barra i', tel).style.width = (km / 42 * 100) + '%';
    var listo = t >= 13.8;
    $('#a-sub', tel).textContent = listo ? 'Sumado a tu ruta' : 'Sumando a tu ruta';
    $('#a-mas', tel).style.opacity = sm(11.4, 11.8, t);
    var sig = km < 37 ? ['Wiñay Wayna', 37 - km] : ['Inti Punku', 41 - km];
    $('#a-prox', tel).textContent = sig[0]; $('#a-falta', tel).textContent = 'a ' + sig[1].toFixed(1).replace('.', ',') + ' km';
  });

  /* ---------- las dos líneas: abrazan la pantalla y se vuelven una ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var nDif = 0;
  function difuso(svg, s) { // desenfoque en coordenadas del lienzo: no recorta rectas
    var id = 'dif' + (nDif++), f = document.createElementNS(NS, 'filter'), b = document.createElementNS(NS, 'feGaussianBlur');
    var a = { id: id, filterUnits: 'userSpaceOnUse', x: -900, y: -300, width: 2900, height: 2600 }; for (var k in a) f.setAttribute(k, a[k]);
    b.setAttribute('stdDeviation', s); f.appendChild(b); svg.appendChild(f); return id;
  }
  function trazo(svg, d, ancho) {
    var g = document.createElementNS(NS, 'g'); svg.appendChild(g);
    var capas = [[ancho * 3.2, '#ff3b1f', .34, ancho * 2.2], [ancho * 1.7, '#ff3b1f', .55, ancho * .7], [ancho, '#ff3b1f', 1], [ancho * .3, '#ffb19f', 1]].map(function (c) {
      var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', c[1]); p.setAttribute('stroke-width', c[0]); p.setAttribute('stroke-opacity', c[2]); p.setAttribute('stroke-linecap', 'round'); g.appendChild(p);
      if (c[3]) p.setAttribute('filter', 'url(#' + difuso(svg, c[3]) + ')');
      return p;
    });
    var tip = document.createElementNS(NS, 'circle'); tip.setAttribute('r', ancho * 1.25); tip.setAttribute('fill', '#ffe6de'); g.appendChild(tip);
    var tot = capas[0].getTotalLength();
    return function (f, conPunta) {
      f = cl(f); g.style.display = f > 0 ? '' : 'none';
      capas.forEach(function (p) { p.style.strokeDasharray = tot + ' ' + tot; p.style.strokeDashoffset = tot * (1 - f); });
      var q = capas[0].getPointAtLength(tot * f); tip.setAttribute('cx', q.x); tip.setAttribute('cy', q.y); tip.style.display = conPunta === false ? 'none' : '';
      return q;
    };
  }
  var hilos = $('.hilos', tel);
  // la línea entra al celular por el canto y sigue en la ruta del mapa (va pegada al teléfono, gira con él)
  var entradaL = trazo($('.entrada', tel), 'M-560 1760 C-300 1640 -170 1290 -20 1172 C36 1130 72 1140 114 1134', 10);
  // recién al salir, los dos mundos vuelven al centro
  var ha = trazo(hilos, 'M540 -40 C540 330 540 620 540 960', 14);
  var hb = trazo(hilos, 'M540 1960 C540 1590 540 1300 540 960', 14);
  var uni = trazo(hilos, 'M540 960 L-60 960', 17), uni2 = trazo(hilos, 'M540 960 L1140 960', 17);
  var choque = L.el('div', 'choque', tel);
  porCuadro(function (t) {
    entradaL(sm(10.55, 11.45, t), t < 11.45);
    var f = Math.pow(sm(14.55, 14.9, t), 1.2);
    ha(f, t < 14.9); hb(f, t < 14.9);
    var u = sm(14.9, 15.25, t); uni(u, false); uni2(u, false); hilos.style.opacity = 1 - sm(15.1, 15.35, t);
    hilos.style.visibility = f > 0 && t < 15.35 ? '' : 'hidden';
    var c = sm(14.86, 14.95, t) * (1 - sm(15.0, 15.6, t));
    choque.style.opacity = c; choque.style.visibility = c > 0 ? '' : 'hidden'; choque.style.transform = 'scale(' + (.3 + sm(14.86, 15.3, t) * 1.2) + ')';
  });

  /* ---------- el camino: puntos de paso junto a la punta ---------- */
  var puntos = capa('puntos',
    '<div class="punto" id="p1"><b>Warmiwañusca</b><span>Abra · km 22 · 4.215 m</span></div>' +
    '<div class="punto" id="p2"><b>Wiñay Wayna</b><span>Km 37 · 2.650 m</span></div>' +
    '<div class="punto" id="p3"><b>Inti Punku</b><span>Puerta del Sol · km 41</span></div>');
  ver(puntos, 16.4, 25.9);
  [['#p1', 17.6, 19.7], ['#p2', 20.4, 22.4], ['#p3', 23.5, 25.55]].forEach(function (p) { L.entra($(p[0], puntos), p[1]); L.sale($(p[0], puntos), p[2]); });
  var sombraI = capa('sombraI', '<i></i>'); ver(sombraI, 16.2, 25.8);

  /* ---------- medalla: pie ---------- */
  var pie = capa('pie', '<div class="pie"><b>Camino Inca</b><span>42 km · Perú</span></div>');
  ver(pie, 26.8, 30.2); L.entra(pie.firstChild, 27.1); L.sale(pie.firstChild, 30.0);

  /* ---------- cierre: la ruta entera y la firma ---------- */
  var fin = capa('fin', '<div class="fondo"></div><svg viewBox="0 0 1080 1920"></svg>' +
    '<div class="extremo a"><b>KM 0</b><span>Tu barrio</span></div><div class="extremo b"><b>KM 42</b><span>Machu Picchu</span></div>' +
    '<div class="arroba">@taival.app</div>');
  var fsvg = $('svg', fin);
  // de tu barrio hasta la medalla: ahí está el km 42
  var RF = 'M150 1250 C420 1350 880 1360 985 1150 C1062 990 975 902 820 902', META = [820, 902];
  function mudo(d, a, color) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color || '#f4f4f2'); p.setAttribute('stroke-width', a); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); fsvg.appendChild(p); return p; }
  // wordmark TAIVAL de línea, centrado en x=540 (ocupa de 145 a 935)
  var y0 = 1470, y1 = 1610;
  var letras = [
    'M145 ' + y0 + ' H257 M201 ' + y0 + ' V' + y1,
    'M293 ' + y1 + ' L351 ' + y0 + ' L409 ' + y1 + ' M316 1566 H386',
    'M469 ' + y0 + ' V' + y1,
    'M529 ' + y0 + ' L587 ' + y1 + ' L645 ' + y0,
    'M681 ' + y1 + ' L739 ' + y0 + ' L797 ' + y1 + ' M704 1566 H774',
    'M847 ' + y0 + ' V' + y1 + ' H935'
  ];
  var guia = mudo(RF, 4); guia.setAttribute('stroke-opacity', .22); guia.setAttribute('stroke-dasharray', '2 18');
  var trazos = letras.map(function (d) { return mudo(d, 9); });
  var ruta = trazo(fsvg, RF, 12);
  // el punto de la marca, con su aro, sobre el vértice de la última A: entra cuando la palabra termina de dibujarse
  var marca = document.createElementNS(NS, 'g'); fsvg.appendChild(marca);
  [[29, 'none', 4], [14, '#ff3b1f', 0]].forEach(function (c) { var e = document.createElementNS(NS, 'circle'); var a = { cx: 739, cy: y0, r: c[0], fill: c[1], stroke: '#ff3b1f', 'stroke-width': c[2] }; for (var k in a) e.setAttribute(k, a[k]); marca.appendChild(e); });
  marca.style.transformOrigin = '739px ' + y0 + 'px';
  var aro = document.createElementNS(NS, 'circle'), punto = document.createElementNS(NS, 'circle');
  [[aro, 30, 'none'], [punto, 15, '#ff3b1f']].forEach(function (c) { c[0].setAttribute('cx', META[0]); c[0].setAttribute('cy', META[1]); c[0].setAttribute('r', c[1]); c[0].setAttribute('fill', c[2]); fsvg.appendChild(c[0]); });
  aro.setAttribute('stroke', '#ff3b1f'); aro.setAttribute('stroke-width', 4);
  ver(fin, 30.05, DUR);
  tl.fromTo(fin, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, 30.05);
  L.entra($('.extremo.a', fin), 30.15); L.entra($('.extremo.b', fin), 30.45);
  L.entra($('.arroba', fin), 33.0);
  porCuadro(function (t) {
    ruta(.3 * sm(30.1, 30.7, t) + .7 * sm(30.6, 33.0, t), t < 33.0);
    trazos.forEach(function (p, i) { var l = p.getTotalLength(), k = sm(30.3 + i * .09, 30.95 + i * .09, t); p.style.strokeDasharray = l + ' ' + l; p.style.strokeDashoffset = l * (1 - k); p.style.opacity = k > 0 ? 1 : 0; });
    var m = sm(31.4, 31.75, t); marca.style.opacity = m; marca.style.transform = 'scale(' + (1 + (1 - m) * 1.2) + ')';
    var k = sm(33.0, 33.35, t); punto.style.opacity = k; aro.style.opacity = k * (1 - .3 * sm(33.5, 34.5, t)); aro.setAttribute('r', 30 + (1 - k) * 60);
  });

  /* ---------- textos ---------- */
  L.micros([
    ['LUNES 21 DIC', 'SOLSTICIO', 0.05, 10.55],
    ['TU ACTIVIDAD', 'CAMINO INCA', 10.7, 14.6],
    ['CAMINO INCA · PERÚ', 'AMANECER', 15.85, 25.7],
    ['UNA MEDALLA', 'DOS MUNDOS', 26.4, 30.1],
    ['TAIVAL', 'EL MISMO CAMINO', 30.4, DUR]
  ]);
  var tits = L.titulos([
    [112, ['El día más corto', '<em>del año.</em>'], 0.15, 2.35, 262],
    [124, ['Y el más', '<em class="acento">largo.</em>'], 2.35, 5.6, 1014],
    [140, ['Distinto', '<em>cielo.</em>'], 9.2, 10.3, 300],
    [140, ['Los mismos', '<em class="acento">kilómetros.</em>'], 15.3, 17.2, 262],
    [112, ['El mismo', '<em>camino.</em>'], 19.1, 21.6, 262],
    [132, ['Una sola', '<em class="acento">medalla.</em>'], 26.5, 30.15, 262],
    [112, ['El primer paso', '<em class="acento">ya cuenta.</em>'], 30.3, DUR, 270]
  ]);
  [[0.15, 2.35], [2.35, 5.6], [9.2, 10.3], [15.3, 17.2], [19.1, 21.6], [26.5, 30.15], [30.3, DUR]].forEach(function (v, i) { tits[i].style.visibility = 'hidden'; ver(tits[i], v[0], v[1]); });
  tits[1].classList.add('derecha');
  tits[2].classList.add('centro', 'con-velo'); tits[3].classList.add('centro', 'con-velo');
  porCuadro(function (t) {
    if (t < 6) tits[1].style.top = (costura(t) + 34) + 'px';
    // los velos entran y salen con su titular: nunca quedan solos en pantalla
    tits[2].style.setProperty('--velo', sm(9.15, 9.45, t) * (1 - sm(10.15, 10.34, t)));
    tits[3].style.setProperty('--velo', sm(15.25, 15.55, t) * (1 - sm(17.0, 17.25, t)));
    $('.v2', velos).style.opacity = sm(2.2, 2.6, t) * (1 - sm(5.4, 5.8, t));
  });

  /* ---------- luz en los cortes ---------- */
  L.destello(960, 0.05, .7); L.paso(10.35, .4); L.fuga(10.3); L.destello(960, 10.3);
  L.destello(960, 14.9, 1, true); L.estallido(540, 960, 14.9, 54, 7); L.golpe('#tel', 14.9, 10);
  L.fuga(15.05); L.destello(960, 15.05);
  L.destello(930, 25.7); L.paso(25.9, .35); L.estallido(540, 1000, 26.0, 30, 11);
  L.fuga(30.0); L.destello(1100, 30.05, .8, true);
  L.destello(902, 33.05, .8, true); L.estallido(820, 902, 33.05, 22, 5);

  tl.to(reloj, { t: DUR, duration: DUR, ease: 'none', onUpdate: function () { cuadros.forEach(function (f) { f(reloj.t); }); if (window.lienzoRender && !window.__sinLienzo) window.lienzoRender(reloj.t); } }, 0);
  cuadros.forEach(function (f) { f(0); });
  if (window.lienzoRender) window.lienzoRender(0);
})();
