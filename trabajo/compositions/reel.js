// Reel «42 vueltas a la misma plaza»: un solo timeline pausado. La escena 3D está en lienzo.js; acá van textos, app, medalla y cierre.
(function () {
  var DUR = 37, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR });
  // La línea se ve desde el primer cuadro: se anula el negro de entrada (el de salida queda).
  tl.fromTo('#negro', { opacity: 0 }, { opacity: 0, duration: .36, immediateRender: true }, 0);

  function capa(id, html) { var c = L.el('div', 'capa esc', root, '', html || ''); c.id = id; return c; }
  function ver(el, desde, hasta) { tl.set(el, { visibility: 'visible' }, desde); if (hasta < DUR) tl.set(el, { visibility: 'hidden' }, hasta); }

  // Velos para que el texto se lea sobre el pleno día.
  var techo = L.el('div', '', root); techo.id = 'techo';
  var velo = L.el('div', '', root); velo.id = 'velo';
  // En la montaña no hay velo negro: el cielo se ve. Solo una sombra suave bajo los títulos.
  tl.set(techo, { opacity: .18 }, 0); tl.set(techo, { opacity: 0 }, 7.5);
  tl.set(velo, { opacity: 1 }, 0); tl.set(velo, { opacity: 0 }, 7.5);
  // Sombra suave solo detrás de los títulos de montaña, que van arriba, lejos de la línea.
  var halo = L.el('div', '', root); halo.id = 'halo-t';
  [[14.9, 19.4], [20.4, 24.7], [25.5, 27.72]].forEach(function (p) { tl.fromTo(halo, { opacity: 0 }, { opacity: 1, duration: .45, immediateRender: false }, p[0]); tl.to(halo, { opacity: 0, duration: .3 }, p[1] - .3); });
  tl.set(halo, { opacity: 0 }, 0);

  /* ---------- contador de vueltas ---------- */
  var cont = capa('cont', '<div class="num"><b>1</b><i>km</i></div><div class="sub">1 vuelta = 1 km</div>');
  var num = cont.querySelector('b');
  ver(cont, 1.55, 7.32); L.entra(cont.firstChild, 1.55); L.entra(cont.lastChild, 1.7); tl.to(cont, { opacity: 0, duration: .22 }, 7.08);
  var cont2 = capa('cont2', '<div class="num"><b>42</b><i>km</i></div>');
  ver(cont2, 11.55, 13.35); L.entra(cont2.firstChild, 11.55); L.sale(cont2.firstChild, 13.15);

  /* ---------- la app ---------- */
  var cel = capa('tel',
    '<div class="fondo-tel"></div><svg class="hilo" viewBox="0 0 1080 1920"></svg><div class="sombra"></div><div class="cel"><img class="frente" src="compositions/img/celular.webp" alt="">' +
    '<div class="pantalla" data-pantalla="salida-plaza">' +
    '<div class="isla"></div><div class="estado"><span>12:41</span><span>5G · 82 %</span></div>' +
    '<div class="cab"><div><b>Salida en curso</b><span>Viernes 11 de diciembre · La plaza</span></div><em><i></i>GPS</em></div>' +
    '<div class="mapa"><svg viewBox="0 0 660 390"></svg><span>Vuelta 7 · plaza del barrio</span></div>' +
    '<div class="km"><b id="a-km">6,37</b><small>km</small></div>' +
    '<div class="datos"><div><b id="a-t">35:10</b><span>Tiempo</span></div><div><b>5\'31"</b><span>Ritmo /km</span></div><div><b id="a-fc">148</b><span>Pulso</span></div></div>' +
    '<div class="vueltas"><p><span>Vuelta 4</span><i style="width:262px"></i><b>5\'34"</b></p><p><span>Vuelta 5</span><i style="width:290px"></i><b>5\'29"</b></p><p><span>Vuelta 6</span><i style="width:304px"></i><b>5\'27"</b></p></div>' +
    '<div class="ruta"><img src="compositions/img/medalla.webp" alt=""><div><span>Tu ruta activa</span><b>Camino Inca</b><em id="a-ruta">32,37 de 42 km</em></div><div class="barra"><i></i></div></div>' +
    '<div class="reflejo"><i></i></div></div></div>');
  (function () { // canto del celular: capas hacia atrás
    var c = cel.querySelector('.cel');
    for (var i = 1; i <= 22; i++) { var im = L.el('img', 'canto' + (i === 22 ? ' fondo' : ''), null, 'transform:translateZ(' + (-i * 2.4) + 'px);filter:brightness(' + (i < 3 ? 1.5 : i > 19 ? 1.15 : .62 + .2 * Math.sin(i * .7)) + ')'); im.src = 'compositions/img/celular.webp'; im.alt = ''; c.insertBefore(im, c.firstChild); }
  })();
  (function () { // mapa: la vuelta a la plaza, y las anteriores debajo
    var NS = 'http://www.w3.org/2000/svg', svg = cel.querySelector('.mapa svg');
    function n(tag, a, p) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }
    n('rect', { x: 0, y: 0, width: 660, height: 390, fill: '#1b1e1c' });
    [[0, 26, 660, 26], [0, 364, 660, 364]].forEach(function (l) { n('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], stroke: '#3a3d40', 'stroke-width': 30 }); });
    [70, 590].forEach(function (x) { n('line', { x1: x, y1: 0, x2: x, y2: 390, stroke: '#3a3d40', 'stroke-width': 30 }); });
    n('rect', { x: 100, y: 56, width: 460, height: 278, rx: 20, fill: '#253222' });
    n('path', { d: 'M330 56 V334 M100 195 H560', stroke: '#4a4738', 'stroke-width': 11 });
    n('circle', { cx: 330, cy: 195, r: 30, fill: '#2f5660' });
    var r = L.azar(8); for (var i = 0; i < 46; i++) { var a = r() * 6.283, d = .25 + r() * .5; var x = 330 + Math.cos(a) * d * 215, y = 195 + Math.sin(a) * d * 130; n('circle', { cx: x, cy: y, r: 7 + r() * 9, fill: r() > .5 ? '#35502c' : '#3f5c33' }); }
    var d0 = 'M330 307 C450 307 525 258 525 195 C525 132 450 83 330 83 C210 83 135 132 135 195 C135 258 210 307 330 307 Z';
    n('path', { d: d0, fill: 'none', stroke: 'rgba(255,59,31,.30)', 'stroke-width': 24 });
    var rojo = n('path', { d: d0, fill: 'none', stroke: '#ff3b1f', 'stroke-width': 9, 'stroke-linecap': 'round' });
    var aro = n('circle', { r: 20, fill: 'none', stroke: '#f4f4f2', 'stroke-width': 3, opacity: .6 }), pt = n('circle', { r: 11, fill: '#f4f4f2', stroke: '#ff3b1f', 'stroke-width': 6 });
    var tot = rojo.getTotalLength(); rojo.style.strokeDasharray = tot + ' ' + tot;
    // Velocidad real: a 5'31" por km, en 4 s avanza 12 m de una vuelta de 1 km.
    var reloj = { s: 0 }, $ = function (i) { return cel.querySelector(i); };
    function pinta() {
      var s = reloj.s, km = 6.3755 + s * .00302, l = tot * ((km % 1) || .001), q = rojo.getPointAtLength(l);
      rojo.style.strokeDashoffset = tot - l;
      [aro, pt].forEach(function (c) { c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); });
      aro.setAttribute('r', 16 + (s % 1) * 18); aro.setAttribute('opacity', .8 - (s % 1) * .8);
      var seg = 2110 + Math.floor(s);
      $('#a-t').textContent = Math.floor(seg / 60) + ':' + ('0' + seg % 60).slice(-2);
      $('#a-km').textContent = km.toFixed(2).replace('.', ',');
      $('#a-fc').textContent = 148 + [0, 0, 1, 1, 2][Math.min(4, Math.floor(s))];
      $('#a-ruta').textContent = (26 + Math.floor(km * 100) / 100).toFixed(2).replace('.', ',') + ' de 42 km';
    }
    pinta();
    tl.to(reloj, { s: 4, duration: 4, ease: 'none', onUpdate: pinta }, 7.5);
    // la línea del resorte entra por abajo y queda detrás del celular
    var h = cel.querySelector('.hilo'), dh = 'M 470 1990 C 440 1780 40 1720 70 1330 C 95 1020 30 900 110 640 C 220 300 930 260 990 660 C 1045 1030 930 1180 1120 1330';
    // tubo de luz: resplandor, borde oscuro, cuerpo, núcleo claro y brillo
    var capas = [['rgba(255,59,31,.14)', 92, 0, 0], ['rgba(255,59,31,.30)', 54, 0, 0], ['#7c1105', 30, 0, 0], ['#c92410', 25, -1, -1], ['#ff3b1f', 18, -2, -2], ['#ff7a5c', 9, -3.5, -3.5], ['#ffd9cd', 3.5, -4.5, -4.5]];
    var trazos = capas.map(function (c) { return n('path', { d: dh, fill: 'none', stroke: c[0], 'stroke-width': c[1], 'stroke-linecap': 'round', transform: 'translate(' + c[2] + ' ' + c[3] + ')' }, h); });
    var lt = trazos[0].getTotalLength();
    trazos.forEach(function (p) { p.style.strokeDasharray = lt + ' ' + lt; tl.fromTo(p, { strokeDashoffset: lt * .86 }, { strokeDashoffset: 0, duration: 3.65, ease: 'sine.inOut', immediateRender: true }, 7.25); });
  })();
  ver(cel, 7.22, 11.5);
  // La distancia entra cuando el celular ya está casi derecho: girado, su caja pisaba la de «Camino Inca».
  tl.fromTo('#a-ruta', { opacity: 0 }, { opacity: 1, duration: .25, ease: 'none', immediateRender: true }, 7.55);
  tl.fromTo('#tel .fondo-tel', { opacity: 0 }, { opacity: 1, duration: .38, ease: 'sine.inOut', immediateRender: true }, 7.42);
  tl.fromTo('#tel .sombra', { opacity: 0 }, { opacity: 1, duration: .4, immediateRender: true }, 7.45);
  tl.fromTo('#tel .cel', { x: 620, y: 260, scale: .84, rotationY: -52, rotationX: 8, rotationZ: 7 }, { x: 0, y: 0, scale: 1, rotationY: -17, rotationX: 2, rotationZ: 0, duration: .93, ease: 'power3.out', immediateRender: true }, 7.22);
  tl.to('#tel .cel', { rotationY: 15, rotationX: -1, scale: 1.02, duration: 3.35, ease: 'sine.inOut' }, 8.15);
  tl.fromTo('#tel .reflejo i', { x: -700 }, { x: 1100, duration: 2.4, ease: 'sine.inOut', immediateRender: true }, 8.3);

  /* ---------- la medalla ---------- */
  var med = capa('med', '<div class="fondo-med"></div><div class="rayos"></div><div class="resplandor"></div>' +
    '<div class="moneda"><div class="giro"></div></div><img class="borde" src="compositions/img/medalla.webp" alt=""><div class="polvo"></div>' +
    '<svg class="trazo" viewBox="0 0 1080 1920"></svg>' +
    '<div class="extremo a"><b>KM 0</b><span>La plaza</span></div><div class="extremo b"><b>KM 42</b><span>Machu Picchu</span></div>');
  (function () {
    var NS = 'http://www.w3.org/2000/svg';
    var giro = med.querySelector('.giro');
    for (var i = 16; i >= 0; i--) { var im = L.el('img', i ? (i === 16 ? 'canto fondo' : 'canto') : 'cara', giro, 'transform:translateZ(' + (-i * 3.2) + 'px)'); im.src = 'compositions/img/medalla.webp'; im.alt = ''; }
    L.el('div', 'barrido', giro, 'transform:translateZ(2px)', '<i></i>');
    tl.fromTo('#med .fondo-med', { opacity: 0 }, { opacity: 1, duration: .3, ease: 'power1.in', immediateRender: true }, 28.98);
    // El borde de la medalla (sus mismos píxeles) recibe a los tres aros y no cambia más.
    tl.fromTo('#med .borde', { opacity: 0 }, { opacity: 1, duration: .2, ease: 'none', immediateRender: true }, 28.76);
    tl.fromTo('#med .moneda', { opacity: 0, scale: 1 }, { opacity: 1, scale: 1, duration: .24, ease: 'power1.out', immediateRender: true }, 29.02);
    tl.set('#med .borde', { opacity: 0 }, 29.27);
    tl.fromTo(giro, { rotationY: 0, rotationX: 0 }, { rotationY: 24, rotationX: -3, duration: 3.2, ease: 'sine.inOut', immediateRender: true }, 29.27);
    tl.fromTo('#med .barrido i', { x: -900 }, { x: 1100, duration: 1.5, ease: 'sine.inOut', immediateRender: true }, 29.5);
    tl.fromTo('#med .barrido i', { x: -900 }, { x: 1100, duration: 1.4, ease: 'sine.inOut', immediateRender: false }, 31.2);
    tl.fromTo('#med .rayos', { opacity: 0, rotation: 0 }, { opacity: 1, rotation: 22, duration: 3.5, ease: 'power1.out', immediateRender: true }, 29.0);
    tl.fromTo('#med .resplandor', { opacity: 0, scale: .8 }, { opacity: 1, scale: 1.06, duration: 1.4, ease: 'power2.out', immediateRender: true }, 29.0);
    var polvo = med.querySelector('.polvo'), r = L.azar(14);
    for (var q = 0; q < 90; q++) {
      var s = 3 + r() * 8, x = 60 + r() * 960, y = 260 + r() * 1100;
      var d = L.el('i', '', polvo, 'width:' + s + 'px;height:' + s + 'px;opacity:' + (.2 + r() * .7));
      tl.fromTo(d, { x: x, y: y }, { x: x + (r() - .5) * 120, y: y - 60 - r() * 160, duration: 4.5, ease: 'none', immediateRender: true }, 28);
    }
    // el Camino Inca en un solo gesto
    var tz = med.querySelector('.trazo'), dd = 'M 130 1590 C 300 1680 420 1650 500 1575 C 610 1470 760 1590 950 1440';
    function n(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); tz.appendChild(e); return e; }
    var h = n('path', { d: dd, fill: 'none', stroke: 'rgba(255,59,31,.26)', 'stroke-width': 38, 'stroke-linecap': 'round' });
    var lin = n('path', { d: dd, fill: 'none', stroke: '#ff3b1f', 'stroke-width': 12, 'stroke-linecap': 'round' });
    var lt = lin.getTotalLength();
    [h, lin].forEach(function (p) { p.style.strokeDasharray = lt + ' ' + lt; tl.fromTo(p, { strokeDashoffset: lt }, { strokeDashoffset: 0, duration: 1.5, ease: 'sine.inOut', immediateRender: true }, 29.35); });
    gsap.set(tz, { opacity: 0 }); tl.set(tz, { opacity: 1 }, 29.36);
    var a = n('circle', { cx: 130, cy: 1590, r: 17, fill: '#f4f4f2', stroke: '#ff3b1f', 'stroke-width': 8 }), b = n('circle', { cx: 950, cy: 1440, r: 17, fill: '#f4f4f2', stroke: '#ff3b1f', 'stroke-width': 8 });
    tl.fromTo(a, { opacity: 0 }, { opacity: 1, duration: .2, immediateRender: true }, 29.35);
    tl.fromTo(b, { opacity: 0 }, { opacity: 1, duration: .2, immediateRender: true }, 30.8);
  })();
  ver(med, 28, 32.5);
  L.entra('#med .extremo.a', 29.45); L.entra('#med .extremo.b', 30.85);

  /* ---------- cierre ---------- */
  var fin = capa('fin', '<div class="logo"><span>T</span><span>A</span><span>I</span><span>V</span><span class="ultima">A</span><span>L</span></div><div class="punto"><i></i></div>');
  ver(fin, 32.5, DUR);
  (function () {
    var pt = fin.querySelector('.punto');
    function medir() { // dónde cae el punto: centrado sobre la última A
      var a = fin.querySelector('.ultima'), m = { x: a.offsetLeft + a.offsetWidth / 2 + a.parentNode.offsetLeft, y: a.parentNode.offsetTop - 26 };
      if (a.offsetWidth) window.puntoLogo = m; return m;
    }
    var st = { t: 0 };
    function pinta() { var m = medir(); pt.style.left = (m.x - 32) + 'px'; pt.style.top = (m.y - 32) + 'px'; pt.style.opacity = Math.max(0, Math.min(1, (st.t - 2.2) / .15)); }
    window.medirPunto = pinta;
    pinta();
    tl.to(st, { t: 4.5, duration: 4.5, ease: 'none', onUpdate: pinta }, 32.5);
    fin.querySelectorAll('.logo span').forEach(function (s, i) { tl.fromTo(s, { opacity: 0, y: 30, filter: 'blur(14px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .6, ease: 'expo.out', immediateRender: true }, 34.75 + i * .06); });
  })();

  /* ---------- rótulos y títulos ---------- */
  // El primer título ya está escrito en el primer cuadro.
  var gancho = L.el('div', 'titular', root, 'font-size:132px;top:1420px', '<span>42 vueltas</span><span><em>a la misma plaza.</em></span>');
  gsap.set(gancho.querySelectorAll('span'), { opacity: 1 }); tl.set(gancho, { visibility: 'hidden' }, 4.85);
  L.sale(gancho.querySelectorAll('span'), 4.5);
  L.titulos([
    [118, ['Parece que no vas', '<em class="acento">a ningún lado.</em>'], 5.0, 7.22, 1430],
    [118, ['Las mismas vueltas,', '<em class="acento">otro camino.</em>'], 15.0, 19.4, 220],
    [142, ['42 km', '<em class="acento">de Andes.</em>'], 20.5, 24.7, 200],
    [134, ['Llegaste a', '<em>Machu Picchu.</em>'], 25.6, 27.72, 176],
    [146, ['Ganaste', '<em class="acento">la medalla.</em>'], 29.05, 32.45, 1170]
  ]);
  // La frase de cierre: centrada bajo el anillo y después bajo el logo, como firma.
  var firma = L.el('div', 'titular firma', root, '', '<span>Ninguna vuelta</span><span><em class="acento">es en vano.</em></span>');
  firma.querySelectorAll('span').forEach(function (e, i) { L.entra(e, 32.5 + i * .06); });
  tl.fromTo(firma, { y: 190 }, { y: 0, duration: .9, ease: 'power3.inOut', immediateRender: true }, 34.2);

  /* ---------- luz en los cortes ---------- */
  L.fuga(7.4); L.destello(980, 7.5, 1, true);
  L.fuga(11.42); L.destello(960, 11.5, 1, true);
  L.destello(760, 13.35, .6);
  L.fuga(24.9); L.destello(1180, 25, 1);
  
  L.destello(800, 29.3, .7, true); L.paso(29.3, .6); L.estallido(540, 800, 29.3, 70, 7);
  L.destello(700, 32.5, .7, true);
  L.estallido(720, 750, 34.82, 14, 21);

  // El contador y el lienzo siguen el reloj del timeline.
  function cuadro() {
    var t = tl.time(), laps = t < 1.55 ? 1 : (window.vueltasEn ? window.vueltasEn(t) : porDefecto(t));
    num.textContent = Math.max(1, Math.floor(laps));
    if (t >= 33.5 && window.medirPunto) window.medirPunto();
    if (window.lienzoRender) window.lienzoRender(t);
  }
  var LAPS = [[0, .42], [.5, 1], [1, 2.5], [2, 10], [3.5, 17], [5.5, 24], [7.5, 30]];
  function porDefecto(t) { var i = 0; while (i < LAPS.length - 2 && t > LAPS[i + 1][0]) i++; var a = LAPS[i], b = LAPS[i + 1]; return Math.min(30, a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])); }
  tl.to({}, { duration: DUR, ease: 'none', onUpdate: cuadro }, 0);
  cuadro();
})();
