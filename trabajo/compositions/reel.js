// Reel "Llegaste y no entraba todo" (historia con rebobinado, todo cenital). Un solo timeline pausado.
// La escena es una función pura del tiempo: pinta(t) deja el mismo cuadro siempre.
(function () {
  var DUR = 33, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  // la escena se pinta desde onUpdate: que un seek nunca lo saltee
  var buscar = tl.seek; tl.seek = function (t) { return buscar.call(this, t, false); };
  var L = Linea(tl, root, { dur: DUR });
  var el = L.el, IMG = 'compositions/img/';

  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function tramo(t, a, b) { return lim((t - a) / (b - a)); }
  function mez(a, b, p) { return a + (b - a) * p; }
  function sale3(p) { return 1 - Math.pow(1 - p, 3); }
  function entra3(p) { return p * p * p; }
  function suave(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function ver(e, on) { e.style.display = on ? '' : 'none'; }

  // entrada de la línea, invisible hasta su momento
  function entra(e, t) { tl.set(e, { opacity: 0 }, 0); L.entra(e, t); }

  // ---------- el mundo cenital ----------
  var escena = el('div', '', root); escena.id = 'escena';
  var vereda = el('div', '', escena); vereda.id = 'vereda';
  var mundo = el('div', '', escena); mundo.id = 'mundo';
  var grupo = el('div', '', mundo); grupo.id = 'grupo';
  var sombra = el('div', '', grupo); sombra.id = 'sombracaja';
  // camion-recto.webp tiene los cantos verticales: el largo se cambia recortando, sin escalar nada
  var arriba = el('div', 'tramo', grupo, 'top:0;height:412px');
  var medio = el('div', 'tramo', grupo, 'top:410px;background-position:0 -410px');
  var abajo = el('div', 'tramo cola', grupo);
  var riel = el('div', '', grupo); riel.id = 'riel';
  var riel2 = el('div', '', grupo); riel2.id = 'riel2';
  var capaCosas = el('div', '', grupo);
  var persiana = el('div', '', grupo, '', '<b></b><i></i>'); persiana.id = 'persiana';
  var postes = el('div', '', grupo, '', '<b></b><b></b>'); postes.id = 'postes';
  var choque = el('div', '', grupo, '', '<u></u><em></em><canvas width="520" height="520"></canvas><i></i>'); choque.id = 'choque';
  var chispa = choque.querySelector('canvas');

  chispero(chispa);
  // partículas finas: largo, grosor y ángulo distintos (semilla fija)
  function chispero(c) {
    var x = c.getContext('2d'), r = L.azar(23);
    x.translate(260, 260); x.lineCap = 'butt'; x.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 90; k++) {
      var a = (r() - .5) * 3.5 + (r() < .12 ? Math.PI : 0), d = 18 + Math.pow(r(), 1.7) * 190, l = 5 + Math.pow(r(), 2) * 58, w = .7 + Math.pow(r(), 2) * 2.6;
      var cae = d * d / 900, x0 = Math.cos(a) * d, y0 = Math.sin(a) * d * 1.15 + cae, x1 = Math.cos(a) * (d + l), y1 = Math.sin(a) * (d + l) * 1.15 + (d + l) * (d + l) / 900;
      var g = x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(255,106,51,0)'); g.addColorStop(.6, 'rgba(255,150,80,.9)'); g.addColorStop(1, 'rgba(255,240,215,1)');
      x.fillStyle = g;
      // trazo afilado: cola en punta, cabeza gruesa
      var nx = -(y1 - y0), ny = x1 - x0, n = Math.hypot(nx, ny) || 1; nx *= w / 2 / n; ny *= w / 2 / n;
      x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 + nx, y1 + ny); x.lineTo(x1 - nx, y1 - ny); x.fill();
      if (r() < .45) { x.fillStyle = 'rgba(255,205,150,' + (.4 + r() * .6) + ')'; x.beginPath(); x.arc(x1 + (r() - .5) * 46, y1 + (r() - .5) * 46, .6 + r() * 1.8, 0, 7); x.fill(); }
    }
  }
  var FX = 118, FY = 190; // origen del piso de la caja dentro de la foto
  function cosa(cls, img, w, h) { return { e: el('div', 'cosa ' + cls, capaCosas, 'width:' + w + 'px;height:' + h + 'px', '<img src="' + IMG + img + '.webp" alt="">'), w: w, h: h }; }
  var placard = cosa('blanda', 'placard', 160, 353);
  var heladera = cosa('blanda', 'heladera', 140, 340);
  // seis cajas distintas (tamaño, cinta, tapa, desgaste, rótulo), con sus caras laterales
  var MED = [[116, 104], [112, 108], [106, 98], [116, 100], [104, 106], [110, 94]];
  var VAR = [0, 1, 2, 3, 4, 5, 3, 0, 1, 4, 5, 2, 0, 3, 4, 1, 2, 5, 3, 0];
  var cajas = []; for (var i = 0; i < 20; i++) cajas.push(cosa('caja', 'caja' + VAR[i], MED[VAR[i]][0], MED[VAR[i]][1]));
  var sillon = cosa('blanda', 'sillon-v', 184, 449);
  var sillonImg = sillon.e.querySelector('img');
  function hunde(on) { var n = IMG + (on ? 'sillon-v-golpe' : 'sillon-v') + '.webp'; if (sillonImg.getAttribute('src') !== n) sillonImg.setAttribute('src', n); }
  [IMG + 'sillon-v-golpe.webp', IMG + 'sillon-v.webp'].forEach(function (n) { new Image().src = n; });
  // x,y = centro sobre el piso; r = giro; s = escala; o = opacidad
  function pon(c, x, y, r, s, o) {
    c.e.style.display = o > 0 ? '' : 'none';
    c.e.style.opacity = o;
    c.e.style.transform = 'translate(' + (FX + x - c.w / 2) + 'px,' + (FY + y - c.h / 2) + 'px) rotate(' + r + 'deg) scale(' + s + ')';
  }
  var az = L.azar(11), giro = []; for (i = 0; i < 20; i++) giro.push((az() - .5) * 7);

  // disposiciones
  function grilla(k, y0) { return [66 + (k % 4) * 122, y0 + Math.floor(k / 4) * 108, giro[k]]; }
  var trabado = [[390, 66], [390, 178], [390, 290], [390, 402], [70, 420], [192, 420], [70, 530], [192, 530], [70, 640], [192, 640], [70, 748], [192, 736]]
    .map(function (p, k) { return [p[0], p[1], giro[k] * 1.6]; });
  var veredaCajas = [[-160, 800, -12], [664, 850, 15], [660, 610, -9], [-164, 590, 9]];

  var FUNDE = 70;
  function caja(cx, top, s, M, rot) {
    var H = 790 + M;
    medio.style.height = M + 'px';
    var f = Math.min(FUNDE, M);   // el tramo de cola entra fundido sobre el del medio
    abajo.style.top = (410 + M - f) + 'px';
    abajo.style.height = (380 + f) + 'px';
    abajo.style.backgroundPosition = '0 ' + (f - 1090) + 'px';
    abajo.style.webkitMaskImage = 'linear-gradient(transparent, #000 ' + f + 'px)';
    sombra.style.height = (H - 160) + 'px';
    var L2 = 468 + M;
    riel.style.top = (FY + L2 - 18) + 'px';
    riel2.style.top = (FY + L2 + 126) + 'px';
    postes.style.top = (FY + L2 - 34) + 'px';
    if (rot) grupo.style.transform = 'translate(' + (cx - H * s / 2) + 'px,' + (top + 730 * s) + 'px) rotate(-90deg) scale(' + s + ')';
    else grupo.style.transform = 'translate(' + (cx - 365 * s) + 'px,' + top + 'px) scale(' + s + ')';
    return L2;
  }
  // borde derecho de la persiana, en coordenadas del piso
  function puerta(x, L2) {
    [persiana, riel, riel2, postes].forEach(function (e) { ver(e, x != null); });
    if (x == null) return;
    // la hoja sale del poste izquierdo y llega hasta x
    persiana.style.width = Math.max(30, FX + x - 40) + 'px';
    persiana.style.transform = 'translate(40px,' + (FY + L2 - 6) + 'px)';
  }

  // 0 · vereda del jueves (p = cuánto se rebobinó)
  function gancho(t, p) {
    var golpeP = t < .5 ? mez(40, 262, entra3(tramo(t, 0, .34))) : 262;
    var rebote = t > .34 && t < 1.1 ? -Math.abs(Math.sin((t - .34) * 17)) * 34 * (1 - tramo(t, .34, 1.1)) : 0;
    var L2 = caja(540, 592 + 16 * p, mez(1.1, 1.04, sale3(tramo(t, 0, 2))), 320);
    var q = suave(tramo(p, 0, .25));
    puerta(mez(golpeP + rebote, -10, q), L2);
    var s = suave(tramo(p, .1, .5));
    hunde(t >= .34 && p < .12);
    chispa.style.transform = 'scale(' + mez(.45, 1, sale3(tramo(t, .34, .62))) + ')';
    pon(sillon, 352 + 40 * s, 735 + 720 * s, 11 + 40 * s, 1 + .12 * s, 1 - tramo(p, .42, .52));
    for (var k = 0; k < 16; k++) {
      var o = k < 12 ? trabado[k] : veredaCajas[k - 12], d = suave(tramo(p, .18 + (15 - k) * .028, .46 + (15 - k) * .028));
      var lado = o[0] < 250 ? -1 : 1;
      pon(cajas[k], o[0] + lado * 620 * d, o[1] + 220 * d, o[2] + lado * 90 * d, 1 + .5 * d, 1 - tramo(d, .7, 1));
    }
    for (k = 16; k < 20; k++) pon(cajas[k], 0, 0, 0, 1, 0);
    var h = suave(tramo(p, .66, .9)), pl = suave(tramo(p, .74, .98));
    pon(heladera, 245 + 80 * h, 180 - 760 * h, 2 - 30 * h, 1 + .4 * h, 1 - tramo(h, .7, 1));
    pon(placard, 86 - 560 * pl, 184 - 300 * pl, -2 - 40 * pl, 1 + .4 * pl, 1 - tramo(pl, .7, 1));
    var pulso = tramo(t, .34, .44) * (1 - p * 6);
    choque.style.opacity = lim(pulso * (.75 + .25 * Math.sin(t * 9)));
    choque.style.transform = 'translate(' + (FX + golpeP + rebote) + 'px,' + (FY + L2 + 60) + 'px)';
  }
  // portada: la misma escena con la caja corta, para que puerta y sillón se vean grandes
  function portada() {
    gancho(1.6, 0);
    var L2 = caja(540, 552, 1.11, 100);
    puerta(262, L2);
    hunde(true); chispa.style.transform = 'none';
    pon(sillon, 350, 410, 11, 1, 1);
    for (var k = 8; k < 20; k++) pon(cajas[k], 0, 0, 0, 1, 0);
    [[70, 420], [192, 420]].forEach(function (p, k) { pon(cajas[4 + k], p[0], p[1], giro[k + 4] * 1.6, 1, 1); });
    pon(cajas[6], 0, 0, 0, 1, 0); pon(cajas[7], 0, 0, 0, 1, 0);
    choque.style.opacity = 1;
    choque.style.transform = 'translate(' + (FX + 262) + 'px,' + (FY + L2 + 60) + 'px)';
  }
  window.escenaPortada = portada;
  // 9.45 · la caja intacta, acostada
  function giroEscena(t) {
    var p = sale3(tramo(t, 9.45, 12)), baja = suave(tramo(t, 9.95, 10.4));
    var y = mez(930, 1120, baja);
    caja(mez(525, 548, p), y, mez(.975, 1.0, p), 320, true);
    calida.style.transform = 'translateY(' + (y + 360) + 'px)';
    puerta(null);
    [placard, heladera, sillon].concat(cajas).forEach(function (c) { pon(c, 0, 0, 0, 1, 0); });
  }
  // caída de un bulto: t0 = instante en que apoya
  function cae(c, t, t0, x, y, r) { var p = entra3(tramo(t, t0 - .26, t0)); pon(c, x, y - 90 * (1 - p), r + 10 * (1 - p), 1 + .65 * (1 - p), tramo(t, t0 - .26, t0 - .18)); }
  var LLEGA = { sillon: 16.55, placard: 17.3, heladera: 18.0, caja: function (k) { return 18.55 + k * .056; } };
  // 16 · ocupación y camión sugerido
  function carga(t) {
    hunde(false);
    var a = suave(tramo(t, 20.25, 21.05));
    caja(540, mez(694, 690, a), mez(1.0, .8, a), mez(320, 650, a));
    puerta(null);
    cae(sillon, t, LLEGA.sillon, 403, 232, 0);
    cae(placard, t, LLEGA.placard, 88, 185, 0);
    cae(heladera, t, LLEGA.heladera, 240, 178, 0);
    var alerta = tramo(t, 19.45, 19.65) * (1 - tramo(t, 20.45, 20.75));
    for (var k = 0; k < 20; k++) {
      var v = grilla(k, 510), w = grilla(k, 530), m = suave(tramo(t, 20.4 + k * .01, 20.9 + k * .01));
      cae(cajas[k], t, LLEGA.caja(k), mez(v[0], w[0], m), mez(v[1], w[1], m), v[2] * (1 - m * .6));
      cajas[k].e.classList.toggle('fuera', k >= 12);
      cajas[k].e.style.setProperty('--alerta', k >= 12 ? alerta : 0);
    }
    choque.style.opacity = 0;
  }
  // 26 · vuelta a la vereda con el camión de 3 m
  var CIERRA = 27.55;
  function vuelta(t) {
    hunde(false);
    var L2 = caja(540, 596, mez(.855, .825, sale3(tramo(t, 26, 29))), 650);
    var p = tramo(t, 26.35, CIERRA); p = p * p * (1.6 - .6 * p);
    var reb = t > CIERRA && t < CIERRA + .35 ? -Math.sin((t - CIERRA) / .35 * Math.PI) * 9 : 0;
    puerta(mez(40, 578, p) + reb, L2);
    pon(sillon, 403, 232, 0, 1, 1); pon(placard, 88, 185, 0, 1, 1); pon(heladera, 240, 178, 0, 1, 1);
    for (var k = 0; k < 20; k++) { var w = grilla(k, 530); pon(cajas[k], w[0], w[1], w[2] * .4, 1, 1); cajas[k].e.classList.remove('fuera'); }
    choque.style.opacity = 0;
  }

  var velo = el('div', '', escena); velo.id = 'velo';
  var calida = el('div', '', escena); calida.id = 'calida';

  // ---------- rótulos y títulos ----------
  L.micros([['ESTIBA · FLETES', 'JUEVES 17/12', 0.05, 2], ['ESTIBA · FLETES', 'REBOBINANDO', 2, 5], ['ESTIBA · FLETES', 'LUNES 14/12', 5, 12],
    ['ESTIBA · FLETES', 'LO ARMA TU CLIENTE', 12, 16], ['ESTIBA · FLETES', 'VISTA DE LA CAJA', 16, 23], ['ESTIBA · FLETES', 'TE LLEGA A VOS', 23, 26], ['ESTIBA · FLETES', 'JUEVES 17/12', 26, 29]]);

  var gT = el('div', 'titular', root, 'font-size:126px', '<span><em>Llegaste y</em></span><span><em class="gris">no entraba todo.</em></span>');
  var gL = gT.querySelectorAll('span');
  gL[0].style.opacity = 1; L.entra(gL[1], .06); L.sale(gL, 1.9);
  var rot1 = el('div', 'rotulo', root, 'top:1836px', '<i></i>JUEVES 9:20 · VEREDA');
  var negro = document.getElementById('negro');

  var reloj = el('div', '', root, '', '<div class="dia"></div><div class="hora"></div><div class="atras">◀◀ REBOBINANDO</div>' +
    '<div id="semana">' + [['LUN', 14], ['MAR', 15], ['MIÉ', 16], ['JUE', 17]].map(function (d, k) { return '<span style="left:' + (k * 215) + 'px">' + d[0] + '<b>' + d[1] + '</b></span>'; }).join('') + '<div id="marca-dia"></div></div>');
  reloj.id = 'reloj';
  var rDia = reloj.querySelector('.dia'), rHora = reloj.querySelector('.hora'), rMarca = reloj.querySelector('#marca-dia'), rAtras = reloj.querySelector('.atras');
  entra(reloj, 2.06);
  var DIAS = ['Lunes 14', 'Martes 15', 'Miércoles 16', 'Jueves 17'];
  function pintaReloj(t) {
    var p = tramo(t, 2.3, 4.55); p = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    var min = Math.round(mez(3 * 1440 + 9 * 60 + 20, 21 * 60 + 12, p)), d = Math.floor(min / 1440), m = min % 1440;
    var txt = ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2);
    rDia.textContent = DIAS[d]; rHora.textContent = txt;
    rMarca.style.transform = 'translateX(' + (215 * d) + 'px)';
    var fin = t >= 4.55;
    rHora.style.color = fin ? '#ff6a33' : '#f3f0ea';
    rAtras.textContent = fin ? 'ACÁ EMPEZÓ' : '◀◀ REBOBINANDO';
  }

  // 5 · el chat
  function msj(cls, texto, hora) { return '<div class="burbuja ' + cls + '"><p>' + texto + '<span class="h">' + hora + '</span></p></div>'; }
  var ahi = el('div', '', root, '', 'Ahí <em>empezó.</em>'); ahi.id = 'ahi';
  entra(ahi, 4.98);
  var chat = el('div', 'tarjeta', root, '',
    '<div class="av">L</div><div class="nom">Laura Gómez</div><div class="est">en línea</div><div class="linea"></div><div class="feed"><div class="pila">' +
    '<div class="fecha mono">LUNES 14 DE DICIEMBRE</div>' +
    msj('', 'Hola, ¿hacés un flete el jueves?', '21:04') +
    msj('mia', 'Sí. ¿De dónde a dónde?', '21:05') +
    msj('', 'De Caballito a Villa Urquiza.<br>2.º piso por escalera.', '21:07') +
    msj('mia', '¿A qué hora?', '21:08') +
    msj('', 'A las 9 de la mañana.', '21:09') +
    msj('mia nuevo', 'Perfecto. ¿Qué hay que llevar?', '21:11') +
    msj('grande nuevo', 'Son pocas cosas, entra<br>todo en una camioneta.', '21:12') +
    '<div class="foto nuevo"><img src="' + IMG + 'rincon2.webp" alt=""></div>' +
    msj('mia nuevo', 'Dale, va en la camioneta.', '21:14') +
    '</div></div>');
  chat.id = 'chat';
  entra(chat, 4.96);
  var nuevos = chat.querySelectorAll('.nuevo'), LLEGAN = [5.15, 5.6, 6.1, 8.3], pila = chat.querySelector('.pila');
  nuevos.forEach(function (n, k) {
    tl.fromTo(n, { opacity: 0, scale: .6, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: .34, ease: 'back.out(1.5)', immediateRender: true }, LLEGAN[k]);
  });
  // la conversación queda anclada abajo y sube con cada mensaje
  var FEED = 1230;
  function pintaChat(t) {
    function fin(n) { return n.offsetTop + n.offsetHeight; }
    var y = fin(nuevos[0].previousElementSibling);
    nuevos.forEach(function (n, k) { y = mez(y, fin(n), sale3(tramo(t, LLEGAN[k], LLEGAN[k] + .3))); });
    pila.style.transform = 'translateY(' + (FEED - 26 - y) + 'px)';
  }
  L.golpe('#chat', 5.6, 9); L.destello(1500, 5.6, .55, true);

  // 9.45 · el giro
  var giroT = el('div', 'titular centro', root, 'top:262px', '<span style="font-size:96px"><em>El problema</em></span><span style="font-size:168px"><em>no fue</em></span><span style="font-size:168px"><em>el <em class="acento">camión.</em></em></span>');
  var giroL = giroT.querySelectorAll('span');
  giroL.forEach(function (s, k) { tl.fromTo(s, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .16, ease: 'power3.out', immediateRender: false }, 9.45 + k * .03); });
  L.sale(giroL, 11.82);
  L.titulos([[104, ['<em>Fue el presupuesto</em>'], 10.3, 11.92, 790], [190, ['<em class="acento">a ojo.</em>'], 10.44, 11.92, 906]])
    .forEach(function (e) { e.classList.add('centro'); });

  // 12 · la lista del cliente
  var ITEMS = [['Placard', '1,80 × 0,60 m', 'placard', 'height:204px;left:64px;top:9px'],
    ['Sillón 3 cuerpos', '2,10 × 0,90 m', 'sillon', 'width:206px;left:8px;top:69px'],
    ['Heladera', '0,70 × 1,70 m', 'heladera', 'height:204px;left:69px;top:9px'],
    ['Cajas × 20', '50 × 40 cm c/u', 'caja3', 'width:178px;left:22px;top:34px']];
  var lista = el('div', 'tarjeta', root, '',
    '<div class="cab mono">TU LINK · FLETES MARCOS</div><div class="cab d mono">LAURA</div><div class="tit" style="top:104px">¿Qué hay que llevar?</div><div class="sub" style="top:204px">Jue 17/12 · Caballito → Villa Urquiza</div>' +
    ITEMS.map(function (m, k) { return '<div class="fila" style="top:' + (282 + k * 262) + 'px"><div class="mini"><img src="' + IMG + m[2] + '.webp" style="' + m[3] + '" alt=""></div><b>' + m[0] + '</b><span class="med mono">' + m[1] + '</span><div class="ok"></div></div>'; }).join('') +
    '<div id="total"></div><div id="total-s">2.º piso por escalera</div><div id="boton">Ver si entra</div>');
  lista.id = 'lista'; lista.setAttribute('data-pantalla', 'lista-medidas');
  entra(lista, 11.96);
  var filas = lista.querySelectorAll('.fila'), total = lista.querySelector('#total');
  var TOQUES = [12.3, 12.9, 13.5, 14.1];
  TOQUES.forEach(function (t, k) {
    // los cuatro renglones ya están; cada toque lo enciende y le pone la medida
    tl.fromTo(filas[k], { opacity: 0, x: 90 }, { opacity: .5, x: 0, duration: .34, ease: 'expo.out', immediateRender: true }, 12.0 + k * .05);
    tl.fromTo(filas[k], { opacity: .5, scale: .97 }, { opacity: 1, scale: 1, duration: .28, ease: 'back.out(2.4)', immediateRender: false }, t + .1);
    tl.fromTo(filas[k].querySelector('.med'), { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: .3, ease: 'expo.out', immediateRender: true }, t + .12);
    tl.fromTo(filas[k].querySelector('.ok'), { scale: 0 }, { scale: 1, duration: .3, ease: 'back.out(2.6)', immediateRender: true }, t + .12);
    var d = el('div', 'toque', root); d.style.left = '952px'; d.style.top = (262 + 282 + k * 262 + 129) + 'px';
    tl.set(d, { opacity: 0 }, 0);
    tl.fromTo(d, { opacity: 1, scale: .5 }, { opacity: 0, scale: 1.7, duration: .45, ease: 'power2.out', immediateRender: false }, t + .1);
  });
  tl.to('#boton', { scale: .94, duration: .08 }, 15.45); tl.to('#boton', { scale: 1, duration: .22, ease: 'back.out(3)' }, 15.53);

  // 16 · ocupación
  var ocup = el('div', 'tarjeta', root, '', '<div class="cab mono">OCUPACIÓN DE LA CAJA</div><div class="num"></div><div class="lab">Camioneta<br><span style="position:static" class="que"></span></div><div class="barra"><i></i></div>');
  ocup.id = 'ocup'; ocup.setAttribute('data-pantalla', 'ocupacion-caja');
  entra(ocup, 15.96);
  var num = ocup.querySelector('.num'), que = ocup.querySelector('.que'), bar = ocup.querySelector('.barra i');
  var sug = el('div', 'tarjeta', root, '', '<div class="t1">No entra en una camioneta.</div><div class="t2b">La carga se pasa.</div><div class="t2">Va camión de 3 m.</div><div class="barra"><i></i></div><div class="pc"></div>');
  sug.id = 'sug'; sug.setAttribute('data-pantalla', 'camion-sugerido');
  entra(sug, 19.96);
  var pc = sug.querySelector('.pc'), bar2 = sug.querySelector('.barra i');
  L.golpe('#sug', 20.3, 8);
  var t2 = sug.querySelector('.t2'), t2b = sug.querySelector('.t2b'), SUG = 21.15;
  tl.fromTo(t2, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .28, ease: 'expo.out', immediateRender: true }, SUG);
  [LLEGA.sillon, LLEGA.placard, LLEGA.heladera].forEach(function (t) { L.golpe('#mundo', t, 8); });
  function sube(t, t0, a, b) { return mez(a, b, sale3(tramo(t, t0, t0 + .28))); }
  function pintaCarga(t) {
    var v = 0;
    if (t >= LLEGA.sillon) v = sube(t, LLEGA.sillon, 0, 38);
    if (t >= LLEGA.placard) v = sube(t, LLEGA.placard, 38, 64);
    if (t >= LLEGA.heladera) v = sube(t, LLEGA.heladera, 64, 81);
    if (t >= LLEGA.caja(0)) v = mez(81, 103, tramo(t, LLEGA.caja(0), LLEGA.caja(19)));
    v = Math.round(v);
    num.textContent = v + '%'; num.style.color = v > 100 ? '#ff6a33' : '#f3f0ea';
    bar.style.transform = 'scaleX(' + Math.min(v, 100) / 100 + ')'; bar.style.background = v > 100 ? '#ff6a33' : '#f3f0ea';
    que.textContent = t < LLEGA.placard ? (t < LLEGA.sillon ? 'vacía' : 'sillón') : t < LLEGA.heladera ? '+ placard' : t < LLEGA.caja(0) ? '+ heladera' : '+ 20 cajas';
    var w = Math.round(mez(103, 78, suave(tramo(t, 20.6, 21.1))));
    ver(t2b, t < SUG);
    pc.textContent = w + '%'; bar2.style.transform = 'scaleX(' + Math.min(w, 100) / 100 + ')';
    var ok = w <= 100; bar2.style.background = ok ? '#f3f0ea' : '#ff6a33'; pc.style.color = ok ? '#f3f0ea' : '#ff6a33';
  }

  // 23 · la reserva
  function mini(img, x, y, w, h, r, extra) { return '<img src="' + IMG + img + '.webp" alt="" style="position:absolute;left:' + (x - w / 2) + 'px;top:' + (y - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px;transform:rotate(' + r + 'deg);' + (extra || 'filter:drop-shadow(7px 9px 7px rgba(0,0,0,.6))') + '">'; }
  // la misma carga vista a lo largo: interior de la caja acostado
  function cargada(px, py, s) {
    var h = '<div style="position:absolute;left:' + px + 'px;top:' + py + 'px;width:1440px;height:730px;transform:scale(' + s + ');transform-origin:0 0">' +
      '<div style="position:absolute;left:355px;top:-355px;width:730px;height:1440px;transform:rotate(-90deg)">' +
      '<div style="position:absolute;left:0;top:0;width:730px;height:1060px;background:url(' + IMG + 'camion-recto.webp) 0 0/730px 1470px"></div>' +
      '<div style="position:absolute;left:0;top:990px;width:730px;height:450px;background:url(' + IMG + 'camion-recto.webp) 0 -1020px/730px 1470px;-webkit-mask-image:linear-gradient(transparent,#000 70px)"></div>' +
      mini('sillon-v', FX + 403, FY + 232, 184, 449, 0) + mini('placard', FX + 88, FY + 185, 160, 353, 0) + mini('heladera', FX + 240, FY + 178, 140, 340, 0);
    for (var k = 0; k < 20; k++) { var w = grilla(k, 530); h += mini('caja' + VAR[k], FX + w[0], FY + w[1], MED[VAR[k]][0], MED[VAR[k]][1], w[2] * .4); }
    return h + '</div></div>';
  }
  var res = el('div', 'tarjeta', root, '',
    '<div class="cab mono">FLETES MARCOS</div><div class="cab d mono">AHORA</div><div class="tilde"></div><div class="h1">Nueva reserva</div><div class="h2">De Laura Gómez, por tu link</div>' +
    '<div class="cuando">Jueves 17 de diciembre</div><div class="hora">9:00 h</div><div id="plano">' + cargada(21, 6, .587) + '</div>' +
    [['RUTA', 'Caballito → Villa Urquiza'], ['CAMIÓN', 'Camión de 3 m'], ['CARGA', '23 bultos'], ['PISO', '2.º por escalera']].map(function (d, k) { return '<div class="dato" style="top:' + (1084 + k * 76) + 'px"><small class="mono">' + d[0] + '</small><b>' + d[1] + '</b></div>'; }).join('') +
    '<div id="conf">Confirmar reserva</div>');
  res.id = 'reserva'; res.setAttribute('data-pantalla', 'reserva-definida');
  entra(res, 22.96);
  var datos = res.querySelectorAll('.dato');
  [23.0, 23.04, 23.08, 23.12].forEach(function (t, k) { tl.fromTo(datos[k], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .18, ease: 'power2.out', immediateRender: true }, t); });
  var conf = res.querySelector('#conf');
  tl.to(conf, { scale: .95, duration: .07 }, 24.55);
  tl.to(conf, { scale: 1, backgroundColor: '#ff6a33', duration: .18, ease: 'back.out(3)' }, 24.62);
  tl.fromTo({ a: 0 }, { a: 0 }, { a: 1, duration: .01, immediateRender: false }, 24.62);
  L.golpe('#reserva', 24.62, 8); L.destello(1745, 24.62, .9, true);

  // 26 · la vereda, otra vez
  L.titulos([[134, ['<em>Llegaste</em>'], 26.12, 28.75, 246], [134, ['<em class="gris">y entró todo.</em>'], CIERRA, 28.75, 384]]);
  var rot2 = el('div', 'rotulo', root, 'top:1832px', '<i></i>JUEVES 9:20 · VEREDA');
  L.golpe('#mundo', CIERRA, 10); L.destello(1650, CIERRA, 1, true); L.estallido(690, 1650, CIERRA, 34, 5);

  // 29 · cierre
  var cierre = el('div', '', root, '', '<div id="marcaG"><div class="pieza" id="p1"></div><div class="pieza" id="p2"></div><div class="pieza" id="p3"></div></div><div id="nombre">Estiba</div><div id="lema">Armá tu link en Estiba</div><div id="arroba">@estiba.fletes</div><div id="estibado"></div>');
  cierre.id = 'cierre';
  var estibado = cierre.querySelector('#estibado');
  // la misma carga, ya estibada: cada pieza entra y calza
  var BULTOS = [['sillon', 318, 1546, 500, 205, 0], ['heladera', 800, 1497, 108, 262, 90], ['placard', 800, 1611, 106, 234, 90],
    ['caja0', 135, 1752, 130, 117, 0], ['caja3', 270, 1752, 130, 112, 0], ['caja2', 405, 1754, 122, 113, 0], ['caja1', 540, 1750, 126, 122, 0], ['caja5', 675, 1756, 128, 109, 0], ['caja4', 810, 1750, 120, 122, 0], ['caja0', 945, 1752, 130, 117, 0]];
  estibado.innerHTML = BULTOS.map(function (b) { return mini(b[0], b[1], b[2], b[3], b[4], b[5], 'filter:drop-shadow(12px 18px 14px rgba(0,0,0,.65))'); }).join('');
  var bultos = estibado.querySelectorAll('img');
  bultos.forEach(function (b, k) {
    var t = 28.36 + k * .022, lado = BULTOS[k][1] < 540 ? -1 : 1;
    tl.fromTo(b, { x: lado * 700, opacity: 0 }, { x: 0, opacity: 1, duration: .42, ease: 'expo.out', immediateRender: true }, t);
  });
  function golpeP(sel, t, dx, dy) { tl.fromTo(sel, { x: dx, y: dy, opacity: 0, scale: 1.25 }, { x: 0, y: 0, opacity: 1, scale: 1, duration: .18, ease: 'power3.in', immediateRender: true }, t - .18); L.golpe('#cierre', t, 6); }
  // la primera pieza ya está apoyada en el cambio; el golpe la asienta
  tl.fromTo('#p3', { scale: 1.07 }, { scale: 1, duration: .14, ease: 'power3.in', immediateRender: true }, 28.92); L.golpe('#cierre', 29.06, 6);
  // el logo se arma grande en el centro y sube cuando entra el nombre
  tl.fromTo('#marcaG', { y: 390, scale: 1.34, transformOrigin: '540px 526px' }, { y: 0, scale: 1, duration: .26, ease: 'power3.inOut', immediateRender: true }, 30.03);
  golpeP('#p1', 29.46, -520, 0); golpeP('#p2', 29.86, 0, -420);
  L.golpe('#cierre', 30.25, 11); L.destello(522, 30.25, .9, true); L.estallido(740, 420, 30.25, 18, 9);
  tl.fromTo('#nombre', { opacity: 0, scale: 1.35, filter: 'blur(14px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .28, ease: 'expo.out', immediateRender: true }, 30.25);
  tl.set('#lema', { opacity: 0 }, 0); tl.set('#arroba', { opacity: 0 }, 0);
  L.entra(cierre.querySelector('#lema'), 30.75); L.entra(cierre.querySelector('#arroba'), 31.3);
  tl.to(estibado, { y: -14, duration: 2.6, ease: 'none' }, 30.4);

  // ---------- luz en cada corte ----------
  [2, 5, 9.45, 12, 16, 20, 23, 26, 29].forEach(function (t, k) {
    if (t !== 20) L.fuga(t - .06);
    L.destello([980, 960, 1010, 420, 660, 660, 900, 560, 940][k], t, .85, k % 2 === 0);
  });

  // ---------- la escena, cuadro a cuadro ----------
  function pinta(t) {
    var enMundo = t < 5 || (t >= 9.45 && t < 12) || (t >= 16 && t < 23) || (t >= 26 && t < 29);
    ver(escena, t < 29);
    negro.style.visibility = t < 1 ? 'hidden' : '';
    ver(calida, t >= 9.45 && t < 12);
    ver(giroT, t >= 9.45 && t < 12); ver(gT, t < 2);
    ver(mundo, enMundo);
    var f = 'none', z = 1;
    if (t < 2) { gancho(t, 0); }
    else if (t < 5) { var p = tramo(t, 2.05, 4.55); gancho(t, p); var b = tramo(t, 2, 2.3); f = 'brightness(' + mez(1, .5, b) + ') blur(' + (mez(0, 4, b) + 5 * Math.sin(p * Math.PI)) + 'px)'; }
    else if (t >= 9.45 && t < 12) { giroEscena(t); }
    else if (t >= 16 && t < 23) { carga(t); pintaCarga(t); }
    else if (t >= 26 && t < 29) { vuelta(t); }
    if ((t >= 5 && t < 9.45) || (t >= 12 && t < 16) || (t >= 23 && t < 26)) f = 'brightness(.55) blur(10px)';
    if (t >= 5 && t < 29) z = 1.06 - .06 * tramo(t % 4, 0, 4);
    mundo.style.filter = f === 'none' ? '' : f;
    vereda.style.filter = f === 'none' ? '' : f;
    vereda.style.transform = 'scale(' + (t < 5 ? 1.04 : z) + ')';
    velo.style.opacity = t >= 9.45 && t < 12 ? .35 : 1;
    ver(rot1, t < 2); ver(reloj, t >= 2 && t < 5); if (t >= 2 && t < 5) pintaReloj(t);
    ver(ahi, t >= 5 && t < 9.45); ver(chat, t >= 5 && t < 9.45); if (t >= 5 && t < 9.45) pintaChat(t);
    ver(lista, t >= 12 && t < 16);
    total.textContent = [0, 1, 2, 3, 23][TOQUES.filter(function (x) { return t >= x; }).length] + (t >= TOQUES[0] && t < TOQUES[1] ? ' bulto' : ' bultos');
    ver(ocup, t >= 16 && t < 20); ver(sug, t >= 20 && t < 23);
    ver(res, t >= 23 && t < 26);
    conf.textContent = t >= 24.62 ? 'Reserva confirmada' : 'Confirmar reserva';
    ver(rot2, t >= 26.5 && t < 29);
    ver(cierre, t >= 29);
  }
  window.pinta = pinta;
  var reloj0 = { t: 0 };
  tl.to(reloj0, { t: DUR, duration: DUR, ease: 'none', onUpdate: function () { pinta(reloj0.t); } }, 0);
  pinta(0);
})();
