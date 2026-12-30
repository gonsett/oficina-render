// Escena del reel "La campera". Determinista: lienzoRender(t) dibuja el cuadro completo.
// Mundo = píxeles de la campera renderizada. El gancho de la campera está en (0,0). Luz = relleno + pasada de sol recortada por la ventana.
(function () {
  var cv = document.getElementById('lienzo'), g = cv.getContext('2d');
  var BASE = window.LIENZO_BASE || 'compositions/img/';
  var IMG = {}, listo = false, ultimo = 0;
  function lz(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var objC = lz(1080, 1920), go = objC.getContext('2d'), solC = lz(1080, 1920), gs = solC.getContext('2d');
  var murC = lz(1080, 1920), gm = murC.getContext('2d'), maskC = lz(270, 480), gk = maskC.getContext('2d'), borroso = lz(1080, 1920);
  var SIL = {};
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function P(t, a, b) { return cl((t - a) / (b - a), 0, 1); }
  function mix(a, b, p) { return a + (b - a) * p; }
  function io(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function out(p) { return 1 - Math.pow(1 - p, 3); }
  function azar(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  var GANCHOS = [-1640, -820, 0, 900], GORRA_X = 900, D = 128;
  var sh4 = lz(270, 480), sg = sh4.getContext('2d'), rimC = lz(1080, 1920), rg = rimC.getContext('2d');
  maskC.width = 540; maskC.height = 960;

  /* ---------- caída y balanceo ---------- */
  function caida(t, t0) {
    if (t < t0) return 0;
    var p = (t - t0) / .17; if (p < 1) return D * p * p;
    var q = t - t0 - .17; return D - 30 * Math.exp(-6.5 * q) * Math.sin(17 * q);
  }
  function rotura(e, t, t0) {
    if (t < t0) { e.dy = 9 * P(t, t0 - .45, t0); return; }
    var p = P(t, t0, t0 + .24), q = Math.max(0, t - t0 - .24);
    e.roto = true; e.tRoto = t0; e.k = Math.max(.001, p * p);
    e.bamb = .06 * Math.exp(-1.6 * q) * Math.sin(5.2 * q);
    e.colgajo = .5 * Math.exp(-2.2 * (t - t0)) * Math.sin(11 * (t - t0));
    e.phiD = -.12 * Math.exp(-3 * q) * Math.sin(9 * q);
  }
  function estado(t) {
    var e = { k: 0, bamb: 0, colgajo: 0, dy: 0, dyLag: 0, th: 0, phiD: 0, phiI: 0, polvo: 0, hilos: 0, roto: false, tRoto: 99, limpio: true };
    if (t < 2.6) {
      var t0 = .45;
      rotura(e, t, t0);
      e.polvo = 1;
    } else if (t < 15.2) {
      var u = t - 2.6;
      e.th = .075 * Math.exp(-.55 * u) * Math.cos(3.3 * u);
      var f = P(t, 7.5, 8.15), r = t > 8.15 ? Math.exp(-7 * (t - 8.15)) * Math.sin(17 * (t - 8.15)) : 0;
      e.phiD = -.17 * (1 - f * f) - .035 * r;
      e.phiI = .02 * Math.exp(-.6 * u) * Math.sin(3.3 * u);
      e.polvo = io(P(t, 10.6, 15.0)); e.hilos = -1;
    } else {
      rotura(e, t, 16.75);
      e.polvo = 1;
    }
    return e;
  }

  /* ---------- cámara y luz ---------- */
  function cam(s, x, y) { return { s: s, x: x, y: y }; } // (x,y) = dónde cae el gancho de la campera en pantalla
  function camara(t) {
    var p;
    if (t < 2.6) { p = out(P(t, 0, 2.6)); return cam(mix(.78, .73, p), mix(556, 548, p), mix(838, 848, p)); }
    if (t < 6.4) { p = out(P(t, 2.6, 6.4)); return cam(mix(.64, .59, p), mix(585, 560, p), mix(830, 815, p)); }
    if (t < 10.6) { p = P(t, 6.4, 10.6); return cam(mix(2.05, 2.25, p), mix(590, 560, p), mix(1100, 1130, p)); }          // macro: presilla sobre el bronce
    if (t < 13.7) { p = P(t, 10.6, 13.7); return cam(.50, mix(300, 410, p), 800); }                                    // perchero abierto, ganchos vacíos
    if (t < 15.45) { p = P(t, 13.7, 15.45); return cam(mix(1.85, 2.0, p), mix(20, -40, p), mix(620, 580, p)); }      // macro rasante del hombro
    if (t < 18.4) { p = P(t, 15.45, 18.4); return cam(mix(.70, .74, p), mix(440, 455, p), mix(830, 815, p)); }
    if (t < 33) { p = P(t, 18.4, 20); return cam(mix(.54, .57, p), mix(720, 705, p), mix(840, 832, p)); }
    p = io(P(t, 37, 38.1)); return cam(.54, 370, mix(730, 712, p));
  }
  // fill: sombra del lado opuesto a la luz · key: color del sol · lado: de dónde viene (-1 izquierda, 1 derecha)
  function luz(t) {
    var calido = '255,170,92', neutro = '255,226,190', frio = '150,196,255';
    var L = { key: calido, lado: -1, a: .9, v: null, sombra: '14,7,3', relleno: .30, muro: .5, lavado: null };
    function v(cx, cy, w, h, sk, piso) { return { cx: cx, cy: cy, w: w, h: h, sk: sk, piso: piso, barra: 74 }; }
    if (t < 2.6) { L.v = v(470 + 26 * t, 1080, 940, 1400, .32, .22); }
    else if (t < 10.6) { L.key = frio; L.sombra = '6,12,28'; L.relleno = .50; L.muro = .22; L.a = 1; L.lavado = '70,104,150';
      L.lado = -1; L.v = t < 6.4 ? v(380 + 26 * (t - 2.6), 1060, 760, 1350, .34, .10) : v(330 + 40 * (t - 6.4), 930, 900, 1300, .42, .12); }
    else if (t < 12.2) { var p = P(t, 10.6, 12.2); L.key = neutro; L.sombra = '12,9,8'; L.lado = -1; L.v = v(mix(260, 560, p), 1100, 700, 1250, .40, .06); }
    else if (t < 13.7) { var q = P(t, 12.2, 13.7); L.key = neutro; L.sombra = '12,9,8'; L.lado = 1; L.v = v(mix(760, 470, q), 1120, 700, 1250, -.40, .06); }
    else if (t < 15.45) { L.lado = -1; L.relleno = .38; L.v = v(mix(380, 700, P(t, 13.7, 15.45)), 900, 760, 1400, .55, .08); }
    else if (t < 33) { L.lado = 1; L.v = v(690 - 30 * (t - 15.45), 1100, 780, 1350, -.34, .12); }
    else { L.lado = -1; L.v = v(430 + 16 * (t - 33), 1100, 1000, 1400, .30, .26); L.fondoBaja = .50 * io(P(t, 37, 38.2)); }
    return L;
  }

  function ventana(v) {
    gk.setTransform(1, 0, 0, 1, 0, 0); gk.clearRect(0, 0, 540, 960); gk.filter = 'none';
    gk.fillStyle = 'rgba(0,0,0,' + v.piso + ')'; gk.fillRect(0, 0, 540, 960);
    gk.filter = 'blur(1px)'; gk.fillStyle = '#000';
    var cx = v.cx / 2, cy = v.cy / 2, w = v.w / 2, h = v.h / 2, b = v.barra / 2, pw = (w - b) / 2, ph = (h - b) / 2;
    gk.translate(cx, cy); gk.rotate(v.sk > 0 ? .42 : -.42);
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) gk.fillRect(-w / 2 + i * (pw + b), -h / 2 + j * (ph + b), pw, ph);
    gk.setTransform(1, 0, 0, 1, 0, 0);
    gk.filter = 'none';
  }

  /* ---------- dibujo de objetos ---------- */
  function mundo(x, C) { x.setTransform(C.s, 0, 0, C.s, C.x, C.y); }
  function tabla(x, C) { mundo(x, C); x.drawImage(IMG.tabla_larga, -4800, -259, 9840, 230); }
  function vibra(i, t) { // temblor del gancho tras cada golpe
    var v = 0;
    [[.62, 2], [16.92, 2], [34.62, 3], [8.15, 2]].forEach(function (q) { if (q[1] === i && t > q[0] && t < q[0] + .8) v += 9 * Math.exp(-7 * (t - q[0])) * Math.sin(70 * (t - q[0])); });
    return v;
  }
  function gancho(x, C, i, t) { mundo(x, C); x.drawImage(IMG.gancho_hd, GANCHOS[i] - 75, -245 + vibra(i, t), 260, 320); }
  // gancho entero por delante de una tela: la sombra es su propia silueta desenfocada y cae solo sobre esa tela
  var somC = lz(1080, 1920), so = somC.getContext('2d'), silC = lz(1080, 1920), si = silC.getContext('2d');
  function ganchoDelante(x, C, i, t, tela) {
    si.setTransform(1, 0, 0, 1, 0, 0); si.globalCompositeOperation = 'source-over'; si.clearRect(0, 0, 1080, 1920);
    gancho(si, C, i, t); si.setTransform(1, 0, 0, 1, 0, 0);
    si.globalCompositeOperation = 'source-in'; si.fillStyle = 'rgb(8,4,2)'; si.fillRect(0, 0, 1080, 1920);
    so.setTransform(1, 0, 0, 1, 0, 0); so.globalCompositeOperation = 'source-over'; so.clearRect(0, 0, 1080, 1920);
    so.save(); so.beginPath(); so.rect(C.x + (GANCHOS[i] - 120) * C.s, C.y - 260 * C.s, 380 * C.s, 360 * C.s); so.clip(); // solo la zona del gancho, con margen de sobra: abarata el desenfoque
    [[8, 10, 7, .6], [3, 4, 2.5, .6]].forEach(function (q) { so.filter = 'blur(' + (q[2] * C.s) + 'px)'; so.globalAlpha = q[3]; so.drawImage(silC, q[0] * C.s, q[1] * C.s); });
    so.filter = 'none'; so.globalAlpha = 1; so.globalCompositeOperation = 'destination-in'; tela(so); so.restore();
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(somC, 0, 0); gancho(x, C, i, t); x.restore();
  }
  // campera fotográfica de una sola pieza. Se dibuja de una vez (sin filas): no quedan uniones.
  // px de la foto de referencia -> mundo: el cuello (1190,150) queda en (-6,112)
  var OX = 1011, OY = 130, ESC = .84 / 2.052;
  function campX() { return -6 + (OX - 1190 * 2.052) * ESC; }
  function campY() { return 112 + (OY - 150 * 2.052) * ESC; }
  var A0 = [-121, 106], A1 = [-11, -4]; // borde del cuello (izquierda) que se traba en la curva del gancho
  function pose(x, C, e) {
    mundo(x, C); x.rotate(e.th);
    var k = e.k || 0;
    if (k <= 0) { x.translate(0, e.dy); return; }
    var kk = io(k), ax = mix(A0[0], A1[0], kk), ay = mix(A0[1], A1[1], kk) + Math.sin(Math.PI * k) * 120;
    x.translate(ax, ay); x.rotate(.22 * kk + e.bamb); x.translate(-A0[0], -A0[1]);
  }
  function pieza(x, im) { x.drawImage(im, campX(), campY(), IMG.campera.width * ESC, IMG.campera.height * ESC); }
  function campera(x, C, e) {
    pose(x, C, e);
    x.save(); var sw = cl((e.phiD - e.phiI) * .16, -.035, .035); // vaivén de la tela: inclinación continua desde el cuello
    x.translate(0, 112); x.transform(1, 0, sw, 1, 0, 0); x.translate(0, -112);
    pieza(x, IMG.campera); if (e.polvo > 0) { x.globalAlpha = e.polvo * .85; pieza(x, IMG.campera_polvo); x.globalAlpha = 1; }
    x.restore();
  }

  /* ---------- la presilla: cinta de la misma gabardina, trazada a resolución de pantalla ---------- */
  var TRAMA = null;
  function curva(x, p) { x.beginPath(); x.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) x.bezierCurveTo(p[i][0], p[i][1], p[i][2], p[i][3], p[i][4], p[i][5]); }
  function cinta(x, C, p, sombra, f) {
    f = f || 1;
    if (!TRAMA) { TRAMA = x.createPattern(IMG.trama, 'repeat'); if (TRAMA.setTransform) TRAMA.setTransform(new DOMMatrix([.42, 0, 0, .42, 0, 0])); }
    x.save(); x.lineCap = 'butt'; x.lineJoin = 'round';
    function raya(w, st, dash) { curva(x, p); x.lineWidth = w * f; x.strokeStyle = st; x.setLineDash(dash || []); x.stroke(); }
    if (sombra) { x.save(); x.globalCompositeOperation = 'source-atop'; x.translate(5, 6); x.filter = 'blur(' + (3 * C.s) + 'px)'; raya(20, 'rgba(10,5,2,.75)'); x.restore(); }
    raya(19, '#3a2410');
    raya(17, TRAMA); raya(17, 'rgba(255,196,120,.10)');
    raya(12.6, 'rgba(236,208,160,.75)', [3.4, 2.2]); raya(10.6, TRAMA);
    raya(6, 'rgba(255,214,160,.14)'); x.restore();
  }
  function pie(x, px, py, ang) { // remate cosido sobre el cuello
    x.save(); x.translate(px, py); x.rotate(ang || 0);
    x.shadowColor = 'rgba(10,5,2,.6)'; x.shadowBlur = 5; x.shadowOffsetY = 3; x.fillStyle = TRAMA; x.fillRect(-11.5, -7, 23, 17); x.shadowColor = 'transparent';
    x.strokeStyle = 'rgba(58,36,16,.9)'; x.lineWidth = 1.4; x.strokeRect(-11.5, -7, 23, 17);
    x.strokeStyle = 'rgba(236,208,160,.75)'; x.lineWidth = 1.1; x.setLineDash([3, 1.8]); x.strokeRect(-8.5, -4, 17, 11); x.beginPath(); x.moveTo(-8.5, -4); x.lineTo(8.5, 7); x.moveTo(8.5, -4); x.lineTo(-8.5, 7); x.stroke(); x.restore();
  }
  function hilachas(x, px, py, ang, semilla) {
    var r = azar(semilla); x.save(); x.lineCap = 'round';
    for (var i = 0; i < 16; i++) { var ox = (r() - .5) * 15, a = ang + (r() - .5) * 1.1, l = 4 + r() * 11; x.strokeStyle = r() < .5 ? '#c79a60' : '#8a6030'; x.lineWidth = .8 + r() * .9;
      x.beginPath(); x.moveTo(px + ox, py); x.quadraticCurveTo(px + ox + Math.cos(a) * l * .5 + (r() - .5) * 4, py + Math.sin(a) * l * .5, px + ox + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    x.restore();
  }
  // apoyo de la curva del gancho: (-11,-8). La bocha y la punta pasan por delante del tramo izquierdo.
  function puntaGancho(x, C, dy) {
    x.save(); mundo(x, C); x.beginPath(); x.arc(-37, -43, 27, 0, 7); x.rect(-53, -40, 16, 45); x.clip();
    x.drawImage(IMG.gancho_hd, GANCHOS[2] - 75, -245 + (dy || 0), 260, 320); x.restore();
  }
  function presilla(x, C, e) {
    if (!e.roto) {
      mundo(x, C); x.rotate(e.th);
      var y1 = 108 + e.dy;
      cinta(x, C, [[-34, y1], [-37, 62 + e.dy, -39, 4, -17, 2], [2, 0, 14, 62 + e.dy, 22, y1]], true);
      pie(x, -34, y1, -.05); pie(x, 22, y1, .06); puntaGancho(x, C);
    } else {
      // la mitad cosida al cuello: dos cabos cortos, deshilachados
      pose(x, C, e);
      cinta(x, C, [[-27, 110], [-28, 92, -33, 82, -42, 76]], true); hilachas(x, -42, 76, -2.5, 31); pie(x, -27, 110, -.06);
      cinta(x, C, [[24, 112], [25, 94, 30, 84, 40, 78]], true); hilachas(x, 40, 78, -.6, 32); pie(x, 24, 112, .06);
      if (e.k > .6) agarre(x, C, e);
      // la mitad rota cuelga del brazo de la curva, en el aire, sobre la madera
      mundo(x, C); x.translate(24, -74); x.rotate(e.colgajo * .7); x.translate(-18, 56);
      cinta(x, C, [[-1, -9], [0, -36, 6, -62, 19, -60], [33, -58, 40, -38, 43, -14]], true, 1.15);
      hilachas(x, -1, -10, 1.7, 41); hilachas(x, 43, -15, 1.4, 42);
    }
  }
  // tela tomada por el borde: pliegues de tensión desde el apoyo, punta y bocha del gancho por delante, con sombra de contacto
  function agarre(x, C, e) {
    x.save(); pose(x, C, e); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round';
    x.translate(A0[0], A0[1]); x.rotate(-.22);
    [[-62, 150, 13, .5], [8, 230, 17, .55], [88, 185, 12, .45], [150, 80, 9, .35]].forEach(function (q) {
      [[0, 'rgba(30,14,4,', 1.15], [-1, 'rgba(255,214,160,', .3]].forEach(function (c) {
        var gr = x.createLinearGradient(0, 0, q[0], q[1]); gr.addColorStop(0, c[1] + (q[3] * c[2]) + ')'); gr.addColorStop(1, c[1] + '0)');
        x.filter = 'blur(' + (4 * C.s) + 'px)'; x.strokeStyle = gr; x.lineWidth = q[2]; x.beginPath(); x.moveTo(c[0] * q[2], 6); x.quadraticCurveTo(q[0] * .35 + c[0] * q[2], q[1] * .55, q[0] + c[0] * q[2], q[1]); x.stroke();
      });
    });
    x.filter = 'none'; x.restore();
    ganchoDelante(x, C, 2, e.t, function (q) { pose(q, C, e); pieza(q, IMG.campera); });
  }
  function frenteGancho() {}

  /* ---------- gorra: la copa apoyada directamente sobre el gancho ---------- */
  function gorraPos(t) {
    var t0 = 33.75, t1 = 34.62;
    if (t < t0) return null;
    var p = P(t, t0, t1), q = Math.max(0, t - t1);
    var x = mix(GORRA_X + 1150, GORRA_X, p * (2 - p) * .5 + p * .5), y = mix(260, 0, p) - Math.sin(Math.PI * p) * 420;
    var r = (p - 1) * Math.PI * 2 + .12 * Math.exp(-1.8 * q) * Math.sin(6.4 * q) * (p >= 1 ? 1 : 0);
    return { x: x, y: y + (q ? 14 * Math.exp(-7 * q) * Math.sin(22 * q) : 0), r: r };
  }
  function gorra(x, C, t) {
    var q = gorraPos(t); if (!q) return;
    mundo(x, C); x.translate(q.x - 11, q.y - 14); x.rotate(q.r + .30);
    var w = 630, h = w * IMG.gorra.height / IMG.gorra.width;
    x.drawImage(IMG.gorra, -w * .36, -h * .075, w, h);
    if (t < 34.62) return;
    // trabada en la curva: hundimiento de la copa en el apoyo, pliegues que salen de ahí y el gancho entero por delante
    x.save(); mundo(x, C); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round'; x.translate(GORRA_X - 19, 18);
    x.filter = 'blur(' + (4 * C.s) + 'px)';
    [[-95, 75, 12, .6], [-28, 125, 14, .55], [55, 110, 13, .55], [115, 60, 10, .45]].forEach(function (q) {
      [[0, 'rgba(12,6,3,', 1], [-1, 'rgba(255,206,150,', .28]].forEach(function (c) {
        var gr = x.createLinearGradient(0, 0, q[0], q[1]); gr.addColorStop(0, c[1] + (q[3] * c[2]) + ')'); gr.addColorStop(1, c[1] + '0)');
        x.strokeStyle = gr; x.lineWidth = q[2]; x.beginPath(); x.moveTo(c[0] * q[2], 0); x.quadraticCurveTo(q[0] * .3 + c[0] * q[2], q[1] * .6, q[0] + c[0] * q[2], q[1]); x.stroke();
      });
    });
    x.restore();
    ganchoDelante(x, C, 3, t, function (g2) { mundo(g2, C); g2.translate(q.x - 11, q.y - 14); g2.rotate(q.r + .30); g2.drawImage(IMG.gorra, -w * .36, -h * .075, w, h); });
  }

  /* ---------- polvo en el aire: solo se ve dentro del rayo ---------- */
  var NUBES = [[.62, -10, 260, 46, 3], [16.92, 0, 260, 46, 9], [34.62, 900, 40, 12, 5]];
  function nubes(x, C, t) {
    NUBES.forEach(function (n) {
      var q = t - n[0]; if (q < 0 || q > 3.6 || (n[0] < 2.6) !== (t < 2.6)) return;
      var r = azar(n[4]);
      x.save(); mundo(x, C);
      for (var i = 0; i < n[3]; i++) {
        var lado = r() < .5 ? -1 : 1, ox = n[1] + (r() - .5) * 420, oy = n[2] + (r() - .5) * 200;
        var vx = lado * (80 + r() * 420), vy = -170 + r() * 220, fr = (1 - Math.exp(-2.6 * q)) / 2.6, tam = 60 + r() * 190;
        var X = ox + vx * fr, Y = oy + vy * fr + (26 + r() * 50) * q * q * .5 + 20 * q, s = tam * (.35 + 1.1 * (1 - Math.exp(-2 * q)));
        x.globalAlpha = cl(Math.min(1, q * 14) * Math.exp(-q * (.8 + r() * .6)) * (.16 + .2 * r()), 0, 1);
        x.drawImage(IMG.humo, X - s / 2, Y - s / 2, s, s);
      }
      x.restore();
    });
  }
  var MOTAS = (function () { var r = azar(12), a = []; for (var i = 0; i < 420; i++) a.push([r() * 1080, r() * 1920, .5 + Math.pow(r(), 5) * 8, r() * 6.3, 5 + r() * 20, r()]); return a; })();
  function motas(t, k) {
    var d = gk.getImageData(0, 0, 540, 960).data;
    g.save(); g.globalCompositeOperation = 'screen';
    MOTAS.forEach(function (m) {
      var x = (m[0] + Math.sin(t * .4 + m[3]) * 40 + t * 7) % 1080, y = (m[1] + t * m[4]) % 1920;
      var a = d[(((y / 2) | 0) * 540 + ((x / 2) | 0)) * 4 + 3] / 255;
      var al = cl((a - .5) * 2 * k * (.25 + .6 * m[5]) * (.7 + .3 * Math.sin(t * 2 + m[3] * 3)), 0, 1); if (al < .03) return;
      var R = m[2], foco = R > 4;
      g.globalAlpha = al * (foco ? .28 : .8); g.fillStyle = '#d8bc98';
      g.beginPath(); g.ellipse(x, y, R, R * (.45 + .4 * m[5]), m[3], 0, 7);
      if (foco) { g.filter = 'blur(3px)'; g.fill(); g.filter = 'none'; } else g.fill();
    });
    g.restore();
  }

  /* ---------- cuadro completo ---------- */
  function muro(C) {
    var k = Math.pow(C.s / .5, .2), w = 1200 * k, h = w * 1950 / 1125;
    var x = 540 - w / 2 + cl((C.x - 540) * .12, -50, 50), y = 960 - h / 2 + cl((C.y - 900) * .08, -30, 30);
    return { x: x, y: y, w: w, h: h };
  }
  function escena(t, C, L, e) {
    var W = muro(C); e.t = t;
    // 1. objetos (albedo fotográfico)
    go.setTransform(1, 0, 0, 1, 0, 0); go.clearRect(0, 0, 1080, 1920); go.globalAlpha = 1; go.globalCompositeOperation = 'source-over';
    tabla(go, C); for (var i = 0; i < 4; i++) gancho(go, C, i, t);
    campera(go, C, e); presilla(go, C, e); frenteGancho(go, C, e); gorra(go, C, t);
    go.setTransform(1, 0, 0, 1, 0, 0);
    // silueta para sombra proyectada
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, 270, 480);
    sg.filter = 'blur(3px)'; sg.drawImage(objC, 0, 0, 270, 480); sg.filter = 'none';
    sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#000'; sg.fillRect(0, 0, 270, 480); sg.globalCompositeOperation = 'source-over';
    var alt = Math.min(Math.pow(C.s, .5), 1.3), sx = -L.lado * 95 * alt, sy = 70 * alt;
    ventana(L.v);
    // 2. pared suave
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(IMG.pared, W.x, W.y, W.w, W.h);
    g.fillStyle = 'rgba(' + L.sombra + ',.42)'; g.fillRect(0, 0, 1080, 1920);
    g.globalAlpha = .7; g.drawImage(sh4, sx * .45, sy * .45, 1080, 1920); g.globalAlpha = 1;
    gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalCompositeOperation = 'source-over'; gm.clearRect(0, 0, 1080, 1920);
    gm.drawImage(IMG.pared, W.x, W.y, W.w, W.h);
    gm.globalCompositeOperation = 'multiply'; gm.fillStyle = 'rgb(' + L.key + ')'; gm.fillRect(0, 0, 1080, 1920);
    gm.globalCompositeOperation = 'destination-in'; gm.drawImage(maskC, 0, 0, 1080, 1920);
    gm.globalCompositeOperation = 'destination-out'; gm.drawImage(sh4, sx, sy, 1080, 1920); gm.drawImage(sh4, sx, sy, 1080, 1920);
    gm.globalCompositeOperation = 'source-over';
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = L.a * L.muro * 1.5; g.drawImage(murC, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // 3. objetos con sombra propia del lado opuesto a la luz
    gs.setTransform(1, 0, 0, 1, 0, 0); gs.globalCompositeOperation = 'source-over'; gs.clearRect(0, 0, 1080, 1920); gs.drawImage(objC, 0, 0);
    gs.globalCompositeOperation = 'source-atop';
    var gr = gs.createLinearGradient(540 + L.lado * 420, 500, 540 - L.lado * 420, 1500);
    gr.addColorStop(0, 'rgba(' + L.sombra + ',' + (L.relleno * .45) + ')'); gr.addColorStop(1, 'rgba(' + L.sombra + ',' + (L.relleno * 1.7) + ')');
    gs.fillStyle = gr; gs.fillRect(0, 0, 1080, 1920);
    if (L.lavado) { gs.fillStyle = 'rgba(' + L.lavado + ',.08)'; gs.fillRect(0, 0, 1080, 1920); }
    g.drawImage(solC, 0, 0);
    // sol sobre los objetos, recortado por la ventana
    gs.globalCompositeOperation = 'source-over'; gs.clearRect(0, 0, 1080, 1920); gs.drawImage(objC, 0, 0);
    gs.globalCompositeOperation = 'source-atop'; gs.globalAlpha = .9; gs.globalCompositeOperation = 'multiply'; gs.fillStyle = 'rgb(' + L.key + ')'; gs.fillRect(0, 0, 1080, 1920); gs.globalAlpha = 1;
    gs.globalCompositeOperation = 'destination-in'; gs.drawImage(objC, 0, 0); gs.drawImage(maskC, 0, 0, 1080, 1920);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = L.a * .55; g.drawImage(solC, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // 4. luz lateral sobre los pliegues y canto fino solo del lado de la luz (con la trama de la tela)
    var frio = L.lado < 0 && L.key === '150,196,255';
    gs.setTransform(1, 0, 0, 1, 0, 0); gs.globalCompositeOperation = 'source-over'; gs.clearRect(0, 0, 1080, 1920);
    gs.save(); if (L.lado > 0) gs.globalAlpha = .45; pose(gs, C, e); pieza(gs, IMG.campera_luz); gs.restore();
    gs.setTransform(1, 0, 0, 1, 0, 0); gs.globalCompositeOperation = 'source-in'; gs.drawImage(objC, 0, 0);
    gs.globalCompositeOperation = 'multiply'; gs.fillStyle = 'rgb(' + L.key + ')'; gs.fillRect(0, 0, 1080, 1920);
    gs.globalCompositeOperation = 'destination-in'; gs.save(); pose(gs, C, e); pieza(gs, IMG.campera_luz); gs.restore(); gs.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = frio ? .42 : (L.lado < 0 ? .16 : .08); g.drawImage(solC, 0, 0);
    rg.setTransform(1, 0, 0, 1, 0, 0); rg.globalCompositeOperation = 'source-over'; rg.clearRect(0, 0, 1080, 1920); rg.drawImage(objC, 0, 0);
    rg.globalCompositeOperation = 'destination-out'; rg.drawImage(objC, -L.lado * (C.s > 1.2 ? 6 : 4), 2);
    var vg = rg.createLinearGradient(0, 300, 260, 1920);
    [[0, .9], [.17, .35], [.31, 1], [.46, .45], [.6, .95], [.74, .25], [.88, .8], [1, .3]].forEach(function (q) { vg.addColorStop(q[0], 'rgba(' + L.key + ',' + q[1] + ')'); });
    rg.globalCompositeOperation = 'source-atop'; rg.globalAlpha = .62; rg.fillStyle = vg; rg.fillRect(0, 0, 1080, 1920); rg.globalAlpha = 1;
    rg.clearRect(L.lado < 0 ? 0 : 1071, 0, 9, 1920);
    rg.save(); rg.globalCompositeOperation = 'destination-out'; mundo(rg, C); if (!e.roto) rg.rotate(e.th);
    var bg = rg.createLinearGradient(-210, 0, 240, 0); // -210..-85 y 115..240: desvanecido
    [[0, 0], [.09, .16], [.19, .72], [.278, 1], [.722, 1], [.81, .72], [.91, .16], [1, 0]].forEach(function (q) { bg.addColorStop(q[0], 'rgba(0,0,0,' + q[1] + ')'); });
    rg.fillStyle = bg; rg.fillRect(-210, -250, 450, e.roto ? 300 : 372 + e.dy);
    rg.restore();
    g.globalAlpha = L.a * (frio ? (C.s > 1.2 ? .27 : .8) : .55); // macro frío: filo a un tercio y suavizado
    if (frio && C.s > 1.2) { g.filter = 'blur(1.5px)'; g.drawImage(rimC, 0, 0); g.filter = 'none'; } else g.drawImage(rimC, 0, 0);
    g.globalAlpha = 1;
    if (frio) { // destello frío puntual en el bronce
      mundo(g, C);
      [[40, -168, 17], [-44, -52, 13]].forEach(function (b) {
        var rr = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]); rr.addColorStop(0, 'rgba(225,240,255,.95)'); rr.addColorStop(.3, 'rgba(150,196,255,.45)'); rr.addColorStop(1, 'rgba(150,196,255,0)');
        g.fillStyle = rr; g.fillRect(b[0] - b[2], b[1] - b[2], b[2] * 2, b[2] * 2);
      });
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    g.globalCompositeOperation = 'source-over';
    if (frio) canto(C);
    nubes(g, C, t);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    motas(t, L.a);
    // aire oscuro arriba para el título
    var up = g.createLinearGradient(0, 0, 0, 760); up.addColorStop(0, 'rgba(11,7,5,.92)'); up.addColorStop(.62, 'rgba(11,7,5,' + (C.s > 1.2 ? .72 : .45) + ')'); up.addColorStop(1, 'rgba(11,7,5,0)');
    g.fillStyle = up; g.fillRect(0, 0, 1080, 760);
    if (L.fondoBaja) { var fb = g.createLinearGradient(0, 1500, 0, 1920); fb.addColorStop(0, 'rgba(11,7,5,0)'); fb.addColorStop(.45, 'rgba(11,7,5,' + (L.fondoBaja * 1.7) + ')'); fb.addColorStop(1, 'rgba(11,7,5,' + L.fondoBaja + ')'); g.fillStyle = fb; g.fillRect(0, 1500, 1080, 420); }
  }
  var cantoC = lz(1080, 1920), gc = cantoC.getContext('2d');
  function canto(C) {
    gc.setTransform(1, 0, 0, 1, 0, 0); gc.globalCompositeOperation = 'source-over'; gc.clearRect(0, 0, 1080, 1920); mundo(gc, C);
    gc.filter = 'saturate(.55) brightness(.9)'; gc.drawImage(IMG.tabla_larga, 0, 130, 8000, 90, -4800, -123, 9840, 94); gc.filter = 'none';
    gc.globalCompositeOperation = 'destination-in';
    var gr = gc.createLinearGradient(0, -123, 0, -29); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.45, '#000'); gc.fillStyle = gr; gc.fillRect(-4800, -123, 9840, 94);
    gc.globalCompositeOperation = 'source-over'; gc.fillStyle = 'rgba(176,146,112,.28)'; gc.fillRect(-4800, -34, 9840, 2.2);
    gc.globalCompositeOperation = 'destination-out';
    for (var i = 0; i < 4; i++) gc.drawImage(IMG.gancho_hd, GANCHOS[i] - 75, -245, 260, 320);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cantoC, 0, 0);
  }
  function armarBorroso() {
    var t = 19.95; escena(t, camara(t), luz(t), estado(t));
    var x = borroso.getContext('2d'); x.filter = 'blur(10px)'; x.drawImage(cv, -40, -70, 1160, 2062); x.filter = 'none';
    x.fillStyle = 'rgba(11,7,5,.36)'; x.fillRect(0, 0, 1080, 1920);
    var gr = x.createRadialGradient(150, 700, 50, 150, 700, 900); gr.addColorStop(0, 'rgba(222,90,34,.28)'); gr.addColorStop(1, 'rgba(222,90,34,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 1080, 1920);
  }
  function portada() {
    var t = 0, e = estado(t), L = luz(t);
    e.th = 0; e.dy = 0; e.polvo = .6;
    L.a = 1; L.relleno = .46; L.muro = .55; L.v = { cx: 430, cy: 1400, w: 960, h: 1500, sk: .34, piso: .14, barra: 60 };
    var C = cam(.665, 574, 1040); escena(t, C, L, e);
    // realce del bronce: se desvanece a lo largo del brazo y termina antes de la presilla
    si.setTransform(1, 0, 0, 1, 0, 0); si.globalCompositeOperation = 'source-over'; si.clearRect(0, 0, 1080, 1920); gancho(si, C, 2, t);
    var gr = si.createLinearGradient(0, -130, 0, -8); gr.addColorStop(0, '#000'); gr.addColorStop(.5, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    si.globalCompositeOperation = 'destination-in'; si.fillStyle = gr; si.fillRect(-300, -400, 700, 700);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .45; g.drawImage(silC, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  window.lienzoRender = function (t) {
    ultimo = t; if (!listo) return;
    if (t === 'portada') { portada(); return; }
    var a = io(P(t, 19.85, 20.4)) * (1 - io(P(t, 32.95, 33.45)));
    if (a >= 1) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      var k = 1 + .05 * P(t, 20, 33); g.drawImage(borroso, 540 - 540 * k, 960 - 960 * k, 1080 * k, 1920 * k); return;
    }
    escena(t, camara(t), luz(t), estado(t));
    if (a > 0) { g.globalAlpha = a; g.drawImage(borroso, 0, 0); g.globalAlpha = 1; }
  };

  var LISTA = ['campera', 'campera_polvo', 'campera_luz', 'pared', 'gorra', 'tabla_larga', 'gancho_hd', 'trama'];
  function humo() { // bocanada de polvo gris cálido, con grano, sin puntos redondos
    var c = lz(128, 128), x = c.getContext('2d'), r = azar(77);
    for (var i = 0; i < 900; i++) { var a = r() * 6.3, d = Math.pow(r(), .8) * 58; x.fillStyle = 'rgba(176,158,136,' + (.12 + r() * .4) * (1 - d / 64) + ')'; x.fillRect(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * .8, 1 + r() * 3.5, 1 + r() * 2); }
    return c;
  }
  function carga(n) { return new Promise(function (ok, mal) { var i = new Image(); i.onload = function () { IMG[n] = i; ok(); }; i.onerror = mal; i.src = BASE + n + (n === 'campera_luz' || n === 'campera_polvo' ? '.png' : '.webp'); }); }
  window.lienzoListo = Promise.all(LISTA.map(carga)).then(function () {
    IMG.humo = humo(); listo = true; armarBorroso(); window.lienzoRender(ultimo);
  });
})();
