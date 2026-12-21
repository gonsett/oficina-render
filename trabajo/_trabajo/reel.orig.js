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

  /* ---------- la app (7–11 s) ---------- */
  var calles = '';
  for (var i = 0; i < 12; i++) calles += '<path d="M' + (i * 62 - 20) + ' -10 l60 420" />';
  for (var j = 0; j < 9; j++) calles += '<path d="M-10 ' + (j * 52) + ' l680 -70" />';
  var app = cap('app', 5,
    '<div class="luz"></div>' +
    '<svg class="cinta" viewBox="0 0 1080 1920"><path class="c1" pathLength="1000" d="M-40 1560 C 170 1500, 90 1120, 330 1010 S 900 960, 870 700 S 960 430, 1140 380"/></svg>' +
    '<div class="cel"><i class="b b1"></i><i class="b b2"></i><i class="b b3"></i><i class="b b4"></i><div class="pantalla" data-pantalla="registro">' +
      '<div class="estado"><b>6:31</b><span>5G ▮▮▮ 84%</span></div><div class="isla"></div>' +
      '<div class="cab"><div><h2>Salida en curso</h2><p>Lunes 7 de diciembre · empezó 6:12</p></div><em><i></i>GPS</em></div>' +
      '<div class="mapa"><svg viewBox="0 0 660 380"><g class="calles">' + calles + '</g><path class="rec" pathLength="1000" d="M50 340 L96 270 L214 256 L232 172 L356 158 L372 92 L470 80 L512 140 L604 122"/><circle cx="50" cy="340" r="11" class="ini"/><circle class="yo" r="14" cx="540" cy="134"/></svg><span>Parque y avenida del barrio</span></div>' +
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
  var canto = ''; for (var c = 16; c >= 1; c--) canto += '<img class="canto" style="transform:translateZ(' + (-c * 2.6) + 'px)" src="' + I + 'medalla.webp" alt="">';
  cap('fondoFin', 4);
  var med = cap('med', 6,
    '<div class="rayos"></div><div class="aura"></div>' +
    '<div class="caja"><div class="giro">' + canto + '<img class="cara" src="' + I + 'medalla.webp" alt=""><div class="brillo"></div><div class="sol"></div></div></div>' +
    '<div class="polvo">' + polvo + '</div>');
  visible(med, 25, 33.5);
  var fondo = document.getElementById('fondoFin'); visible(fondo, 29.5, DUR);
  tl.fromTo(fondo, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, 29.5);
  // el disco de sol arranca donde está el sol del cielo (540, 690) y viene a cámara
  tl.fromTo('#med .caja', { x: 0, y: -270, scale: .2 }, { x: 0, y: 0, scale: 1, duration: 1.25, ease: 'power3.inOut', immediateRender: false }, 25);
  tl.fromTo('#med .sol', { opacity: 1 }, { opacity: 0, duration: .75, ease: 'power2.inOut', immediateRender: false }, 25.85);
  tl.fromTo('#med .cara, #med .canto', { opacity: 0 }, { opacity: 1, duration: .45, immediateRender: false }, 25.55);
  tl.fromTo('#med .rayos', { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'expo.out', immediateRender: false }, 25.9);
  tl.fromTo('#med .rayos', { rotation: 0 }, { rotation: 22, duration: 8, ease: 'none', immediateRender: false }, 25.5);
  tl.fromTo('#med .aura', { opacity: 0 }, { opacity: 1, duration: .9, immediateRender: false }, 25);
  tl.fromTo('#med .giro', { rotationY: 0 }, { rotationY: -24, duration: 1.4, ease: 'power2.inOut', immediateRender: false }, 26);
  tl.to('#med .giro', { rotationY: 17, duration: 2.1, ease: 'sine.inOut' }, 27.4);
  tl.fromTo('#med .brillo', { backgroundPosition: '180% 0%' }, { backgroundPosition: '-80% 0%', duration: 1.8, ease: 'power1.inOut', immediateRender: false }, 26.4);
  tl.fromTo('#med .polvo', { y: 160, opacity: 0 }, { y: -40, opacity: 1, duration: 2, ease: 'power1.out', immediateRender: false }, 25.6);
  tl.to('#med .polvo', { y: -260, duration: 6, ease: 'none' }, 27.6);
  tl.to('#med .giro', { rotationY: 0, duration: .9, ease: 'power3.inOut' }, 29.5);
  tl.to('#med .caja', { y: -210, scale: .86, duration: 1, ease: 'power3.inOut' }, 29.5);
  tl.to('#med .cara', { filter: 'brightness(.82)', duration: 1 }, 29.6);
  tl.to('#med .rayos', { opacity: .3, duration: 1 }, 29.5);
  tl.to('#med .aura', { opacity: .55, y: -210, duration: 1 }, 29.5);
  L.golpe('#med', 26.05, 10);

  var gesto = 'M110 1600 C 250 1600, 250 1450, 390 1440 S 520 1560, 650 1500 S 760 1320, 970 1330';
  var tramo = cap('tramo', 7,
    '<svg viewBox="0 0 1080 1920"><path class="g2" pathLength="1000" d="' + gesto + '"/><path class="g1" pathLength="1000" d="' + gesto + '"/>' +
    '<g class="p0"><circle cx="110" cy="1600" r="24" class="aro"/><circle cx="110" cy="1600" r="10"/></g><g class="p1"><circle cx="970" cy="1330" r="24" class="aro"/><circle cx="970" cy="1330" r="10"/></g></svg>' +
    '<span class="e0">KM 0<small>TU BARRIO</small></span><span class="e1">LA META<small>GRAN MURALLA</small></span>');
  visible(tramo, 29.5, 33.5);
  tl.fromTo('#tramo path', { strokeDashoffset: 1000 }, { strokeDashoffset: 0, duration: 2.2, ease: 'power1.inOut', immediateRender: false }, 29.6);
  L.entra(tramo.querySelector('.e0'), 29.8); L.entra(tramo.querySelector('.e1'), 31.3);
  tl.set('#tramo .p1', { opacity: 0 }, 0);
  tl.fromTo('#tramo .p1', { opacity: 0 }, { opacity: 1, duration: .3, immediateRender: false }, 31.6);

  /* ---------- cierre: el último farol (33,5–38) ---------- */
  var fin = cap('fin', 8,
    '<div class="alba"></div>' +
    '<svg class="hilo" viewBox="0 0 1080 1920"><path class="h" pathLength="1000" d="M-30 1500 C 170 1505, 320 1446, 540 1446"/></svg>' +
    '<div class="farol"><div class="halo"></div><img class="off" src="' + I + 'farol-off.webp" alt=""><img class="on" src="' + I + 'farol-on.webp" alt=""></div>' +
    '<div class="punto"><i></i></div>' +
    '<div class="logo"><span>T</span><span>A</span><span>I</span><span>V</span><span>A</span><span>L</span></div>' +
    '<p class="frase">Mañana sale <b>otra vez.</b></p>');
  visible(fin, 33.5, DUR);
  tl.fromTo('#fin .farol', { opacity: 0, scale: 1.08, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .55, ease: 'expo.out', immediateRender: false }, 33.5);
  tl.fromTo('#fin .h', { strokeDashoffset: 1000 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power1.inOut', immediateRender: false }, 33.5);
  L.entra(fin.querySelector('.frase'), 34);
  // clic: se apaga
  tl.fromTo('#fin .on, #fin .halo', { opacity: 1 }, { opacity: 0, duration: .07, immediateRender: false }, 34.95);
  tl.fromTo('#fin .punto', { opacity: 0, x: 0, y: 0, scale: .4 }, { opacity: 1, scale: 1.5, duration: .25, ease: 'back.out(2)', immediateRender: false }, 35.0);
  tl.to('#fin .h', { strokeDashoffset: -1000, duration: .7, ease: 'power2.in' }, 35.0);
  tl.to('#fin .farol', { opacity: 0, filter: 'blur(10px)', duration: .55 }, 35.15);
  tl.fromTo('#fin .logo span', { opacity: 0, filter: 'blur(14px)', y: 26 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: .6, ease: 'expo.out', stagger: .06, immediateRender: false }, 35.45);
  // el punto viaja hasta su lugar: sobre la última A
  tl.to('#fin .punto', { x: 191, y: 278, scale: 1, duration: .7, ease: 'power3.inOut' }, 35.35);
  tl.fromTo('#fin .punto i', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: .4, ease: 'back.out(2)', immediateRender: false }, 36.05);
  tl.fromTo('#fin .alba', { opacity: 0, y: 200 }, { opacity: 1, y: 0, duration: 4.4, ease: 'sine.out', immediateRender: false }, 33.5);

  /* ---------- rótulos, títulos y luz ---------- */
  L.micros([['6:12 · LUNES', 'TU CIUDAD', .1, 7], ['EN CURSO', 'TU SALIDA', 7.1, 11], ['AMANECER', 'MUTIANYU', 11.1, 25], ['LA GRAN MURALLA', 'TU MEDALLA', 25.3, 33.5]]);
  L.titulos([
    [134, ['<em>6:12.</em> Todavía', 'es de noche.'], .2, 2.35, 280],
    [142, ['Y tú ya', '<em class="acento">saliste.</em>'], 2.55, 6.85, 280],
    [112, ['La Gran Muralla,', '<em>antes del desayuno.</em>'], 13.7, 18.2, 280],
    [112, ['Cada kilómetro tuyo,', '<em class="acento">una torre más.</em>'], 19.6, 24.7, 280],
    [124, ['Ganaste', '<em>la medalla.</em>'], 26.15, 29.45, 1490]
  ]);
  [7, 11, 29.5, 33.5].forEach(function (t) { L.fuga(t - .12); L.destello(t === 11 ? 1110 : 960, t - .04, .9, t !== 11); L.paso(t, .45); });
  L.destello(1030, 11.9, 1); L.paso(13.45, .18);
  L.destello(690, 25, .9); L.paso(26.05, .7); L.destello(960, 26.05, 1); L.estallido(540, 960, 26.05, 70, 7);
  L.destello(565, 34.95, .8, true);

  tl.to({}, { duration: DUR, ease: 'none', onUpdate: function () { if (window.lienzoRender) window.lienzoRender(tl.time()); } }, 0);
  if (window.lienzoRender) window.lienzoRender(0);
})();
