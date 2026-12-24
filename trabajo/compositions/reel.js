// Reel «Tu barrio cabe aquí». Un solo timeline pausado; la escena 3D vive en lienzo.js (función pura de t).
(function () {
  var DUR = 36, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR });
  // sin fundido de entrada: el cuadro 0 ya está a brillo pleno (el cierre a negro del final se conserva)
  var negro = document.getElementById('negro');
  tl.getTweensOf(negro).forEach(function (w) { if (w.startTime() === 0) { w.kill(); tl.remove(w); } });
  gsap.set(negro, { opacity: 0 });
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var sm = function (a, b, x) { var k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  var cuadros = [], reloj = { t: 0 };

  L.micros([['TAIVAL', 'DICIEMBRE', 0.15, 2.35], ['DOLOMITAS · ITALIA', '58 KM', 12.6, 24.2]]);

  /* la regla fina solo existe cuando tiene sus rótulos */
  var regla = document.getElementById('regla');
  cuadros.push(function (t) { regla.style.opacity = Math.max(sm(.15, .5, t) * (1 - sm(2.2, 2.35, t)), sm(12.6, 12.95, t) * (1 - sm(24.05, 24.2, t))); });
  /* sombra extra detrás del título sobre las casas */
  var velo2 = L.el('div', 'velo-fuerte', root);
  tl.fromTo(velo2, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, 3.25);
  tl.to(velo2, { opacity: 0, duration: .25 }, 6.2);

  /* velo suave detrás de los títulos de abajo */
  var velo = L.el('div', 'velo-txt', root);
  [[0.2, 6.4], [24.8, 28.1], [29.0, 32.3]].forEach(function (v) {
    tl.fromTo(velo, { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: false }, v[0]);
    tl.to(velo, { opacity: 0, duration: .25 }, v[1] - .2);
  });
  L.titulos([
    [152, ['Tu barrio', '<em>cabe aquí.</em>'], 0.3, 2.9, 1440],
    [134, ['Lo que corriste', 'en él, <em class="acento">no.</em>'], 3.3, 6.35, 1440],
    [147, ['Ganaste', '<em class="acento">la medalla.</em>'], 24.9, 28.0, 1420],
    [147, ['Ahora cabe', '<em class="acento">esto.</em>'], 29.1, 32.25, 1476],
    [136, ['El primer paso', '<em class="acento">ya cuenta.</em>'], 33.25, 99, 232]
  ]);

  /* ---------- celular con la app (6,5 a 11,2 s) ---------- */
  var D = window.TERRENO, TOTAL = D.largo;
  var cel = L.el('div', '', root); cel.id = 'cel';
  var xs = D.ruta.map(function (p) { return p[0]; }), zs = D.ruta.map(function (p) { return p[1]; });
  var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), z0 = Math.min.apply(0, zs), z1 = Math.max.apply(0, zs);
  var esc = Math.min(500 / (x1 - x0), 390 / (z1 - z0));
  function P(p) { return [(307 + (p[0] - (x0 + x1) / 2) * esc).toFixed(1), (232 + (p[1] - (z0 + z1) / 2) * esc).toFixed(1)]; }
  var camino = 'M' + D.ruta.filter(function (p, i) { return i % 6 === 0 || i === D.ruta.length - 1; }).map(function (p) { return P(p).join(' '); }).join('L');
  var curvas = '';
  [1, .82, .63, .45, .27].forEach(function (s, k) {
    var d = 'M';
    for (var i = 0; i <= 60; i++) { var a = i / 60 * Math.PI * 2, r = s * (1 + .13 * Math.sin(3 * a + k) + .08 * Math.sin(7 * a + k * 2)); d += (i ? 'L' : '') + (307 + Math.cos(a) * 205 * r).toFixed(1) + ' ' + (232 + Math.sin(a) * 160 * r).toFixed(1); }
    curvas += '<path d="' + d + 'Z" fill="none" stroke="#f4f4f2" stroke-opacity=".13" stroke-width="2"/>';
  });
  var nombres = { gardena: ['Gardena', 0, -24, 'middle'], sella: ['Sella', 14, 38, 'start'], pordoi: ['Pordoi', 0, 42, 'middle'], campolongo: ['Campolongo', 8, -22, 'end'] };
  var marcas = Object.keys(nombres).map(function (k) { var q = P(D.pasos[k]), n = nombres[k]; return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="9" fill="#f4f4f2" stroke="#0a0a0b" stroke-width="3"/><text x="' + (+q[0] + n[1]) + '" y="' + (+q[1] + n[2]) + '" text-anchor="' + n[3] + '" font-size="29" fill="#f4f4f2" font-family="Titulos" font-weight="500" stroke="#17181a" stroke-width="7" paint-order="stroke">' + n[0] + '</text>'; }).join('');
  cel.innerHTML = '<div class="sombra"></div><img src="assets/celular-titanio.png" alt="">' +
    '<div id="app" data-pantalla="salida-y-vuelta-dolomitas">' +
    '<b class="hora">21:14</b><b class="senal">5G · 81 %</b>' +
    '<b class="est">Salida en curso</b><span class="fecha">Martes 22 de diciembre</span>' +
    '<span class="ok"><svg width="72" height="72" viewBox="0 0 72 72"><path d="M20 37l11 11 21-23" fill="none" stroke="#f4f4f2" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
    '<div class="km"><span style="position:static">5,28</span><i>km</i></div>' +
    '<b class="dato" style="left:40px"><span class="tiempo" style="position:static">31:41</span><i>Tiempo</i></b><b class="dato" style="left:282px">6\'00"<i>Ritmo /km</i></b><b class="dato" style="left:498px">342<i>Calorías</i></b>' +
    '<div class="tarjeta"><b class="tit">Vuelta a las Dolomitas</b><span class="sub">Macizo del Sella · 4 pasos</span>' +
    '<svg width="614" height="470" viewBox="0 0 614 470">' + curvas +
    '<path d="' + camino + '" fill="none" stroke="#4a4d53" stroke-width="10" stroke-linejoin="round"/>' +
    '<path class="hecho" d="' + camino + '" fill="none" stroke="#ff3b1f" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 0 8px rgba(255,59,31,.9))"/>' + marcas +
    '<circle class="yo" r="14" fill="#ff3b1f" stroke="#f4f4f2" stroke-width="5"/></svg>' +
    '<b class="tot"><span style="position:static">52,95</span><i>de 58,25 km</i></b><b class="mas">+5,30 km</b><div class="barra"><i></i></div><b class="pie">Sumando tu salida de hoy</b></div></div>';
  var app = cel.querySelector('#app'), eEst = app.querySelector('.est'), eOk = app.querySelector('.ok'), eKm = app.querySelector('.km span'), eTi = app.querySelector('.tiempo'), eTot = app.querySelector('.tot span'), eBar = app.querySelector('.barra i'), eHecho = app.querySelector('.hecho'), eYo = app.querySelector('.yo'), ePie = app.querySelector('.pie'), eMas = app.querySelector('.mas');
  var largoSvg = eHecho.getTotalLength();
  var num = function (v) { return v.toFixed(2).replace('.', ','); };
  tl.fromTo(cel, { opacity: 0, y: 1500 }, { opacity: 1, y: 0, duration: .55, ease: 'expo.out', immediateRender: false }, 6.45);
  tl.to(cel, { y: 1650, duration: .45, ease: 'power3.in' }, 10.95);
  tl.set(cel, { opacity: 0 }, 11.4);
  cuadros.push(function (t) {
    var fin = t >= 8.25;
    eEst.textContent = fin ? 'Salida terminada' : 'Salida en curso';
    eOk.style.opacity = sm(8.25, 8.45, t); eOk.style.transform = 'scale(' + (.4 + .6 * sm(8.25, 8.5, t)) + ')';
    var km = fin ? 5.30 : 5.28 + .02 * cl((t - 6.5) / 1.75); eKm.textContent = num(km);
    eTi.textContent = '31:' + Math.min(48, Math.floor(41 + Math.max(0, t - 6.5) * (fin ? 4 : 1))).toString();
    if (fin) eTi.textContent = '31:48';
    var s = sm(8.6, 10.1, t), tot = 52.95 + 5.30 * s; eTot.textContent = num(Math.min(tot, TOTAL));
    var f = Math.min(1, tot / TOTAL); eBar.style.width = (554 * f) + 'px';
    eHecho.setAttribute('stroke-dasharray', (largoSvg * f) + ' ' + largoSvg);
    var q = eHecho.getPointAtLength(largoSvg * f); eYo.setAttribute('cx', q.x); eYo.setAttribute('cy', q.y);
    ePie.textContent = t < 8.6 ? 'Sumando tu salida de hoy' : t < 10.1 ? 'Tus kilómetros avanzan' : 'Vuelta completa · medalla lista';
    ePie.style.color = t >= 10.1 ? '#ff3b1f' : '#ecece8';
    eMas.style.opacity = sm(8.4, 8.6, t);
  });

  /* ---------- nombres de los pasos, junto a la punta de la línea ---------- */
  window.__pasos = [];
  [['Gardena', '2.121 m', 14.05, 16.35, 850, 1230], ['Sella', '2.244 m', 16.85, 19.25, 855, 1230], ['Pordoi', '2.239 m', 19.75, 22.0, 865, 1230], ['Campolongo', '1.875 m', 22.4, 24.0, 560, 1530]].forEach(function (p) {
    var e = L.el('div', 'paso', root, 'left:' + p[4] + 'px;top:' + p[5] + 'px', '<b>' + p[0] + '</b><i>PASO · ' + p[1] + '</i>');
    tl.fromTo(e, { opacity: 0, y: 40, filter: 'blur(14px)', xPercent: -50, x: 0 }, { opacity: 1, y: 0, filter: 'blur(0px)', xPercent: -50, duration: .45, ease: 'expo.out', immediateRender: false }, p[2]);
    tl.to(e, { opacity: 0, y: -16, filter: 'blur(8px)', duration: .18 }, p[3] - .18);
  });

  /* ---------- cierre: el globo baja; recién entonces entran frase y logo, y el filete de la base sube al punto ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg'); svg.id = 'firma'; svg.setAttribute('width', 1080); svg.setAttribute('height', 1920); root.appendChild(svg);
  var LETRAS = ['M95 1010H215M155 1010V1160', 'M265 1160L332 1010L399 1160M290 1108H374', 'M462 1010V1160', 'M522 1010L589 1160L656 1010', 'M703 1160L770 1010L837 1160M728 1108H812', 'M895 1010V1160H985'];
  var DY = -350;
  svg.innerHTML = '<defs><radialGradient id="gr"><stop offset="0" stop-color="#ff3b1f" stop-opacity=".75"/><stop offset="1" stop-color="#ff3b1f" stop-opacity="0"/></radialGradient></defs>' +
    LETRAS.map(function (d) { return '<path class="letra" d="' + d + '" fill="none" stroke="#f4f4f2" stroke-width="10" stroke-linejoin="round" opacity="0"/>'; }).join('') +
    '<ellipse class="aro"/><circle class="halo" r="60" fill="url(#gr)" opacity="0"/><circle class="pto" fill="#ff3b1f" opacity="0"/>';
  var letras = svg.querySelectorAll('.letra'), aro = svg.querySelector('.aro'), pto = svg.querySelector('.pto'), halo = svg.querySelector('.halo');
  // 1) se enciende el filete real de la base  2) se cierra en su lugar hasta un punto  3) el punto viaja a la última A
  var A1 = { x: 770, y: 952 + DY };
  var mk = function (tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); svg.appendChild(e); return e; };
  aro.remove(); svg.appendChild(halo);
  var filo = mk('path', { fill: 'none', stroke: '#ff3b1f', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0 }); filo.style.filter = 'drop-shadow(0 0 9px rgba(255,59,31,.95))';
  var filoLuz = mk('path', { fill: 'none', stroke: '#ffd9cf', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0 });
  // estela corta: una sola forma que se afina y se desvanece (desenfoque de movimiento, sin cuentas)
  var grad = mk('linearGradient', { id: 'gest', gradientUnits: 'userSpaceOnUse' });
  [[0, .75], [1, 0]].forEach(function (g) { var st = document.createElementNS(NS, 'stop'); st.setAttribute('offset', g[0]); st.setAttribute('stop-color', '#ff3b1f'); st.setAttribute('stop-opacity', g[1]); grad.appendChild(st); });
  var estela = mk('path', { fill: 'url(#gest)', opacity: 0 }); estela.style.filter = 'blur(2.5px)';
  var anillo = mk('circle', { fill: 'none', stroke: '#f4f4f2', 'stroke-width': 2.5, opacity: 0 }); svg.appendChild(pto);
  function bez(a, b, c, d, k) { var u = 1 - k; return u * u * u * a + 3 * u * u * k * b + 3 * u * k * k * c + k * k * k * d; }
  var VA = 33.46, LL = 33.93;
  cuadros.push(function (t) {
    var vivo = t >= 32.9 && window.lienzoFilete;
    var F = vivo ? window.lienzoFilete(t) : null, P0 = F ? F[F.length - 1] : [845, 1600];
    var cierra = sm(33.2, VA, t), ver = sm(32.9, 33.0, t) * (1 - sm(VA - .03, VA + .03, t));
    var d = F && cierra < 1 ? 'M' + F.slice(Math.floor(cierra * (F.length - 2))).map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') : '';
    [filo, filoLuz].forEach(function (f) { f.setAttribute('d', d); f.style.opacity = d ? ver : 0; });
    var viaje = function (tt) { var k = sm(VA, LL, tt); return [bez(P0[0], 1080, 1110, A1.x, k), bez(P0[1], 1390, 590, A1.y, k)]; };
    var c = viaje(t), punto = sm(33.34, VA, t);
    var golpe = t >= LL ? Math.exp(-(t - LL) * 6) : 0;
    var izq = [], der = [], cola = c;
    for (var i = 0; i <= 16; i++) {
      var tt = t - i * .0038, a = viaje(tt), a2 = viaje(tt - .002), dx = a[0] - a2[0], dy = a[1] - a2[1], n = Math.hypot(dx, dy) || 1, an = 11 * (1 - i / 16);
      izq.push((a[0] - dy / n * an).toFixed(1) + ' ' + (a[1] + dx / n * an).toFixed(1)); der.unshift((a[0] + dy / n * an).toFixed(1) + ' ' + (a[1] - dx / n * an).toFixed(1)); cola = a;
    }
    var largo = Math.hypot(c[0] - cola[0], c[1] - cola[1]);
    estela.setAttribute('d', 'M' + izq.concat(der).join('L') + 'Z'); grad.setAttribute('x1', c[0]); grad.setAttribute('y1', c[1]); grad.setAttribute('x2', cola[0]); grad.setAttribute('y2', cola[1]);
    estela.style.opacity = t > VA && largo > 4 ? 1 : 0;
    pto.setAttribute('cx', c[0]); pto.setAttribute('cy', c[1]); pto.setAttribute('r', 13 + golpe * 9); pto.style.opacity = punto;
    anillo.setAttribute('cx', c[0]); anillo.setAttribute('cy', c[1]); anillo.setAttribute('r', 25 + golpe * 6); anillo.style.opacity = punto * (t < LL ? 1 : golpe);
    halo.setAttribute('cx', c[0]); halo.setAttribute('cy', c[1]); halo.setAttribute('r', 36 + 30 * sm(LL - .1, LL, t) + golpe * 40 + Math.sin(t * 2.2) * 4); halo.style.opacity = punto;
    letras.forEach(function (l, i) { var q = sm(33.8 + i * .045, 34.1 + i * .045, t); l.setAttribute('transform', 'translate(0,' + (DY + (1 - q) * 26) + ')'); l.style.opacity = q; });
  });
  var arroba = L.el('div', '', root, '', '@taival.app'); arroba.id = 'arroba';
  tl.fromTo(arroba, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, ease: 'expo.out', immediateRender: false }, 34.1);

  /* luz en los cortes */
  L.paso(3.55, .3); L.destello(960, 3.55, .7); // sin rayas de luz sobre la pantalla, la medalla ni el logo
  L.fuga(11.0);
  L.estallido(540, 850, 24.55, 46, 7);
  
  tl.to(reloj, { t: DUR, duration: DUR, ease: 'none', onUpdate: function () { cuadros.forEach(function (f) { f(reloj.t); }); if (window.lienzoRender && !window.__sinLienzo) window.lienzoRender(reloj.t); } }, 0);
  cuadros.forEach(function (f) { f(0); });
  if (window.lienzoRender) window.lienzoRender(0);
})();
