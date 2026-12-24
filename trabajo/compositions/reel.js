// «Todo quieto, menos tú»: textos, app, medalla y cierre. La escena 3D vive en lienzo.js.
(function () {
  var DUR = 36, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR });

  var techo = L.el('div', '', root); techo.id = 'techo';
  var piso = L.el('div', '', root); piso.id = 'piso';

  // Gancho puesto desde el cuadro 0: sin fundido desde negro.
  var negro = document.getElementById('negro');
  tl.getTweensOf(negro).forEach(function (w) { if (w.startTime() === 0) w.kill(); }); negro.style.opacity = 0;

  // ── Contador ──
  var cont = L.el('div', '', root, '', '<div class="n"><b id="kmN">0,00</b><span>km</span></div><small>sin nadie alrededor</small>'); cont.id = 'contador';

  // ── Teléfono con la app ──
  var cel = L.el('div', 'capa', root); cel.id = 'celular';
  var tel = L.el('div', '', cel); tel.id = 'tel';
  var img = L.el('img', '', tel); img.src = 'compositions/img/telefono.webp'; img.id = 'marco';
  var p = L.el('div', '', tel); p.id = 'pantalla'; p.setAttribute('data-pantalla', 'camino-de-santiago-actividad');
  p.innerHTML =
    '<div class="estado"><span>8:42</span><i class="bat"><u></u></i></div>' +
    '<div class="cab"><div class="wm">TAIV<em>A</em>L</div><div class="pill"><s></s>Grabar</div></div>' +
    '<div class="tabs"><b>Carrera</b><span>Bici</span><span>Patín</span></div>' +
    '<canvas id="mapa" width="640" height="440"></canvas>' +
    '<div class="ruta">En curso · Camino de Santiago ›</div>' +
    '<div class="num"><strong id="kmC">623,0</strong><span>de 780 km</span></div>' +
    '<div class="barra"><i id="llena"></i><u id="cursor"></u></div><div class="ext"><span>Saint-Jean</span><span>Santiago</span></div>' +
    '<div class="act" id="act"><div class="f"><b>Carrera del viernes</b><span>25 dic · 8:10</span></div><div class="d"><p><b>5,00</b><span>km</span></p><p><b>31:40</b><span>tiempo</span></p><p><b>6\'20"</b><span>ritmo /km</span></p></div></div>' +
    '<div class="boton">Salir ahora<i></i></div>' +
    '<div class="noti" id="noti"><div class="ico"><svg viewBox="0 0 60 60" width="60" height="60"><path d="M12 48 L30 16 L48 48" fill="none" stroke="#f4f4f2" stroke-width="6" stroke-linejoin="round"/><circle cx="30" cy="9" r="5" fill="#ff3b1f"/></svg></div><div><small>Taival · ahora</small><p>Carrera del viernes sumada: <b>5,00 km</b> avanzaron en tu ruta.</p></div></div>' +
    '<div class="vidrio"></div>';

  // Mapa de relieve de la app (sombreado propio, determinista) con la ruta
  var mapa = p.querySelector('#mapa'), mg = mapa.getContext('2d');
  var relieve = (function () {
    var c = document.createElement('canvas'); c.width = 640; c.height = 440; var g = c.getContext('2d'), d = g.createImageData(640, 440);
    function h2(i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }
    function n(x, y) { var i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; }
    function h(x, y) { var v = 0, a = 1, f = 1 / 110; for (var k = 0; k < 5; k++) { v += a * (1 - Math.abs(n(x * f + k * 7, y * f) * 2 - 1)); a *= .5; f *= 2.1; } return v; }
    for (var y = 0; y < 440; y++) for (var x = 0; x < 640; x++) {
      var a = h(x, y), l = Math.max(-1, Math.min(1, (a - h(x + 2.5, y + 2.5)) * 5.5)), o = (y * 640 + x) * 4, borde = Math.min(1, y / 70, (440 - y) / 90);
      var v = 30 + l * 40 + (a - 1) * 18;
      d.data[o] = 10 + (v + 4) * borde; d.data[o + 1] = 10 + (v - 1) * borde; d.data[o + 2] = 11 + (v - 5) * borde; d.data[o + 3] = 255;
    }
    g.putImageData(d, 0, 0); return c;
  })();
  var via = [[34, 150], [80, 190], [130, 168], [178, 224], [236, 214], [280, 262], [346, 240], [392, 276], [440, 252], [478, 214], [524, 236], [566, 196], [606, 208]];
  var fina = [];
  for (var i = 0; i < via.length - 1; i++) { var a = via[Math.max(0, i - 1)], b = via[i], c = via[i + 1], d = via[Math.min(via.length - 1, i + 2)]; for (var k = 0; k < 14; k++) { var u = k / 14, u2 = u * u, u3 = u2 * u; fina.push([0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u3); })); } }
  fina.push(via[via.length - 1]);
  function dibujarMapa(km) {
    mg.drawImage(relieve, 0, 0);
    var n = Math.floor((fina.length - 1) * (.66 + (km - 623) / 5 * .1));
    function traza(a, b, w, col, sombra) { mg.beginPath(); for (var i = a; i <= b; i++) mg[i === a ? 'moveTo' : 'lineTo'](fina[i][0], fina[i][1]); mg.lineWidth = w; mg.strokeStyle = col; mg.lineCap = mg.lineJoin = 'round'; mg.shadowColor = '#ff3b1f'; mg.shadowBlur = sombra || 0; mg.stroke(); mg.shadowBlur = 0; }
    traza(n, fina.length - 1, 4, 'rgba(236,236,232,.4)');
    traza(0, n, 9, '#ff3b1f', 22);
    var q = fina[n];
    mg.fillStyle = '#f4f4f2'; mg.beginPath(); mg.arc(q[0], q[1], 13, 0, 7); mg.fill(); mg.fillStyle = '#ff3b1f'; mg.beginPath(); mg.arc(q[0], q[1], 8, 0, 7); mg.fill();
    var fin = fina[fina.length - 1]; mg.fillStyle = '#0a0a0b'; mg.strokeStyle = '#f4f4f2'; mg.lineWidth = 3; mg.beginPath(); mg.arc(fin[0] - 4, fin[1], 19, 0, 7); mg.fill(); mg.stroke(); mg.fillStyle = '#f4f4f2'; mg.font = '500 22px Titulos'; mg.textAlign = 'center'; mg.fillText('M', fin[0] - 4, fin[1] + 8);
    var txt = km >= 627.95 ? 'TÚ · O CEBREIRO' : 'TÚ · LA FABA'; mg.font = '500 25px Titulos'; var w = mg.measureText(txt).width + 34;
    var bx = Math.min(q[0] - w / 2, 626 - w);
    mg.fillStyle = 'rgba(10,10,11,.88)'; mg.beginPath(); mg.roundRect(bx, q[1] - 74, w, 44, 22); mg.fill(); mg.fillStyle = '#f4f4f2'; mg.fillText(txt, bx + w / 2, q[1] - 43);
  }

  // Borde de nieve delante del teléfono (queda hundido en la nieve del muro)
  var labio = L.el('canvas', '', cel); labio.id = 'labio'; labio.width = 1080; labio.height = 200;
  (function () {
    var g = labio.getContext('2d'), r = L.azar(33);
    function h(x, f, s) { var v = x / f, i = Math.floor(v), u = v - i; function n(k) { var q = Math.sin(k * 127.1 + s) * 43758.5453; return q - Math.floor(q); } u = u * u * (3 - 2 * u); return n(i) * (1 - u) + n(i + 1) * u; }
    function arriba(x) { return 84 - h(x, 130, 1) * 16 - h(x, 41, 2) * 6 - 6 * Math.exp(-Math.pow((x - 540) / 420, 4)); }
    function abajo(x) { return 134 + h(x, 90, 3) * 26 + h(x, 27, 4) * 9; }
    g.beginPath(); g.moveTo(-20, arriba(-20)); for (var x = -20; x <= 1100; x += 6) g.lineTo(x, arriba(x)); for (x = 1100; x >= -20; x -= 6) g.lineTo(x, abajo(x)); g.closePath();
    var gr = g.createLinearGradient(0, 62, 0, 165); gr.addColorStop(0, '#e3e9f3'); gr.addColorStop(.28, '#c3ccdc'); gr.addColorStop(.75, '#8f9bb2'); gr.addColorStop(1, '#6c7890');
    g.shadowColor = 'rgba(5,8,14,.55)'; g.shadowBlur = 20; g.shadowOffsetY = 12; g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent'; g.save(); g.clip();
    g.filter = 'blur(9px)'; for (var k = 0; k < 90; k++) { var cx = r() * 1100, cy = 80 + r() * 60; g.fillStyle = r() < .5 ? 'rgba(238,243,250,.35)' : 'rgba(95,108,135,.22)'; g.beginPath(); g.ellipse(cx, cy, 18 + r() * 40, 7 + r() * 10, 0, 0, 7); g.fill(); }
    g.filter = 'none'; for (k = 0; k < 1800; k++) { g.fillStyle = r() < .6 ? 'rgba(255,255,255,' + (.2 + r() * .55) + ')' : 'rgba(90,104,132,.3)'; g.fillRect(r() * 1080, 62 + r() * 100, 1.6, 1.6); }
    g.restore();
  })();

  // ── Medalla: rótulo y copo que se derrite ──
  var med = L.el('div', '', root, '', '<b>Camino de Santiago</b><span>Te faltan <em>152 km</em> para ganarla.</span>'); med.id = 'medRot';
  var copoS = L.el('div', '', root); copoS.id = 'copoS';
  var copo = L.el('div', '', root); copo.id = 'copo';
  var copoC = L.el('canvas', '', copo); copoC.width = copoC.height = 160;
  (function () { // grumos translúcidos, como la nieve de la escena; abajo toma la luz cálida del bronce
    var g = copoC.getContext('2d'), r = L.azar(57);
    function grumo(x, y, rad, col, a) { var gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(' + col + ',' + a + ')'); gr.addColorStop(.55, 'rgba(' + col + ',' + a * .6 + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
    var lob = [[80, 80, 27], [60, 72, 18], [100, 68, 15], [97, 96, 18], [66, 100, 15], [83, 56, 14], [54, 90, 10]];
    lob.forEach(function (l) { grumo(l[0], l[1], l[2] * 1.3, '232,239,250', .4); });
    for (var i = 0; i < 230; i++) { var l = lob[r() * lob.length | 0], a = r() * 7, d = Math.sqrt(r()) * l[2], x = l[0] + Math.cos(a) * d, y = l[1] + Math.sin(a) * d; grumo(x, y, 2.5 + r() * 7, r() < .3 ? '176,190,216' : '248,250,255', .3 + r() * .45); }
    for (var j = 0; j < 110; j++) { var b = r() * 7, e = 25 + r() * 29; grumo(80 + Math.cos(b) * e, 80 + Math.sin(b) * e, 1.2 + r() * 3.8, '240,245,252', .3 + r() * .5); } // borde deshilachado
    g.globalCompositeOperation = 'source-atop'; // un solo degradado: blanco arriba, reflejo cálido del bronce abajo
    var lg = g.createLinearGradient(64, 45, 96, 122); lg.addColorStop(0, 'rgba(255,255,255,.3)'); lg.addColorStop(.5, 'rgba(160,178,210,.12)'); lg.addColorStop(1, 'rgba(214,150,70,.55)'); g.fillStyle = lg; g.fillRect(0, 0, 160, 160);
    g.globalCompositeOperation = 'source-over';
    for (i = 0; i < 90; i++) { var q = r() * 7, m = Math.sqrt(r()) * 36; g.fillStyle = 'rgba(255,255,255,' + (.35 + r() * .65) + ')'; g.beginPath(); g.arc(78 + Math.cos(q) * m, 76 + Math.sin(q) * m, .5 + r() * 1.4, 0, 7); g.fill(); }
  })();
  var gota = L.el('div', '', root); gota.id = 'gota';

  // ── Cierre: fecha, la punta de la línea que llega a ser el punto del logo ──
  var cie = L.el('div', 'capa', root); cie.id = 'cierre';
  var fecha = L.el('div', '', cie, '', '25·12'); fecha.id = 'fecha';
  var svg = L.el('div', '', cie, '', '<svg viewBox="0 0 1080 1920" width="1080" height="1920" fill="none" stroke-linecap="round">' +
    '<g id="trazos"><path pathLength="1" d="M-60 1810 C 240 1830 300 1500 560 1530 S 990 1590 990 1330 C 990 1120 860 1010 735 1086" stroke="#ff3b1f" stroke-opacity=".22" stroke-width="44"/>' +
    '<path pathLength="1" d="M-60 1810 C 240 1830 300 1500 560 1530 S 990 1590 990 1330 C 990 1120 860 1010 735 1086" stroke="#ff3b1f" stroke-width="13"/>' +
    '<path pathLength="1" d="M-60 1810 C 240 1830 300 1500 560 1530 S 990 1590 990 1330 C 990 1120 860 1010 735 1086" stroke="#ffb19f" stroke-width="3"/></g></svg>'); svg.id = 'svgL';
  var trazos = svg.querySelectorAll('path'), punta = L.el('div', '', cie); punta.id = 'punta';
  var logo = L.el('div', '', cie, '', 'TAIVAL'.split('').map(function (c, i) { return '<b style="left:' + (150 + i * 130) + 'px">' + c + '</b>'; }).join('')); logo.id = 'logo';

  // ── Textos ──
  var T = L.titulos([
    [168, ['Todo', '<em>quieto.</em>'], 0, 2.05],
    [168, ['Menos', '<em class="acento">tú.</em>'], 2.15, 7.4],
    [132, ['Tus 5 km,', '<em>en el <em class="acento">Camino.</em></em>'], 14.3, 20.95],
    [126, ['Mientras todos', '<em class="acento">dormían.</em>'], 26.75, 30.45],
    [132, ['Hoy también', '<em class="acento">cuenta.</em>'], 30.5, DUR, 520]
  ]);
  T[3].classList.add('centro'); T[4].classList.add('centro');
  var s0 = T[0].querySelectorAll('span');
  s0.forEach(function (s) { tl.getTweensOf(s).forEach(function (w) { if (w.startTime() < 1) w.kill(); }); });
  tl.set(s0, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }, 0);
  tl.fromTo(s0, { opacity: 1 }, { opacity: 0, duration: .14, ease: 'power2.in', immediateRender: false }, 1.95);

  s0.forEach(function (s) { s.style.opacity = 1; });
  L.micros([['VIERNES 25 DIC · 8:10', 'TU CIUDAD', 0, 12.6], ['O CEBREIRO · GALICIA', 'CAMINO FRANCÉS', 14.3, 21], ['TU ACTIVIDAD', 'CAMINO DE SANTIAGO', 21.1, 26.5], ['TU PRÓXIMA MEDALLA', 'KM 628 DE 780', 26.6, 30.5]]);
  var micro0 = root.querySelectorAll('.micro'); tl.getTweensOf(micro0[0]).forEach(function (w) { if (w.startTime() === 0) w.kill(); });
  tl.set([micro0[0], micro0[1]], { opacity: 1, y: 0 }, 0); micro0[0].style.opacity = micro0[1].style.opacity = 1; tl.to([micro0[0], micro0[1]], { opacity: 0, duration: .2 }, 12.4);

  // ── Capas por tramo ──
  tl.set(techo, { opacity: 1 }, 0).set([cel, cont, med, copo, copoS, gota, cie, piso], { opacity: 0 }, 0);
  tl.to(techo, { opacity: .7, duration: .8 }, 7.4).to(techo, { opacity: 0, duration: .5 }, 12.5).to(techo, { opacity: .85, duration: .5 }, 14.1);
  L.entra(cont, 7.6); tl.set(piso, { opacity: 0 }, 7.4).to(piso, { opacity: .85, duration: .5 }, 7.6).to(piso, { opacity: 0, duration: .5 }, 12.4);
  L.sale(cont, 12.5);

  tl.set(techo, { opacity: 0 }, 21).set(cel, { opacity: 1 }, 21);
  tl.fromTo(tel, { y: 120, scale: .95, filter: 'blur(14px)', transformPerspective: 2600, rotationY: -15, rotationX: 5 }, { y: 0, scale: 1, filter: 'blur(0px)', transformPerspective: 2600, rotationY: -6, rotationX: 2, duration: .6, ease: 'expo.out', immediateRender: false }, 21);
  tl.to(tel, { rotationY: 3, rotationX: 0, duration: 4.9, ease: 'sine.inOut' }, 21.6);
  var noti = p.querySelector('#noti'), act = p.querySelector('#act');
  tl.set(noti, { y: -230, opacity: 0 }, 0).set(act, { opacity: 0, y: 30 }, 0);
  // La cabecera (marca, Grabar y pestañas) sale antes de que la notificación ocupe su lugar.
  tl.to(p.querySelectorAll('.cab, .tabs'), { opacity: 0, duration: .15, ease: 'power2.in' }, 21.84);
  tl.to(noti, { y: 0, opacity: 1, duration: .45, ease: 'back.out(1.2)' }, 22.0);
  tl.to(act, { opacity: 1, y: 0, duration: .45, ease: 'power3.out' }, 22.35);

  tl.set(cel, { opacity: 0 }, 26.5).set(techo, { opacity: 0 }, 26.5);
  L.entra(med, 27.0); L.sale(med, 30.35);
  tl.set([copo, copoS], { opacity: 0 }, 0);
  // Cae estirado y desenfocado, se posa (28,55 s), se aplasta y se vuelve agua.
  tl.fromTo(copo, { x: 700, y: 440, scaleX: 1.05, scaleY: 1.5, opacity: 0 }, { x: 585, y: 1085, scaleX: 1, scaleY: 1, opacity: 1, duration: 1.35, ease: 'sine.inOut', immediateRender: false }, 27.2);
  tl.fromTo(copoC, { rotation: -40, filter: 'blur(3.5px)' }, { rotation: 12, filter: 'blur(0.6px)', duration: 1.35, ease: 'sine.inOut', immediateRender: false }, 27.2);
  tl.fromTo(copoS, { x: 612, y: 1122, scale: 1.8, opacity: 0 }, { x: 596, y: 1108, scale: 1, opacity: 1, duration: .55, ease: 'power2.in', immediateRender: false }, 28.0);
  tl.to(copo, { y: 1093, scaleX: 1.08, scaleY: .86, duration: .4, ease: 'sine.out' }, 28.55);
  tl.to(copo, { scaleX: .6, scaleY: .3, opacity: 0, duration: .45, ease: 'power2.in' }, 28.95);
  tl.to(copoS, { opacity: 0, duration: .35 }, 29.0);
  tl.fromTo(gota, { x: 585, y: 1085, scale: .2, opacity: 0 }, { x: 585, y: 1090, scale: 1, opacity: 1, duration: .45, ease: 'power2.out', immediateRender: false }, 28.95);
  tl.to(gota, { y: 1150, scaleY: 1.35, scaleX: .85, duration: 1.3, ease: 'power1.in' }, 29.15);
  tl.set(gota, { opacity: 0 }, 30.5);

  tl.set(cie, { opacity: 1 }, 30.5);
  L.entra(fecha, 30.5);
  trazos.forEach(function (tr) { tr.style.strokeDasharray = '1 1'; });
  tl.fromTo(logo, { opacity: 0, filter: 'blur(14px)', scale: 1.05 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: .9, ease: 'expo.out', immediateRender: false }, 32.2);

  // ── Luz en los cortes (la entrada a la nieve es un fundido lento, sin destello) ──
  L.paso(13.45, .18);
  L.fuga(20.85); L.destello(1500, 20.95, .45);
  L.fuga(26.35); L.destello(1010, 26.5, .7, true); L.paso(26.5, .5); L.estallido(540, 1010, 26.55, 46, 7);
  L.fuga(30.35); L.destello(1086, 30.5, .5, true);
  L.paso(33.05, .25); L.estallido(735, 1086, 33.05, 30, 13);

  // ── Lo que depende del cuadro ──
  var kmN = root.querySelector('#kmN'), kmC = p.querySelector('#kmC'), llena = p.querySelector('#llena'), cursor = p.querySelector('#cursor'), antes = -1, largo = 0;
  function cuadro() {
    var t = tl.time();
    if (window.lienzoRender) window.lienzoRender(t);
    // El contador sigue a la punta de la línea (misma curva que lienzo.js; no depende de él: el render puede hornear el 3D aparte).
    var h = Math.max(0, Math.min(1, (t - 7.5) / 5)), h2 = h * h, h3 = h2 * h, S0 = 53.1, S1 = 904; // 904: metros de la vuelta completa en lienzo.js
    var s = (2 * h3 - 3 * h2 + 1) * S0 + (h3 - 2 * h2 + h) * 45 + (-2 * h3 + 3 * h2) * S1 + (h3 - h2) * 240;
    kmN.textContent = (5 * Math.max(0, Math.min(1, (s - S0) / (S1 - S0)))).toFixed(2).replace('.', ',');
    var u = Math.max(0, Math.min(1, (t - 22.6) / 1.5)); u = u * u * (3 - 2 * u);
    var km = 623 + 5 * u;
    kmC.textContent = km.toFixed(1).replace('.', ',');
    llena.style.width = cursor.style.left = (km / 780 * 100) + '%';
    dibujarMapa(km);
    var path = trazos[1]; if (!largo) largo = path.getTotalLength();
    var v = Math.max(0, Math.min(1, (t - 30.0) / 3.05)), av = t < 30.5 ? 0 : Math.sin(v * Math.PI / 2);
    trazos.forEach(function (tr) { tr.style.strokeDashoffset = 1 - av; tr.style.opacity = av > 0 ? 1 : 0; });
    var q = path.getPointAtLength(largo * av);
    punta.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)';
  }
  tl.to({}, { duration: DUR, ease: 'none' }, 0);
  tl.eventCallback('onUpdate', cuadro);
  window.addEventListener('load', function () { (window.lienzoListo || Promise.resolve()).then(cuadro); document.fonts.ready.then(cuadro); });
  window.addEventListener('hf-seek', cuadro);
  cuadro();
})();
