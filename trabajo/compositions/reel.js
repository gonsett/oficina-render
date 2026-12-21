// Reel «Saliste antes que el sol»: un solo timeline pausado. La escena 3D está en lienzo.js; acá van app, medalla y cierre.
(function () {
  var DUR = 38, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR });
  var I = 'compositions/img/';
  if (window.BASE_IMG) I = window.BASE_IMG;
  function cap(id, z, html) { var c = L.el('div', 'capa', root, 'z-index:' + z, html || ''); c.id = id; return c; }
  function corre(desde, hasta, f) { var o = { k: 0 }; tl.fromTo(o, { k: 0 }, { k: 1, duration: hasta - desde, ease: 'none', immediateRender: false, onUpdate: function () { f(desde + o.k * (hasta - desde)); } }, desde); }
  function visible(e, desde, hasta) { tl.set(e, { visibility: 'hidden' }, 0); tl.set(e, { visibility: 'visible' }, desde); if (hasta < DUR) tl.set(e, { visibility: 'hidden' }, hasta); }

  var techo = L.el('div', '', root); techo.id = 'techo';
  visible(techo, 0, 7); tl.to(techo, { opacity: .45, duration: 3, ease: 'none' }, 3);
  tl.set(techo, { opacity: .9 }, 13.5); tl.set(techo, { visibility: 'visible' }, 13.5); tl.set(techo, { visibility: 'hidden' }, 25.2);

  var velo = L.el('div', '', root); velo.id = 'velo'; visible(velo, 13.4, 25.2);
  tl.fromTo(velo, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, 13.4); tl.fromTo(velo, { opacity: 1 }, { opacity: 0, duration: .5, immediateRender: false }, 24.7);

  /* ---------- la app (7–11 s) ---------- */
  var M = window.MAPA;
  var app = cap('app', 5,
    '<div class="luz"></div>' +
    '<svg class="cinta" viewBox="0 0 1080 1920"><path class="c1" pathLength="1000" d="M-40 1560 C 170 1500, 90 1120, 330 1010 S 900 960, 870 700 S 960 430, 1140 380"/></svg>' +
    '<div class="cel"><i class="b b1"></i><i class="b b2"></i><i class="b b3"></i><i class="b b4"></i><div class="pantalla" data-pantalla="registro">' +
      '<div class="estado"><b>6:31</b><span>5G ▮▮▮ 84%</span></div><div class="isla"></div>' +
      '<div class="cab"><div><h2>Salida en curso</h2><p>Lunes 7 de diciembre · empezó 6:12</p></div><em><i></i>GPS</em></div>' +
      '<div class="mapa"><svg viewBox="0 0 660 380"><path class="verde" d="' + M.verde + '"/><g class="calles"><path d="' + M.calles + '"/></g><path class="aven" d="' + M.aven + '"/><path class="rec" pathLength="1000" d="' + M.ruta + '"/><circle cx="' + M.ini[0] + '" cy="' + M.ini[1] + '" r="11" class="ini"/><circle class="yo" r="14" cx="' + M.fin[0] + '" cy="' + M.fin[1] + '"/></svg><span>Parque y avenida del barrio</span><u>© OpenStreetMap</u></div>' +
      '<div class="km"><b id="appKm">3,41</b><span>km</span></div>' +
      '<div class="tres"><div><b id="appT">18:49</b><span>Tiempo</span></div><div><b>5\'30"</b><span>Ritmo /km</span></div><div><b>212</b><span>Calorías</span></div></div>' +
      '<div class="parc"><div><span>Kilómetro 1</span><i style="width:74%"></i><b>5\'38"</b></div><div><span>Kilómetro 2</span><i style="width:88%"></i><b>5\'27"</b></div><div><span>Kilómetro 3</span><i style="width:92%"></i><b>5\'25"</b></div></div>' +
      '<div class="ruta"><img src="' + I + 'medalla.webp" alt=""><div><small>Tu ruta activa</small><b>La Gran Muralla</b><p>Mutianyu · esta salida ya suma</p></div></div>' +
      '<div class="boton">Pausar</div>' +
    '</div></div>');
  visible(app, 7, 11);
  tl.fromTo('#app .cel', { y: 190, scale: .9, rotationY: -16, rotationX: 6, opacity: 0, filter: 'blur(14px)' }, { y: 0, scale: 1, rotationY: -6, rotationX: 2, opacity: 1, filter: 'blur(0px)', duration: .6, ease: 'expo.out', immediateRender: false }, 7);
  tl.to('#app .cel', { rotationY: 5, rotationX: 0, scale: 1.035, duration: 3.4, ease: 'none' }, 7.6);
  tl.fromTo('#app .c1', { strokeDashoffset: 1000 }, { strokeDashoffset: 0, duration: 3.6, ease: 'power1.out', immediateRender: false }, 7);
  var km = app.querySelector('#appKm'), tm = app.querySelector('#appT'), rec = app.querySelector('.rec'), yo = app.querySelector('.yo');
  corre(7, 11, function (t) {
    var s = t - 7;
    km.textContent = (3.4155 + s / 330).toFixed(2).replace('.', ',');
    var seg = 1129 + Math.floor(s); tm.textContent = Math.floor(seg / 60) + ':' + ('0' + seg % 60).slice(-2);
    var k = .84 + s * .012; rec.style.strokeDashoffset = 1000 * (1 - k);
    var p = rec.getPointAtLength(rec.getTotalLength() * k); yo.setAttribute('cx', p.x); yo.setAttribute('cy', p.y);
  });
  rec.style.strokeDashoffset = 160;

  /* ---------- la medalla sale del sol (25–29,5) y queda con la línea (29,5–33,5) ---------- */
  var r = L.azar(17), polvo = '';
  for (var n = 0; n < 90; n++) { var tam = 3 + r() * 9; polvo += '<i style="left:' + (r() * 1080) + 'px;top:' + (500 + r() * 1300) + 'px;width:' + tam + 'px;height:' + tam + 'px;opacity:' + (.25 + r() * .65) + '"></i>'; }
  var gm = function (id, x2, stops) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="1">' + stops.map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"/>'; }).join('') + '</linearGradient>'; };
  var moneda = '<svg class="moneda" viewBox="0 0 900 900"><defs>' +
    gm('mCanto', 0, [[0, '#fff0bd'], [.14, '#c8902f'], [.3, '#6b4210'], [.47, '#e9b552'], [.52, '#fff6d2'], [.6, '#b37a22'], [.8, '#56340c'], [1, '#d9a445']]) +
    gm('mAro', 1, [[0, '#fff3c4'], [.3, '#b98328'], [.55, '#f4cd72'], [.8, '#7a4c13'], [1, '#e8b85a']]) +
    '<linearGradient id="mBr" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="300" y2="90"><stop offset="0" stop-color="#fff2cc" stop-opacity="0"/><stop offset=".5" stop-color="#fff2cc" stop-opacity=".38"/><stop offset="1" stop-color="#fff2cc" stop-opacity="0"/></linearGradient>' +
    '<clipPath id="mCl"><circle cx="450" cy="450" r="446"/></clipPath></defs>' +
    '<path class="canto" fill="url(#mCanto)"/><path class="estrias" fill="none" stroke="rgba(48,26,4,.55)" stroke-width="3"/><path class="filo" fill="none" stroke="#ffe9ae" stroke-width="3"/>' +
    '<g class="frente"><image href="' + I + 'medalla.webp" width="900" height="900"/><g clip-path="url(#mCl)"><rect class="br" x="0" y="-100" width="300" height="1100" fill="url(#mBr)" style="mix-blend-mode:screen"/></g><circle cx="450" cy="450" r="447" fill="none" stroke="url(#mAro)" stroke-width="5"/></g></svg>';
  cap('fondoFin', 4);
  var med = cap('med', 6,
    '<div class="rayos"></div><div class="aura"></div>' +
    '<div class="caja">' + moneda + '<div class="sol"></div></div>' +
    '<div class="polvo">' + polvo + '</div>');
  visible(med, 25, 33.25);
  var fondo = document.getElementById('fondoFin'); visible(fondo, 29.5, 33.25);
  tl.fromTo(fondo, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, 29.5); tl.set(fondo, { visibility: 'hidden' }, 33.25);
  // el disco de sol arranca donde está el sol del cielo (540, 690) y viene a cámara
  tl.fromTo('#med .caja', { x: 0, y: -270, scale: .2 }, { x: 0, y: 0, scale: 1, duration: 1.25, ease: 'power3.inOut', immediateRender: false }, 25);
  tl.fromTo('#med .sol', { opacity: 1 }, { opacity: 0, duration: .75, ease: 'power2.inOut', immediateRender: false }, 25.85);
  tl.fromTo('#med .moneda', { opacity: 0 }, { opacity: 1, duration: .45, immediateRender: false }, 25.55);
  tl.fromTo('#med .rayos', { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'expo.out', immediateRender: false }, 25.9);
  tl.fromTo('#med .rayos', { rotation: 0 }, { rotation: 22, duration: 8, ease: 'none', immediateRender: false }, 25.5);
  tl.fromTo('#med .aura', { opacity: 0 }, { opacity: 1, duration: .9, immediateRender: false }, 25);
  tl.fromTo('#med .polvo', { y: 160, opacity: 0 }, { y: -40, opacity: 1, duration: 2, ease: 'power1.out', immediateRender: false }, 25.6);
  tl.to('#med .polvo', { y: -260, duration: 6, ease: 'none' }, 27.6);
  tl.to('#med .caja', { y: -210, scale: .86, duration: 1, ease: 'power3.inOut' }, 29.5);
  tl.to('#med .moneda', { filter: 'brightness(.92)', duration: 1 }, 29.6);
  tl.to('#med .rayos', { opacity: .3, duration: 1 }, 29.5);
  tl.to('#med .aura', { opacity: .55, y: -210, duration: 1 }, 29.5);
  // match-cut al farol: la medalla se cierra sobre la llama y corta
  tl.to('#med .caja', { y: -506, scale: .22, duration: .17, ease: 'power3.in' }, 33.08);
  tl.to('#med .rayos, #med .aura, #med .polvo, #tramo', { opacity: 0, duration: .15 }, 33.1);
  L.golpe('#med', 26.05, 10);
  // grados en Y: a los 30,25 s muestra el canto a ~26°
  var GIRO = [[25, 0], [26, 0], [27.3, -16], [28.6, 6], [29.5, 3], [30.2, 27], [31.6, 24], [32.4, 18], [33.3, 6]];
  function giro(t) { var i = 0; while (i < GIRO.length - 2 && t > GIRO[i + 1][0]) i++; var a = GIRO[i], b = GIRO[i + 1], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u); }
  var mo = med.querySelector('.moneda'), mC = mo.querySelector('.canto'), mE = mo.querySelector('.estrias'), mF = mo.querySelector('.filo'), mFr = mo.querySelector('.frente'), mBr = mo.querySelector('.br');
  function medalla(t) {
    var a = giro(t) * Math.PI / 180, k = Math.cos(a), h = Math.sin(a) * 56, R = 449, rx = R * k, xf = 450 + h, xb = 450 - h, s = h >= 0 ? 0 : 1;
    // silueta extruida: semielipse de atrás + banda + semielipse de adelante
    mC.setAttribute('d', 'M' + xb + ' ' + (450 - R) + 'A' + rx + ' ' + R + ' 0 0 ' + s + ' ' + xb + ' ' + (450 + R) + 'L' + xf + ' ' + (450 + R) + 'A' + rx + ' ' + R + ' 0 0 ' + s + ' ' + xf + ' ' + (450 - R) + 'Z');
    var e = ''; for (var g = -84; g <= 84; g += 2.4) { var q = g * Math.PI / 180, x = (h >= 0 ? -1 : 1) * rx * Math.cos(q), y = 450 + R * Math.sin(q); e += 'M' + (xb + x) + ' ' + y + 'L' + (xf + x) + ' ' + y; }
    mE.setAttribute('d', e);
    mF.setAttribute('d', 'M' + xb + ' ' + (450 - R) + 'A' + rx + ' ' + R + ' 0 0 ' + s + ' ' + xb + ' ' + (450 + R));
    mFr.setAttribute('transform', 'translate(' + xf + ' 450) scale(' + k + ' 1) translate(-450 -450)');
    mBr.setAttribute('transform', 'translate(' + (-420 + 620 + (giro(t) - 4) * 24) + ' 0) skewX(-14)');
  }
  corre(25, 33.3, medalla); medalla(25);

  var gesto = 'M110 1600 C 250 1600, 250 1450, 390 1440 S 520 1560, 650 1500 S 760 1320, 970 1330';
  var tramo = cap('tramo', 7,
    '<svg viewBox="0 0 1080 1920"><path class="g2" pathLength="1000" d="' + gesto + '"/><path class="g1" pathLength="1000" d="' + gesto + '"/>' +
    '<g class="p0"><circle cx="110" cy="1600" r="24" class="aro"/><circle cx="110" cy="1600" r="10"/></g><g class="p1"><circle cx="970" cy="1330" r="24" class="aro"/><circle cx="970" cy="1330" r="10"/></g></svg>' +
    '<span class="e0">KM 0<small>TU BARRIO</small></span><span class="e1">LA META<small>GRAN MURALLA</small></span>');
  visible(tramo, 29.5, 33.25);
  tl.fromTo('#tramo path', { strokeDashoffset: 1000 }, { strokeDashoffset: 0, duration: 2.2, ease: 'power1.inOut', immediateRender: false }, 29.6);
  L.entra(tramo.querySelector('.e0'), 29.8); L.entra(tramo.querySelector('.e1'), 31.3);
  tl.set('#tramo .p1', { opacity: 0 }, 0);
  tl.fromTo('#tramo .p1', { opacity: 0 }, { opacity: 1, duration: .3, immediateRender: false }, 31.6);

  /* ---------- cierre: el último farol (33,5–38) ---------- */
  var fin = cap('fin', 8,
    '<div class="alba"></div>' +
    '<div class="punto"><i></i></div>' +
    '<div class="logo"><span>T</span><span>A</span><span>I</span><span>V</span><span>A</span><span>L</span></div>' +
    '<p class="frase">Mañana sale <b>otra vez.</b></p>');
  visible(fin, 33.25, DUR);
  L.entra(fin.querySelector('.frase'), 34);
  // clic: se apaga
  tl.fromTo('#fin .punto', { opacity: 0, x: 0, y: 0, scale: .4 }, { opacity: 1, scale: 1.5, duration: .25, ease: 'back.out(2)', immediateRender: false }, 35.0);
  tl.fromTo('#fin .logo span', { opacity: 0, filter: 'blur(14px)', y: 26 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: .6, ease: 'expo.out', stagger: .06, immediateRender: false }, 35.45);
  // el punto viaja hasta su lugar: sobre la última A
  tl.to('#fin .punto', { x: 191, y: 278, scale: 1, duration: .7, ease: 'power3.inOut' }, 35.35);
  tl.fromTo('#fin .punto i', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2)', immediateRender: false }, 36.05);
  tl.fromTo('#fin .alba', { opacity: 0, y: 200 }, { opacity: 1, y: 0, duration: 4.4, ease: 'sine.out', immediateRender: false }, 33.25);

  /* ---------- rótulos, títulos y luz ---------- */
  L.micros([['6:12 · LUNES', 'TU CIUDAD', .1, 7], ['EN CURSO', 'TU SALIDA', 7.1, 11], ['AMANECER', 'TU CIUDAD', 11.1, 12.45], ['AMANECER', 'MUTIANYU', 12.45, 25], ['LA GRAN MURALLA', 'TU MEDALLA', 25.3, 33.25]]);
  var TIT = L.titulos([
    [134, ['<em>6:12.</em> Todavía', 'es de noche.'], .2, 2.35, 280],
    [142, ['Y tú ya', '<em class="acento">saliste.</em>'], 2.55, 6.85, 280],
    [134, ['<em>Amanece</em>', 'en tu barrio.'], 11.05, 12.45, 280],
    [112, ['La Gran Muralla,', '<em>antes del desayuno.</em>'], 13.7, 18.2, 280],
    [112, ['Cada kilómetro tuyo,', '<em class="acento">una torre más.</em>'], 19.6, 24.7, 280],
    [124, ['Ganaste', '<em>la medalla.</em>'], 26.15, 29.45, 1490]
  ]);
  TIT[2].classList.add('calido'); TIT[3].classList.add('calido');
  [7, 11, 29.5].forEach(function (t) { L.fuga(t - .12); if (t !== 11) L.destello(960, t - .04, .9, true); L.paso(t, .45); });
  L.paso(33.25, .4);
  L.paso(12.45, .62); L.paso(13.45, .18);
  L.paso(26.05, .7); L.destello(960, 26.05, 1); L.estallido(540, 960, 26.05, 70, 7);
  L.destello(565, 34.95, .8, true);

  tl.to({}, { duration: DUR, ease: 'none', onUpdate: function () { if (window.lienzoRender) window.lienzoRender(tl.time()); } }, 0);
  if (window.lienzoRender) window.lienzoRender(0);
})();
