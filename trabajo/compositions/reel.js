// Reel: un solo timeline pausado. Linea() trae la vara (ver compositions/linea.js). La hoja vive en escena.js.
(function () {
  var DUR = 34, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR, apertura: false });

  // velo superior: los títulos nunca quedan sobre el papel
  var techo = L.el('div', '', root); techo.id = 'techo';
  tl.set(techo, { opacity: .55 }, 0);
  tl.set(techo, { opacity: 1 }, 2.0);
  tl.set(techo, { opacity: .5 }, 6.4); tl.set(techo, { opacity: 1 }, 11.2);
  tl.set(techo, { opacity: .7 }, 15.2);
  tl.set(techo, { opacity: .85 }, 25.8);

  
  /* ── iPhone con las dos pantallas ── */
  var ic = '<svg width="104" height="26" viewBox="0 0 104 26" fill="#f3e9da"><rect x="0" y="16" width="5" height="8" rx="1"/><rect x="8" y="12" width="5" height="12" rx="1"/><rect x="16" y="7" width="5" height="17" rx="1"/><rect x="24" y="2" width="5" height="22" rx="1"/><path d="M50 24l-6-7a9 9 0 0112 0z"/><path d="M39 12a17 17 0 0122 0l-3.5 4a12 12 0 00-15 0z"/><rect x="69" y="6" width="30" height="15" rx="4" fill="none" stroke="#f3e9da" stroke-width="2"/><rect x="72" y="9" width="21" height="9" rx="2"/><rect x="101" y="10" width="3" height="7" rx="1"/></svg>';
  var ARO = '<svg class="aro"><rect x="0" y="0" width="100%" height="100%" rx="30" pathLength="100"/></svg>';
  function barbero(n, det, fact, toca, id) {
    return '<div class="barb"><div class="quien"><i>' + n[0] + '</i><div><b>' + n + '</b><small>' + det + '</small></div></div>' +
      '<div class="cifras"><div><small>Facturó</small><span>' + fact + '</span></div><div class="toca" id="' + id + '"><small>Le toca</small><strong>' + toca + '</strong>' + ARO + '</div></div></div>';
  }
  function turno(dia, serv, cli, precio, tuyo) {
    return '<li><div><b>' + serv + '</b><small>' + dia + ' · ' + cli + '</small></div><div class="d"><b>' + tuyo + '</b><small>de ' + precio + '</small></div></li>';
  }
  var fono = L.el('div', '', root,
    '', '<div class="marco"><div class="vidrio"><div class="estado"><span>22:40</span>' + ic + '</div><div class="isla"></div>' +
    '<section class="pant" data-pantalla="liquidacion" id="p1">' +
      '<header><h1>Liquidación</h1><p>Lun 7 al sáb 12 de diciembre</p></header>' +
      '<nav><span>Cobros</span><span>Gastos</span><span class="on">Liquidación</span></nav>' +
      '<div class="total"><small>Para el equipo · 118 turnos</small><strong>$ 29.550</strong></div>' +
      barbero('Nico', '48 turnos · comisión 50 %', '$ 24.960', '$ 12.480', 't1') +
      barbero('Lucas', '39 turnos · comisión 50 %', '$ 19.500', '$ 9.750', 't2') +
      barbero('Matías', '31 turnos · comisión 40 %', '$ 18.300', '$ 7.320', 't3') +
    '</section>' +
    '<section class="pant" data-pantalla="mi-liquidacion" id="p2">' +
      '<header><h1>Caja</h1><p>Nico · barbero · sábado 12 de diciembre</p></header>' +
      '<div class="mia" id="mia"><small>Mi liquidación · 7 al 12 dic</small><strong>$ 12.480</strong><p>48 turnos · facturaste $ 24.960 · 50 %</p>' + ARO + '</div>' +
      '<h2>Tus últimos turnos</h2><ul>' +
      turno('Sáb 12, 19:30', 'Corte + barba', 'Martín R.', '$ 650', '$ 325') +
      turno('Sáb 12, 18:45', 'Corte', 'Diego S.', '$ 450', '$ 225') +
      turno('Sáb 12, 18:00', 'Degradé', 'Joaquín P.', '$ 520', '$ 260') +
      turno('Sáb 12, 17:15', 'Corte + barba', 'Bruno A.', '$ 650', '$ 325') +
      turno('Sáb 12, 16:30', 'Barba', 'Federico M.', '$ 320', '$ 160') +
      turno('Sáb 12, 15:45', 'Corte', 'Santiago L.', '$ 450', '$ 225') +
      '</ul></section>' +
    '<div class="brillo"></div></div></div>');
  fono.id = 'fono';

  var aros = ['#t1', '#t2', '#t3'].map(function (q) { return fono.querySelector(q + ' rect'); });
  var aroMia = fono.querySelector('#mia rect');
  gsap.set(aros.concat(aroMia), { strokeDasharray: '100 100', strokeDashoffset: 100, opacity: 0 });
  [17.45, 18.25, 19.05].forEach(function (t, i) {
    tl.set(aros[i], { opacity: 1 }, t);
    tl.fromTo(aros[i], { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: .5, ease: 'power2.inOut', immediateRender: false }, t);
    tl.fromTo(fono.querySelector('#t' + (i + 1) + ' strong'), { scale: 1 }, { scale: 1.1, duration: .18, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false, transformOrigin: '100% 60%' }, t + .25);
  });
  tl.set(aros, { opacity: 0 }, 20.8);
  tl.set(aroMia, { opacity: 1 }, 22.9);
  tl.fromTo(aroMia, { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: .8, ease: 'power2.inOut', immediateRender: false }, 22.9);

  gsap.set(fono, { y: 1700, opacity: 0, scale: 1.256, transformOrigin: '50% 0%' }); gsap.set('#p2', { opacity: 0 });
  tl.set(fono, { y: 1700, opacity: 0 }, 0);
  tl.set(fono, { opacity: 1 }, 15.25);
  tl.to(fono, { y: 0, duration: .8, ease: 'expo.out' }, 15.3);
  tl.fromTo(fono, { scale: 1.256 }, { scale: 1.272, duration: 5.2, ease: 'none', immediateRender: false }, 16.2);
  tl.fromTo(fono, { scale: 1.272 }, { scale: 1.37, duration: 4.1, ease: 'sine.inOut', immediateRender: false }, 21.45);
  tl.to(fono, { y: 1700, duration: .55, ease: 'power3.in' }, 25.55);
  tl.set(fono, { opacity: 0 }, 26.15);
  tl.set('#p2', { opacity: 0 }, 0); tl.set('#p1', { opacity: 1 }, 0);
  tl.to('#p1', { x: -660, duration: .32, ease: 'power3.inOut' }, 20.8);
  tl.set('#p1', { opacity: 0 }, 21.14);
  tl.fromTo('#p2', { x: 660, opacity: 1 }, { x: 0, duration: .32, ease: 'power3.inOut', immediateRender: false }, 20.8);
  var tarjetas = fono.querySelectorAll('.total, .barb');
  gsap.set(tarjetas, { y: 14, opacity: 0 }); tl.set(tarjetas, { y: 14, opacity: 0 }, 0);
  tl.to(tarjetas, { y: 0, opacity: 1, duration: .34, stagger: .17, ease: 'power3.out' }, 15.45);
  tl.fromTo(fono.querySelectorAll('#p2 li'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .06, ease: 'expo.out', immediateRender: false }, 21.0);
  tl.fromTo(fono.querySelector('.brillo'), { x: -900 }, { x: 900, duration: 1.3, ease: 'power2.inOut', immediateRender: true }, 15.9);
  tl.fromTo(fono.querySelector('.brillo'), { x: -900 }, { x: 900, duration: 1.2, ease: 'power2.inOut', immediateRender: false }, 23.55);
  tl.set(fono.querySelector('.brillo'), { filter: 'brightness(1)', scaleX: 1.3 }, 23.5);

  /* ── cierre ── */
  var fin = L.el('div', 'capa', root, '', '<div class="sombra"></div><div class="logo"><span>tup</span><span class="e">e<svg viewBox="0 0 100 60"><path d="M6 54C22 24 52 6 96 4c-4 8-7 13-12 17-28 2-48 14-62 37z"/></svg></span></div><div class="arroba">@tupe.app</div>');
  fin.id = 'fin';
  gsap.set(fin, { opacity: 0 }); tl.set(fin, { opacity: 0 }, 0);
  tl.set(fin.querySelector('.sombra'), { opacity: 0 }, 0);
  tl.set(fin, { opacity: 1 }, 30.5);
  tl.fromTo(fin.querySelector('.sombra'), { opacity: 0 }, { opacity: 1, duration: .6, immediateRender: false }, 30.6);
  L.entra(fin.querySelector('.logo'), 30.62);
  L.entra(fin.querySelector('.arroba'), 31.05);

  /* ── rótulos y títulos ── */
  L.micros([['SÁBADO, 22:40', 'DATOS DE MUESTRA', 0, DUR]]);
  gsap.set('.micro', { opacity: 1, y: 0 }); tl.set('#regla', { opacity: 1 }, 0);
  // el gancho está escrito desde el cuadro 0 (sin entrada)
  var gancho = L.el('div', 'titular', root, 'font-size:118px', '<span style="opacity:1">¿Cuánto le toca</span><span style="opacity:1">a <em class="acento">cada uno?</em></span>');
  L.sale(gancho.querySelectorAll('span'), 1.9);
  L.titulos([
    [128, ['Falta la', '<em>planilla.</em>'], 2.15, 6.4],
    [128, ['¿Y el', '<em class="acento">tercero?</em>'], 9.2, 11.2],
    [150, ['<em>De nuevo.</em>'], 11.3, 12.8],
    [122, ['Ya está', '<em>la cuenta.</em>'], 15.6, 20.8],
    [118, ['Cada uno', 've <em class="acento">la suya.</em>'], 21.0, 25.8],
    [160, ['Que <em class="acento">vuele.</em>'], 26.3, 30.3],
    [120, ['El sábado a la noche', 'es <em class="acento">tuyo.</em>'], 30.45, 34]
  ]);
  // toma 3: el título corto acompaña la voz desde que arranca la primera cuenta
  L.titulos([[128, ['Sumás', '<em>los cortes.</em>'], 6.55, 9.15]]);

  /* ── luz en los cortes ── */
  [2.0, 6.4, 11.2, 12.8, 15.2, 20.8, 25.8, 31.1].forEach(function (t, i) {
    L.fuga(t - .1); L.destello([980, 700, 1150, 900, 620, 1000, 820, 960][i], t, .85, i % 2 === 1);
  });
  L.paso(.3, .28); L.destello(1500, .3, .7, true);
  L.paso(11.2, .3); L.paso(31.1, .3);
  L.golpe('#lienzo', .3, 10);
  [.8, 1.16, 1.52].forEach(function (t) { L.golpe('#lienzo', t, 5); });
  L.golpe('#lienzo', 12.05, 9);
  L.estallido(870, 1180, 19.3, 26, 5);
  L.estallido(540, 1300, 27.35, 34, 9);
  L.destello(1400, 27.4, .8, true);
  L.destello(1180, 30.85, .9, true);

  /* ── lienzo ── */
  function pinta() { if (window.lienzoRender) window.lienzoRender(tl.time()); }
  tl.to({}, { duration: DUR, ease: 'none', onUpdate: pinta }, 0);
})();
