// Reel 7/12 «Enero empieza hoy». El lacre partido hace de aguja: se desboca, se junta y marca el rumbo.
(function () {
  var DUR = 33, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR });
  var IMG = 'compositions/img/', r = L.azar(712);

  function el(cls, padre, css, html) { return L.el('div', cls, padre || root, css, html); }
  function mover(e, a, b, t, d, ease) { tl.fromTo(e, a, Object.assign({ duration: d, ease: ease || 'expo.out', immediateRender: false }, b), t); }
  function ver(e, t) { tl.set(e, { autoAlpha: 1 }, t); }
  function ocultar(e, t) { tl.set(e, { autoAlpha: 0 }, t); }
  function aparece(e, t, d) { gsap.set(e, { autoAlpha: 0 }); mover(e, { autoAlpha: 0, y: 50, filter: 'blur(14px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)' }, t, d || .45); }
  function sale(e, t) { tl.to(e, { autoAlpha: 0, y: -30, filter: 'blur(10px)', duration: .18, ease: 'power2.in' }, t); }

  // ---------- cifras por columnas: «000.000» rueda hasta cada valor ----------
  function Cifra(padre, cls, css, v0, px) {
    var e = el('cifra ' + (cls || ''), padre, css), cols = [], H = px * 1.1, ini = String(v0), cant = ini.length;
    e.style.fontSize = px + 'px';
    L.el('span', 's signo', e, '', '$');
    for (var k = 0; k < cant; k++) {
      if (k && (cant - k) % 3 === 0) L.el('span', 's', e, '', '.');
      var c = L.el('span', 'col', e), b = L.el('b', '', c);
      for (var n = 0; n < 20; n++) L.el('span', '', b, '', String(n % 10));
      gsap.set(b, { y: -(+ini[k]) * H });
      cols.push({ b: b, i: +ini[k] });
    }
    return {
      e: e,
      a: function (v, t, d) {
        var s = String(v);
        while (s.length < cant) s = '0' + s;
        cols.forEach(function (col, k) {
          var desde = col.i, fin = +s[k] + 10;
          mover(col.b, { y: -(desde % 10) * H }, { y: -fin * H, snap: { y: H } }, t, d + k * .04, 'power2.out');
          col.i = fin;
        });
      }
    };
  }

  // ---------- el lacre ----------
  function Sello(z) {
    var w = el('sello oculto', root, 'z-index:' + z), tiembla = el('abs', w), giro = el('abs', tiembla), c = el('cuerpo', giro);
    function img(n) { var i = L.el('img', '', c); i.src = IMG + n + '.webp'; return i; }
    var s = { w: w, t: tiembla, giro: giro, izq: img('mitad-izq'), der: img('mitad-der'), a: img('esq-a'), b: img('esq-b') };
    s.brillos = ['mitad-izq', 'mitad-der'].map(function (n) {
      var b = el('brillo', c); b.style.webkitMaskImage = b.style.maskImage = 'url(' + IMG + n + '.webp)';
      L.el('i', '', b); return b;
    });
    // lacre sano (misma foto, reconstruida): reemplaza a las mitades en el clic final
    s.entero = img('entero');
    s.brEntero = el('brillo', c); s.brEntero.style.webkitMaskImage = s.brEntero.style.maskImage = 'url(' + IMG + 'entero.webp)';
    L.el('i', '', s.brEntero);
    gsap.set([s.entero, s.brEntero], { visibility: 'hidden' }); // solo visibility: el brillo conserva su opacidad
    return s;
  }
  // o = cuánto se separan las mitades (0 = juntas, con la grieta fina)
  function partes(o) { return [{ x: 29 - o, y: 0, rotation: -o * .045 }, { x: -29 + o, y: -8, rotation: o * .045 }]; }
  function abrir(s, de, a, t, d, ease) {
    var p = partes(de), q = partes(a);
    mover(s.izq, p[0], q[0], t, d, ease); mover(s.der, p[1], q[1], t, d, ease);
    s.brillos.forEach(function (b, k) { mover(b, p[k], q[k], t, d, ease); });
  }
  function brillo(s, t, d) { s.brillos.forEach(function (b) { mover(b.firstChild, { xPercent: -160, skewX: -16 }, { xPercent: 420, skewX: -16 }, t, d, 'power1.inOut'); }); }
  function polvo(t, x, y, n, radio) {
    for (var k = 0; k < n; k++) {
      var s = 3 + r() * 8, p = el('polvo', root, 'z-index:9;width:' + s + 'px;height:' + s + 'px');
      var a = r() * Math.PI * 2, d0 = radio * (.8 + r() * .3), d1 = d0 + 80 + r() * 200;
      mover(p, { x: x + Math.cos(a) * d0, y: y + Math.sin(a) * d0, opacity: .9 }, { x: x + Math.cos(a) * d1, y: y + Math.sin(a) * d1 + 80, opacity: 0 }, t + r() * .08, .7 + r() * .8, 'power3.out');
    }
  }

  var S = Sello(3);
  gsap.set(S.w, { x: 540, y: 1340, scale: 1.12 });
  gsap.set([S.izq, S.brillos[0]], partes(0)[0]); gsap.set([S.der, S.brillos[1]], partes(0)[1]);
  gsap.set([S.a, S.b], { opacity: 0 });
  gsap.set(S.w, { autoAlpha: 1 });

  // ---------- 0 · gancho: el sello se parte y gira desbocado ----------
  abrir(S, 0, 62, .34, .4);
  L.golpe(S.t, .34, 22); L.destello(1340, .34, 1, true); polvo(.34, 540, 1340, 46, 260);
  [[S.a, -90, 330, -90], [S.b, 110, 300, 120]].forEach(function (q) {
    tl.set(q[0], { opacity: 1 }, .34);
    mover(q[0], { x: 0, y: -120, rotation: 0 }, { x: q[1], y: q[2], rotation: q[3] }, .34, .6, 'power2.out');
    tl.to(q[0], { opacity: 0, duration: .25 }, .75);
  });
  mover(S.giro, { rotation: 0 }, { rotation: 380 }, .42, 1.6, 'power1.in');
  mover(S.giro, { rotation: 380 }, { rotation: 1800 }, 2.02, 1.83, 'power1.in');
  brillo(S, .7, 1.1); brillo(S, 2.2, .7); brillo(S, 3.0, .6);
  mover(S.w, { scale: 1.12 }, { scale: 1.02 }, .34, 1.6, 'power2.out');
  var dic = el('gigante oculto', root, 'top:320px;font-size:212px', 'Diciembre.');
  var dicR = el('regla-t oculto', root, 'top:590px', 'CAUDAL · RUMBO');
  aparece(dic, .12); aparece(dicR, .5); sale([dic, dicR], 1.9);
  var ene = el('gigante oculto', root, 'top:340px;font-size:156px', 'Y enero <em>paga.</em>');
  var eneR = el('regla-t oculto', root, 'top:560px', 'LA CUENTA LLEGA IGUAL');
  L.destello(620, 2.14, .8, true);
  aparece(ene, 2.16); aparece(eneR, 2.45); sale([ene, eneR], 3.65);

  // ---------- 4 · los tres golpes ----------
  L.destello(900, 3.9, .9, true);
  tl.to(S.w, { y: 545, scale: .47, duration: .42, ease: 'expo.inOut' }, 3.6);
  mover(S.giro, { rotation: 1800 }, { rotation: 1890 }, 3.85, .25, 'back.out(2)');
  abrir(S, 62, 40, 3.65, .4);
  var filas = [['REGALOS', 148000, 4.1, 890], ['FIESTAS', 96500, 5.4, 1070], ['VACACIONES', 310000, 6.6, 1250]];
  var total = Cifra(root, 'miel', 'position:absolute;left:0;width:1080px;top:1470px;z-index:9', 100000, 196);
  var suma = 0, totalRot = el('centrado ejemplo oculto', root, 'top:1726px', 'TOTAL · DATOS DE EJEMPLO');
  aparece(total.e, 3.85); aparece(totalRot, 4.0);
  var lista = filas.map(function (f, k) {
    var g = el('gasto oculto', root, 'top:' + f[3] + 'px'); el('nom', g, '', f[0]);
    var entraT = k ? f[2] : 3.85; // la primera fila entra antes; su golpe sigue en 4,1 s con el sonido
    var c = Cifra(g, '', 'justify-content:flex-end', Math.pow(10, String(f[1]).length - 1), 100); c.a(f[1], entraT, .42);
    gsap.set(g, { autoAlpha: 0 });
    mover(g, { autoAlpha: 0, x: k % 2 ? 260 : -260, filter: 'blur(18px)' }, { autoAlpha: 1, x: 0, filter: 'blur(0px)' }, entraT, .4);
    suma += f[1]; total.a(suma, entraT + .05, .5);
    mover(S.giro, { rotation: 1890 + k * 90 }, { rotation: 1980 + k * 90 }, f[2], .36, 'back.out(2.6)');
    abrir(S, 40 + k * 14, 54 + k * 14, f[2], .3, 'back.out(3)');
    L.golpe(S.t, f[2] + .04, 16); L.destello(f[3] + 170, f[2], .75, true); polvo(f[2], 540, 560, 22, 250);
    return g;
  });

  // ---------- 8 · todo junto en 31 días (diciembre 2026) ----------
  sale(lista, 7.5);
  var mes = el('mes oculto', root, 'top:912px');
  ['LU', 'MA', 'MI', 'JU', 'VI', 'SÁ', 'DO'].forEach(function (d) { el('h', mes, '', d); });
  var primero = (new Date(2026, 11, 1).getDay() + 6) % 7, dias = [];
  for (var v = 0; v < primero; v++) el('', mes);
  for (var n = 1; n <= 31; n++) { var d = el('d', mes); dias.push([L.el('u', '', d), L.el('span', '', d, '', String(n))]); }
  aparece(mes, 7.66, .4);
  dias.forEach(function (d, k) {
    mover(d[0], { opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1 }, 7.95 + k * .042, .22, 'power2.out');
    mover(d[1], { color: '#fbf6ec' }, { color: '#211a12' }, 7.95 + k * .042, .12, 'none');
  });
  mover(S.giro, { rotation: 2160 }, { rotation: 2520 }, 7.7, 2.0, 'none');
  tl.to(S.w, { y: 425, scale: .3, duration: .32, ease: 'power2.inOut' }, 7.5);
  L.destello(600, 7.75, .7, true);
  var junto = el('centrado junto oculto', root, 'top:622px', '<span>Todo junto,</span><b>en <em>31 días.</em></b>');
  aparece(junto, 7.66);

  // ---------- anillo de rumbo: 72 marcas finas y los doce meses ----------
  function Anillo(cy, radio) {
    var NS = 'http://www.w3.org/2000/svg', w = el('abs oculto', root, 'z-index:2;left:540px;top:' + cy + 'px;width:0;height:0');
    var s = document.createElementNS(NS, 'svg'), t = radio + 60;
    s.setAttribute('width', t * 2); s.setAttribute('height', t * 2); s.setAttribute('viewBox', [-t, -t, t * 2, t * 2].join(' '));
    s.style.cssText = 'position:absolute;left:' + -t + 'px;top:' + -t + 'px';
    function nodo(tag, at, txt) { var e = document.createElementNS(NS, tag); for (var a in at) e.setAttribute(a, at[a]); if (txt) e.textContent = txt; s.appendChild(e); return e; }
    for (var k = 0; k < 72; k++) {
      var may = k % 6 === 0;
      nodo('line', { x1: 0, x2: 0, y1: -radio, y2: -radio + (may ? 34 : 16), stroke: may ? '#e2c47e' : '#a87a22', 'stroke-width': may ? 4 : 2, transform: 'rotate(' + k * 5 + ')' });
    }
    ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'].forEach(function (m, k) {
      nodo('text', { x: 0, y: -radio - 16, 'text-anchor': 'middle', fill: k ? '#a87a22' : '#fbf6ec', 'font-family': 'Micro', 'font-size': k ? 22 : 32, 'letter-spacing': 3, transform: 'rotate(' + k * 30 + ')' }, m);
    });
    w.appendChild(s);
    return w;
  }

  // ---------- 10 · Con Caudal: se junta y frena en seco ----------
  sale(junto, 9.6);
  sale([mes, total.e, totalRot], 9.72);
  tl.to(S.w, { y: 1190, scale: .76, duration: .55, ease: 'expo.inOut' }, 9.7);
  mover(S.giro, { rotation: 2520 }, { rotation: 2880 }, 9.7, .72, 'power4.out');
  abrir(S, 68, 0, 10.0, .38, 'power3.in');
  L.golpe(S.t, 10.4, 14); L.destello(1190, 10.4, 1, true); polvo(10.4, 540, 1190, 40, 420);
  brillo(S, 10.45, 1.0);
  var an1 = Anillo(1190, 468);
  gsap.set(an1, { autoAlpha: 0 });
  mover(an1, { autoAlpha: 0, scale: 1.3, rotation: -40 }, { autoAlpha: 1, scale: 1, rotation: 0 }, 9.95, .7);
  var con = el('gigante oculto', root, 'top:310px;font-size:180px', 'Con <em>Caudal</em>');
  var conR = el('regla-t oculto', root, 'top:540px', 'ENERO SE ARMA ANTES');
  aparece(con, 10.15); aparece(conR, 10.4); sale([con, conR], 11.15);

  // ---------- 11,4 · Presupuesto de enero sale del sobre ----------
  sale(an1, 11.15);
  tl.to(S.w, { y: 440, scale: .32, duration: .65, ease: 'expo.inOut' }, 11.15);
  function Sobre(z, clip) {
    var w = el('sobre oculto sombra', root, 'z-index:' + z);
    var i = L.el('img', '', w, 'left:-512px;top:0;width:1024px;height:1536px'); i.src = IMG + 'abierto.webp';
    if (clip) i.style.clipPath = 'polygon(' + clip.map(function (p) { return (p[0] / 10.24) + '% ' + (p[1] / 15.36) + '%'; }).join(',') + ')';
    return w;
  }
  var atras = Sobre(4), frente = Sobre(6, [[40, 652], [100, 668], [455, 965], [570, 965], [915, 670], [982, 652], [982, 1365], [40, 1365]]);
  var sob = [atras, frente];
  gsap.set(sob, { x: 540, y: 610 });
  ver(sob, 11.3);
  mover(sob, { y: 1960 }, { y: 610 }, 11.3, .55);
  L.destello(1250, 11.45, .8, true);

  var pres = el('tarjeta oculto', root, 'z-index:5;top:670px;transform-origin:50% 0');
  pres.setAttribute('data-pantalla', 'presupuesto');
  el('rot', pres, '', 'PRESUPUESTO · 2027');
  var cab = el('cab', pres); el('tit', cab, '', 'Enero');
  var tot = el('tot', cab); el('rot', tot, '', 'INGRESO'); L.el('b', '', tot, '', '$ 1.450.000');
  var datos = [['Alquiler', 'Departamento', '$ 480.000'], ['Súper', 'Compra de cada semana', '$ 290.000'], ['Transporte', 'SUBE y nafta', '$ 92.000'], ['Servicios', 'Luz, gas e internet', '$ 121.000'], ['Salidas', 'Cine y cumpleaños', '$ 55.000']];
  var marcas = datos.map(function (f, k) {
    var fila = el('fila', pres), m = el('marca', fila), a = el('txt', fila), t = 12.3 + k * .2;
    el('nom', a, '', f[0]); el('det', a, '', f[1]);
    var val = el('val', fila, '', f[2]);
    gsap.set([a, val], { autoAlpha: 0 });
    mover(a, { autoAlpha: 0, x: -44 }, { autoAlpha: 1, x: 0 }, t, .4);
    mover(val, { autoAlpha: 0, x: 44 }, { autoAlpha: 1, x: 0 }, t + .06, .4);
    return m;
  });
  var pie = el('pie', pres); el('rot', pie, '', 'QUEDA LIBRE'); L.el('b', '', pie, '', '$ 412.000');
  el('rot', pres, 'text-align:right;margin-top:24px', 'DATOS DE EJEMPLO');

  ver(pres, 11.75);
  mover(pres, { y: 1150, scale: .72 }, { y: 250, scale: .72 }, 11.75, .5, 'power3.out');
  tl.to(sob, { y: 2150, duration: .55, ease: 'power3.in' }, 12.15);
  tl.to(pres, { y: 0, scale: 1, duration: .6, ease: 'expo.out' }, 12.3);
  ocultar(sob, 12.75);
  // la aguja pasa por cada fila: un quinto de vuelta por peso con lugar
  marcas.forEach(function (m, k) {
    var t = 13.85 + k * .34;
    mover(S.giro, { rotation: 2880 + k * 72 }, { rotation: 2952 + k * 72 }, t, .26, 'back.out(3)');
    mover(m, { opacity: 0, scaleX: .2, transformOrigin: '0 50%' }, { opacity: .55, scaleX: 1, transformOrigin: '0 50%' }, t + .05, .3);
    if (k < 4) tl.to(m, { opacity: .16, duration: .25 }, t + .4);
    L.destello(440, t + .05, .3, true);
  });
  brillo(S, 15.6, .8);
  tl.to(pres, { scale: 1.015, duration: 1.0, ease: 'none' }, 15.5);

  // ---------- 16,6 · un cuarto de vuelta trae Gastos ----------
  mover(S.giro, { rotation: 3240 }, { rotation: 3330 }, 16.55, .45, 'back.out(2.2)');
  L.golpe(S.t, 16.6, 10); L.destello(960, 16.75, .9, true);
  tl.to(pres, { x: -1080, filter: 'blur(14px)', duration: .55, ease: 'power3.inOut' }, 16.65);
  ocultar(pres, 17.22);
  var gas = el('tarjeta oculto', root, 'z-index:7;top:660px;padding-top:34px');
  gas.setAttribute('data-pantalla', 'gastos');
  el('rot', gas, '', 'GASTOS POR CATEGORÍA');
  var cg = el('cab', gas, 'margin-bottom:16px'); el('tit', cg, 'font-size:84px', 'Diciembre');
  var tg = el('tot', cg); el('rot', tg, '', 'AL LUNES 7'); L.el('b', '', tg, '', '$ 287.300');
  var cats = [['Regalos', '$ 62.400', '$ 148.000', 62400 / 148000, [['Sáb 5 · Juguete para Sofi', '$ 24.500'], ['Dom 6 · Libro para mamá', '$ 37.900']]],
    ['Fiestas', '$ 38.900', '$ 96.500', 38900 / 96500, [['Vie 4 · Pan dulce y turrones', '$ 14.400'], ['Lun 7 · Bebidas para el 24', '$ 24.500']]],
    ['Vacaciones', '$ 186.000', '$ 310.000', 186000 / 310000, [['Mié 2 · Pasajes a la costa', '$ 186.000']]]];
  cats.forEach(function (c, k) {
    var b = el('cat', gas), l = el('l1', b); el('nom', l, '', c[0]); el('val', l, '', c[1] + ' <small>de ' + c[2] + '</small>');
    var barra = el('barra', b), i = L.el('i', '', barra, 'width:' + (c[3] * 100) + '%');
    gsap.set(i, { scaleX: 0 }); mover(i, { scaleX: 0 }, { scaleX: 1 }, 17.5 + k * .55, 1.0, 'power2.out');
    c[4].forEach(function (m) { el('mov', b, '', '<span>' + m[0] + '</span><b>' + m[1] + '</b>'); });
    gsap.set(b, { autoAlpha: 0 }); mover(b, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0 }, 16.95 + k * .18, .45);
  });
  var pg = el('pie', gas, 'margin-top:4px'); var sel = el('sel', pg, '', 'DENTRO DEL PLAN'); el('rot', pg, '', 'DATOS DE EJEMPLO');
  gsap.set(sel, { autoAlpha: 0 }); mover(sel, { autoAlpha: 0, scale: 1.7 }, { autoAlpha: 1, scale: 1 }, 19.3, .4, 'back.out(2)');
  L.golpe(gas, 19.45, 6); L.destello(1745, 19.35, .6, true);
  ver(gas, 16.65);
  mover(gas, { x: 1080, filter: 'blur(14px)' }, { x: 0, filter: 'blur(0px)' }, 16.65, .55, 'power3.inOut');
  tl.to(gas, { scale: 1.018, duration: 1.9, ease: 'none' }, 19.6);
  brillo(S, 19.5, .9);
  mover(S.giro, { rotation: 3330 }, { rotation: 3420 }, 20.3, .4, 'back.out(2.5)');

  // ---------- 21,8 · lo que queda para enero ----------
  var cer = el('sobre oculto', root, 'z-index:8'), cert = el('abs sombra', cer);
  var ci = L.el('img', '', cert, 'left:-769px;top:-509px;width:1536px;height:1024px'); ci.src = IMG + 'cerrado.webp';
  var bar = el('barrido', cert, 'position:absolute;left:-769px;top:-509px;width:1536px;height:1024px;overflow:hidden;mix-blend-mode:soft-light');
  bar.style.webkitMaskImage = bar.style.maskImage = 'url(' + IMG + 'cerrado.webp)';
  var bi = L.el('i', '', bar);
  tl.to(gas, { y: 640, scale: .25, autoAlpha: 0, duration: .5, ease: 'power3.in' }, 21.6);
  tl.to(S.w, { y: -260, duration: .4, ease: 'power3.in' }, 21.55);
  ocultar(S.w, 22.0);
  ver(cer, 21.75);
  gsap.set(cer, { x: 540 });
  mover(cer, { y: 2500, scale: .9, rotation: 9 }, { y: 1425, scale: .93, rotation: -6 }, 21.75, .7);
  tl.to(cer, { scale: .99, rotation: -4, duration: 3.8, ease: 'none' }, 22.45);
  mover(bi, { xPercent: -160, skewX: -16 }, { xPercent: 420, skewX: -16 }, 23.9, 1.3, 'power1.inOut');
  L.destello(1100, 21.9, .9, true); L.golpe(cert, 22.45, 8);
  var pr = el('regla-t oculto', root, 'top:320px', 'PARA ENERO');
  var num = Cifra(root, 'miel', 'position:absolute;left:0;width:1080px;top:390px;z-index:9', 100000, 208);
  var ex = el('centrado ejemplo oculto', root, 'top:642px', 'DATOS DE EJEMPLO');
  var sabes = el('centrado oculto', root, 'top:730px;font-size:66px;font-weight:300;line-height:1.14', 'Cobrás el 1 y ya sabés<br><b style="font-weight:600">adónde va.</b>');
  aparece(pr, 22.05); aparece(num.e, 22.1); aparece(ex, 22.3); num.a(412000, 22.25, 1.3);
  L.estallido(540, 505, 23.65, 46, 7); L.destello(505, 23.65, .7, true);
  aparece(sabes, 24.1);

  // ---------- 26,6 · con rumbo ----------
  sale([pr, num.e, ex, sabes], 26.35);
  tl.to(cer, { y: 2600, rotation: 8, duration: .45, ease: 'power3.in' }, 26.25);
  ocultar(cer, 26.72);
  L.destello(1180, 26.7, .9, true);
  tl.set(S.w, { x: 540, y: 1190 }, 26.55);
  mover(S.w, { scale: 1.2, autoAlpha: 0 }, { scale: .76, autoAlpha: 1 }, 26.56, .55);
  mover(S.giro, { rotation: 3240 }, { rotation: 3600 }, 26.56, 1.1, 'power4.out');
  abrir(S, 70, 34, 26.56, .7);
  // las mitades se cierran despacio y el último milímetro hace clic a los 29,5
  abrir(S, 34, 16, 27.4, 1.9, 'sine.inOut');
  abrir(S, 16, 0, 29.34, .16, 'power3.in');
  var an2 = Anillo(1190, 468);
  gsap.set(an2, { autoAlpha: 0 });
  mover(an2, { autoAlpha: 0, scale: .8, rotation: 60 }, { autoAlpha: 1, scale: 1, rotation: 0 }, 26.65, 1.0);
  brillo(S, 27.5, 1.3);
  var rum = el('gigante oculto', root, 'top:310px;font-size:176px', 'Con <em>rumbo.</em>');
  var rumR = el('regla-t oculto', root, 'top:540px', 'CAUDAL · ENERO');
  aparece(rum, 26.8); aparece(rumR, 27.05); sale([rum, rumR], 29.65);
  L.golpe(S.t, 29.5, 12); L.destello(1190, 29.5, 1, true); polvo(29.5, 540, 1190, 36, 400);
  // bajo el destello y el polvo, las mitades dan paso al lacre entero
  ocultar([S.izq, S.der].concat(S.brillos), 29.56); tl.set([S.entero, S.brEntero], { visibility: 'visible' }, 29.56);

  // ---------- 29,9 · el canto del lacre se vuelve trazo ----------
  sale(an2, 29.75);
  tl.to(S.w, { y: 660, scale: .42, duration: .7, ease: 'expo.inOut' }, 29.7);
  var aro = el('abs', root, 'z-index:2;left:540px;top:660px;width:0;height:0');
  aro.innerHTML = '<svg width="600" height="600" viewBox="-300 -300 600 600" style="position:absolute;left:-300px;top:-300px"><circle r="272" fill="none" stroke="#d6a548" stroke-width="7" transform="rotate(-90)" stroke-dasharray="1710" stroke-dashoffset="1710"/></svg>';
  gsap.set(aro, { autoAlpha: 0 }); ver(aro, 30.17);
  tl.fromTo(aro.querySelector('circle'), { attr: { 'stroke-dashoffset': 1710 } }, { attr: { 'stroke-dashoffset': 0 }, duration: .9, ease: 'power2.inOut', immediateRender: false }, 30.15);
  mover(S.brEntero.firstChild, { xPercent: -160, skewX: -16 }, { xPercent: 420, skewX: -16 }, 30.6, 1.2, 'power1.inOut');
  var logo = el('centrado oculto', root, 'top:1040px;font-size:200px;font-weight:500;letter-spacing:-.045em;line-height:1;color:#d6a548', 'Caudal');
  var frase = el('centrado oculto', root, 'top:1370px;font-size:92px;font-weight:300;line-height:1.1;letter-spacing:-.035em', 'Que el año empiece<br><b style="font-weight:600">con plata.</b>');
  aparece(frase, 30.05); aparece(logo, 30.5, .55);


  L.micros([
    ['CAUDAL', 'DICIEMBRE', .2, 3.7],
    ['CAUDAL', 'DATOS DE EJEMPLO', 4.1, 9.75],
    ['CAUDAL', 'ENERO · DATOS DE EJEMPLO', 11.9, 16.55],
    ['CAUDAL', 'DICIEMBRE · DATOS DE EJEMPLO', 16.9, 21.6],
    ['CAUDAL', 'DATOS DE EJEMPLO', 22.1, 26.35]
  ]);
})();
