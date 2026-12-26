// «Pedaleaste en tu sala». Un solo timeline pausado; la escena es función pura del tiempo (dibujar(t)).
(function () {
  var DUR = 35, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR, apertura: false });
  var W = 1080, H = 1920, NS = 'http://www.w3.org/2000/svg';
  var IMG = 'compositions/img/';

  function cl(u) { return u < 0 ? 0 : u > 1 ? 1 : u; }
  function sm(a, b, t) { var u = cl((t - a) / (b - a)); return u * u * (3 - 2 * u); }
  function eo(a, b, t) { var u = cl((t - a) / (b - a)); return 1 - Math.pow(1 - u, 3); }
  function mix(a, b, u) { return a + (b - a) * u; }
  function css(e, o) { for (var k in o) e.style[k] = o[k]; }
  function img(padre, src, cls, st) { var e = L.el('img', cls, padre, st || ''); e.src = src; return e; }

  var escena = L.el('div', '', root); escena.id = 'escena';
  function esc(id) { var e = L.el('div', 'esc', escena); e.id = id; return e; }

  // ---------- la línea de la ruta ----------
  function curva(p) {
    var d = 'M' + p[0][0] + ' ' + p[0][1];
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += ' C' + (b[0] + (c[0] - a[0]) / 6) + ' ' + (b[1] + (c[1] - a[1]) / 6) + ' ' + (c[0] - (e[0] - b[0]) / 6) + ' ' + (c[1] - (e[1] - b[1]) / 6) + ' ' + c[0] + ' ' + c[1];
    }
    return d;
  }
  function Ruta(padre, pts, ancho, cls) {
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('class', cls || 'ruta'); s.setAttribute('viewBox', '0 0 1080 1920'); s.setAttribute('width', W); s.setAttribute('height', H); padre.appendChild(s);
    var capas = [[ancho * 5, '#ff3b1f', .14], [ancho * 2.4, '#ff3b1f', .34], [ancho, '#ff3b1f', 1], [ancho * .3, '#ffb19f', .9]].map(function (c) {
      var p = document.createElementNS(NS, 'path'); p.setAttribute('stroke', c[1]); p.setAttribute('stroke-width', c[0]); p.setAttribute('stroke-opacity', c[2]); s.appendChild(p); return p;
    });
    var aro = document.createElementNS(NS, 'circle'), pto = document.createElementNS(NS, 'circle');
    aro.setAttribute('r', ancho * 2.1); aro.setAttribute('fill', 'none'); aro.setAttribute('stroke', '#ff3b1f'); aro.setAttribute('stroke-width', ancho * .35);
    pto.setAttribute('r', ancho * .95); pto.setAttribute('fill', '#f4f4f2'); s.appendChild(aro); s.appendChild(pto);
    var largo = 0;
    function forma(q) { var d = curva(q); capas.forEach(function (p) { p.setAttribute('d', d); }); largo = capas[2].getTotalLength(); }
    forma(pts);
    return {
      svg: s, forma: forma,
      avance: function (u) {
        var n = largo * cl(u);
        capas.forEach(function (p) { p.setAttribute('stroke-dasharray', n + ' ' + (largo + 50)); });
        var q = capas[2].getPointAtLength(n);
        [aro, pto].forEach(function (c) { c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); });
      }
    };
  }

  var R1 = [[-30, 1872], [190, 1800], [420, 1770], [640, 1690], [850, 1655], [800, 1590], [610, 1560], [545, 1500]];
  var RL = [[540, 1960], [430, 1830], [250, 1750], [330, 1660], [600, 1640], [820, 1585], [760, 1500], [560, 1470]];
  var R2 = [[470, 1960], [640, 1700], [330, 1540], [420, 1390], [740, 1300], [680, 1190], [520, 1130], [545, 1060]];
  var R3 = [[-30, 1350], [170, 1310], [380, 1345], [620, 1325], [840, 1285], [760, 1230], [640, 1215], [585, 1172]];

  // ---------- paisajes ----------
  function paisaje(e, n, pts, frente) {
    var cam = L.el('div', 'cam', e);
    var noche = img(cam, IMG + n + '-noche.webp', 'placa'), alba = img(cam, IMG + n + '-alba.webp', 'placa');
    var fr = frente ? img(cam, IMG + n + '-frente.webp', 'placa') : null;
    var ruta = Ruta(cam, pts, 9);
    return { cam: cam, noche: noche, alba: alba, ruta: ruta, frente: fr };
  }

  // 1) gancho + sala
  var sSala = esc('s-sala');
  var P1 = paisaje(sSala, 'p1', R1, true);
  var hueco = L.el('div', '', sSala); hueco.id = 'hueco';
  var barraV = L.el('b', '', hueco, 'left:50%;top:0;width:16px;margin-left:-8px;height:100%');
  var barraH = L.el('b', '', hueco, 'left:0;top:24%;height:14px;width:100%');
  // el agua vive en el vidrio: su lienzo queda detrás de la bici
  var agua = document.createElement('canvas'); agua.id = 'agua'; agua.width = W; agua.height = H; sSala.appendChild(agua);
  var ga = agua.getContext('2d');
  var piso = L.el('div', '', sSala); piso.id = 'piso';
  var derrame = L.el('div', '', sSala); derrame.id = 'derrame';
  var sombraB = L.el('div', '', sSala, 'left:40px;top:1420px;width:1000px;height:260px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,170,130,.26),transparent)');
  var bici = img(sSala, IMG + 'bici-sala.webp', '', 'left:10px;top:640px;width:1060px'); bici.id = 'bici';

  // 2) macro
  var sMacro = esc('s-macro');
  sMacro.appendChild(document.getElementById('lienzo'));

  // 3) app
  var sApp = esc('s-app');
  var appFondo = img(sApp, IMG + 'p3-alba.webp', ''); appFondo.id = 'app-fondo';
  var fono = L.el('div', '', sApp); fono.id = 'fono';
  var clip = L.el('div', '', fono); clip.id = 'marco-clip'; img(clip, 'assets/telefono-grafito.png', '');
  var pan = L.el('div', '', fono); pan.id = 'pantalla'; pan.setAttribute('data-pantalla', 'actividad-torres-del-paine');
  function T(css_, html, cls, padre) { return L.el('div', cls || '', padre || pan, css_, html); }
  var cab = [T('left:38px;top:30px;font-size:24px;font-weight:500', '21:14'),
    T('left:36px;top:92px;font-size:34px;letter-spacing:.22em', 'TAIVAL<span style="color:#ff3b1f">●</span>'),
    T('right:34px;top:92px;font-size:22px;padding:6px 18px;border-radius:30px;border:1px solid #ff3b1f;color:#f4f4f2', 'Sincronizado ✓')];
  var fecha = T('left:36px;top:164px', 'Miércoles 9 de diciembre', 'k');
  T('left:36px;top:198px;font-size:44px;font-weight:500', 'Rodillo en casa');
  var kmEl = T('left:32px;top:256px;font-size:128px;font-weight:500;letter-spacing:-.04em', '0,0');
  T('left:322px;top:336px;font-size:40px', 'km hoy');
  [['Tiempo', '42:10', 36], ['Velocidad', '26,2 km/h', 214], ['Energía', '412 kcal', 462]].forEach(function (s) { T('left:' + s[2] + 'px;top:420px', s[0], 'k'); T('left:' + s[2] + 'px;top:452px;font-size:40px', s[1], 'v'); });
  var mapa = T('left:24px;top:530px;width:612px;height:520px;border-radius:30px;background:#17181a;overflow:hidden', '');
  // mapa del recorrido: relieve, lago y paradas
  (function () {
    var r = L.azar(12), h = '<svg width="612" height="520" viewBox="0 0 612 520">';
    [[470, 110], [150, 150], [330, 60]].forEach(function (c) {
      for (var k = 1; k < 9; k++) {
        var d = '';
        for (var a = 0; a <= 36; a++) { var an = a / 36 * Math.PI * 2, q = k * 17 * (1 + .18 * Math.sin(an * 3 + c[0]) + .09 * Math.sin(an * 7 + k * .6)); d += (a ? ' L' : 'M') + (c[0] + Math.cos(an) * q * 1.2).toFixed(1) + ' ' + (c[1] + Math.sin(an) * q * .8).toFixed(1); }
        h += '<path d="' + d + 'Z" fill="none" stroke="#ecece8" stroke-opacity="' + (.2 - k * .018) + '" stroke-width="1.6"/>';
      }
    });
    h += '<path d="M-10 420 C90 350 170 380 230 420 S400 470 440 530 L-10 530Z" fill="#2d2e32"/>';
    h += '<path d="M330 530 C390 420 520 440 620 360 L620 530Z" fill="#26272a"/>';
    h += '<path d="M430 92l18-34 18 34zM462 96l20-44 20 44zM498 92l16-30 16 30z" fill="#ecece8"/></svg>';
    mapa.innerHTML = h;
  })();
  var AP = [[70, 480], [180, 424], [284, 396], [240, 318], [146, 280], [250, 220], [372, 196], [484, 112]];
  var apx = AP.map(function (p) { return [24 + p[0], 530 + p[1]]; });
  var svgApp = Ruta(mapa, AP, 7, 'ruta-app'); svgApp.svg.setAttribute('viewBox', '0 0 612 520'); svgApp.svg.setAttribute('width', 612); svgApp.svg.setAttribute('height', 520); css(svgApp.svg, { position: 'absolute', left: 0, top: 0 });
  [['Lago Pehoé', 204, 450], ['Los Cuernos', 30, 196], ['Base de las Torres', 362, 150]].forEach(function (p) { T('left:' + p[1] + 'px;top:' + p[2] + 'px;font-size:25px;font-weight:500;text-shadow:0 2px 8px #000', p[0], '', mapa); });
  T('left:24px;top:22px;font-size:23px;color:#a9a7a4', 'Ruta activa', '', mapa); T('left:24px;top:52px;font-size:32px;font-weight:500', 'Torres del Paine', '', mapa);
  T('left:36px;top:1066px', 'Tus últimas salidas', 'k');
  [['Rodillo en casa', 'Lunes 7 de diciembre · 34 min', '15,2 km'], ['Vuelta por la costa', 'Sábado 5 de diciembre · 1 h 18 min', '32,8 km'], ['Rodillo en casa', 'Jueves 3 de diciembre · 29 min', '12,6 km']].forEach(function (f, i) {
    var d = T('top:' + (1106 + i * 86) + 'px', '<div>' + f[0] + '</div><div>' + f[1] + '</div><div>' + f[2] + '</div>', 'fila');
  });

  // 4) viaje
  var sLago = esc('s-lago'), PL = paisaje(sLago, 'p1', RL, true);
  var sCu = esc('s-cuernos'), P2 = paisaje(sCu, 'p2', R2);
  var sTo = esc('s-torres'), P3 = paisaje(sTo, 'p3', R3);

  // pase sin corte: la línea de la pantalla se vuelve la del paisaje
  var sPuente = esc('s-puente'); sPuente.style.background = 'none';
  var enPantalla = apx.map(function (p) { return [144 + p[0] * 1.2, 170 + p[1] * 1.2]; });
  var puente = Ruta(sPuente, enPantalla, 9);

  // 5) medalla
  var sMed = esc('s-medalla');
  var halo = L.el('div', '', sMed); halo.id = 'halo';
  var haz = L.el('div', '', sMed); haz.id = 'haz';
  var med = img(sMed, 'compositions/img/paine.webp', 'medalla');
  var brillo = L.el('div', '', sMed); brillo.id = 'brillo';
  css(brillo, { webkitMaskImage: 'url(compositions/img/paine.webp)', webkitMaskSize: '752px auto', webkitMaskRepeat: 'no-repeat' });
  var rMed = Ruta(sMed, [[80, 1750], [230, 1700], [360, 1760], [520, 1720], [640, 1660], [770, 1730], [890, 1690], [1000, 1640]], 8);

  // 6) cierre
  var sFin = esc('s-cierre');
  var finFondo = img(sFin, IMG + 'p1-alba.webp', 'placa', 'filter:blur(18px) brightness(.52)');
  var punto = L.el('div', '', sFin, 'left:500px;top:700px;width:80px;height:80px;border-radius:50%;background:#ff3b1f;box-shadow:0 0 0 22px rgba(10,10,11,.9),0 0 0 32px #ff3b1f,0 0 120px 46px rgba(255,59,31,.45)');
  var rFin = Ruta(sFin, [[80, 960], [230, 880], [350, 930], [470, 850], [540, 740], [610, 800], [590, 740], [540, 740]], 9);
  var marca = L.el('div', '', sFin, '', 'TAIV<span>A<i></i></span>L'); marca.id = 'marca-final';

  // ---------- partículas y agua sobre el vidrio ----------
  var fx = document.createElement('canvas'); fx.id = 'fx'; fx.width = W; fx.height = H; escena.appendChild(fx);
  var gFx = fx.getContext('2d'), g = gFx;
  // la firma (logo y punto) va por encima del lienzo de lluvia
  var sFirma = esc('s-firma'); sFirma.style.background = 'none'; sFirma.style.zIndex = 6; sFirma.appendChild(punto); sFirma.appendChild(marca);
  // zona de la firma sin gotas ni hilos desde 34,0 s: lo que la toque se desvanece entero
  var limpio = 0;
  function libre(x0, y0, x1, y1) { return (x1 > 170 && x0 < 890 && y1 > 760 && y0 < 1040) ? 1 - limpio : 1; }
  var ra = L.azar(41);
  var nieve = []; for (var i = 0; i < 240; i++) nieve.push([ra() * 1200, ra() * 2000, .8 + Math.pow(ra(), 4) * 7, 30 + ra() * 90, ra() * 6.3]);
  var gotas = []; for (var j = 0; j < 620; j++) gotas.push([ra(), ra(), 2 + Math.pow(ra(), 6) * 17, ra()]);
  var lagrimas = []; for (var k = 0; k < 14; k++) lagrimas.push([ra(), ra() * 6, 80 + ra() * 190, 6 + ra() * 8]);

  function copos(t, a) {
    g.fillStyle = '#f4f4f2';
    nieve.forEach(function (n) {
      var x = ((n[0] + t * n[3] * 1.4 + Math.sin(t * 1.3 + n[4]) * 24) % 1200) - 60, y = ((n[1] + t * n[3]) % 2000) - 40;
      g.globalAlpha = a * (n[2] > 4 ? .22 : .6); g.beginPath(); g.arc(x, y, n[2], 0, 6.3); g.fill();
    });
    g.globalAlpha = 1;
  }
  // contorno irregular y alargado: más angosto arriba, pesado abajo
  function contorno(x, y, r, s) {
    var n = 12, p = [], el = 1.12 + (s * 7.31 % 1) * .75, inc = ((s * 3.77 % 1) - .5) * .35;
    for (var i = 0; i < n; i++) {
      var an = i / n * Math.PI * 2, c = Math.cos(an), q = Math.sin(an), k = 1 + .15 * Math.sin(2 * an + s * 40) + .10 * Math.sin(3 * an + s * 91) + .06 * Math.sin(5 * an + s * 17);
      var dy = q * r * el * k;
      p.push([x + c * r * k * (q < 0 ? 1 + .32 * q : 1) + dy * inc, y + dy]);
    }
    g.beginPath(); g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (var j = 0; j < n; j++) { var u = p[j], v = p[(j + 1) % n]; g.quadraticCurveTo(u[0], u[1], (u[0] + v[0]) / 2, (u[1] + v[1]) / 2); }
    g.closePath();
    return el;
  }
  function gota(x, y, r, a, s) {
    if (s === undefined) s = Math.abs(Math.sin(x * 12.9898 + r * 78.233)) % 1;
    g.save(); g.globalAlpha = a;
    var el = contorno(x, y, r, s), h = r * el;
    if (r < 4.2) {   // rocío: solo refracción y sombra
      g.fillStyle = 'rgba(16,10,10,.55)'; g.fill();
      g.beginPath(); g.ellipse(x, y + h * .35, r * .62, h * .38, 0, 0, 6.3); g.fillStyle = 'rgba(255,196,165,' + (.35 + s * .4) + ')'; g.fill();
      g.restore(); return;
    }
    g.clip();
    // el paisaje de afuera, invertido dentro de la gota
    if (P1.alba.complete && P1.alba.naturalWidth) {
      g.translate(x, y); g.scale(-1, -1);
      g.drawImage(P1.alba, 150 + (s * 997 % 1) * 260, 640 + (s * 613 % 1) * 200, 760, 900, -r * 1.35, -h * 1.15, r * 2.7, h * 2.3);
      g.scale(-1, -1); g.translate(-x, -y);
    }
    var sombraG = g.createLinearGradient(0, y - h, 0, y + h);
    sombraG.addColorStop(0, 'rgba(8,5,6,.82)'); sombraG.addColorStop(.42, 'rgba(8,5,6,.12)'); sombraG.addColorStop(.78, 'rgba(255,200,170,.16)'); sombraG.addColorStop(1, 'rgba(255,224,204,.62)');
    g.fillStyle = sombraG; g.fillRect(x - r * 2, y - h * 1.4, r * 4, h * 2.8);
    contorno(x, y, r, s); g.strokeStyle = 'rgba(12,7,8,.6)'; g.lineWidth = Math.max(1, r * .2); g.stroke();
    if (s > .45) {   // brillo corto y torcido, distinto en cada gota
      g.strokeStyle = 'rgba(255,240,230,' + (.25 + (s - .45)) + ')'; g.lineWidth = Math.max(1, r * (.08 + .1 * (s * 5 % 1))); g.lineCap = 'round';
      var ini = 3.5 + (s * 11 % 1) * .7; g.beginPath(); g.ellipse(x, y, r * .55, h * .6, 0, ini, ini + .35 + (s * 29 % 1) * .7); g.stroke();
    }
    g.restore();
  }
  function vidrio(t, x0, y0, w, h, a) {
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    gotas.forEach(function (d, i) { var nace = i < 90 ? 1.7 + d[3] * .4 : 1.9 + d[3] * 3.2; var x = x0 + d[0] * w, y = y0 + d[1] * h, r = d[2], k = libre(x - r * 1.8, y - r * 2.4, x + r * 1.8, y + r * 2.4); if (t > nace && k > 0) gota(x, y, r, a * k, d[3]); });
    lagrimas.forEach(function (l, i) {
      var u = (t + l[1]) % 4.2, y = y0 - 60 + u * u * l[2] * .7 + u * 40, x = x0 + l[0] * w + Math.sin(y * .025 + l[1]) * 7;
      var k0 = libre(x0 + l[0] * w - 40, y - 225, x0 + l[0] * w + 40, y + 45); if (k0 <= 0) return;
      g.globalAlpha = k0;
      var gr = g.createLinearGradient(0, y - 220, 0, y); gr.addColorStop(0, 'rgba(255,225,210,0)'); gr.addColorStop(1, 'rgba(255,225,210,' + .32 * a + ')');
      g.strokeStyle = gr; g.lineWidth = l[3] * .5; g.beginPath(); g.moveTo(x, y - 220);
      for (var k = 1; k <= 11; k++) { var yy = y - 220 + k * 20; g.lineTo(x0 + l[0] * w + Math.sin(yy * .025 + l[1]) * 7, yy); }
      g.stroke(); g.globalAlpha = 1; gota(x, y, l[3] * 1.15, a * k0, (i * .137 + .5) % 1);
    });
    g.restore();
  }
  // la gota que golpea el vidrio (1,6 s): lente de agua calculada píxel a píxel.
  // Sin trazos: el borde sale de la propia luz (oscuro arriba, claro abajo) y adentro va el paisaje entero invertido.
  var fuente = null, lienzoG = document.createElement('canvas'), gg = lienzoG.getContext('2d');
  function paisajeFuente() {
    if (!fuente && P1.alba.complete && P1.alba.naturalWidth) {
      var c = document.createElement('canvas'); c.width = 432; c.height = 768;
      var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(P1.alba, 0, 0, 432, 768);
      // el cielo se funde: sus vetas de nube dibujarían un arco en el borde de abajo
      x.save(); x.beginPath(); x.rect(0, 0, 432, 262); x.clip(); x.filter = 'blur(16px)'; x.drawImage(c, 0, 0); x.restore();
      fuente = x.getImageData(0, 0, 432, 768).data;
    }
    return fuente;
  }
  function suave(a, b, v) { var u = cl((v - a) / (b - a)); return u * u * (3 - 2 * u); }
  // campo(x, y, out) deja en out: nx, ny (posición dentro del agua) y rho (1 = borde)
  function lente(campo, x0, y0, w, h, escalaPx, alfa) {
    var src = paisajeFuente(); if (!src || alfa <= 0) return;
    x0 = Math.floor(x0); y0 = Math.floor(y0); w = Math.ceil(w); h = Math.ceil(h);
    lienzoG.width = w; lienzoG.height = h;
    var im = gg.createImageData(w, h), d = im.data, q = [0, 0, 0], sq = [0, 0, 0], som = Math.min(22, escalaPx * .2);
    var det = .16 + .84 * cl((escalaPx - 14) / 56);   // las gotitas no resuelven el paisaje: solo luz
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
      var k = (j * w + i) * 4;
      campo(x0 + i, y0 + j, q);
      var nx = q[0], ny = q[1], rho = q[2], cub = cl((1 - rho) * escalaPx / 3.4 + .3);
      // sombra blanda sobre el vidrio y luz concentrada debajo
      campo(x0 + i - som * .45, y0 + j - som, sq);
      var sa = .5 * (1 - suave(.72, 1.32, sq[2])), luz = Math.exp(-((rho - 1.1) * (rho - 1.1)) / .022) * suave(.35, 1.1, ny) * .24;
      var R = 14, G = 7, B = 7, A = sa;
      if (luz > .01) { var at = luz + sa * (1 - luz); R = (255 * luz + R * sa * (1 - luz)) / at; G = (196 * luz + G * sa * (1 - luz)) / at; B = (160 * luz + B * sa * (1 - luz)) / at; A = at; }
      if (cub > 0) {
        var rr = Math.min(rho, 1), def = .74 + .62 * rr * rr * rr * rr;   // más deformación hacia el borde
        var u = 216 - nx * def * 190 * det, v = 366 - ny * def * 212 * det;            // invertido: cielo abajo, torres cabeza abajo
        u = u < 0 ? -u : u > 430 ? 860 - u : u; v = v < 0 ? -v : v > 766 ? 1532 - v : v;
        var iu = u | 0, iv = v | 0, fu = u - iu, fv = v - iv, p = (iv * 432 + iu) * 4, c = [0, 0, 0];
        for (var m = 0; m < 3; m++) c[m] = (src[p + m] * (1 - fu) + src[p + 4 + m] * fu) * (1 - fv) + (src[p + 1728 + m] * (1 - fu) + src[p + 1732 + m] * fu) * fv;
        var borde = suave(.52, 1.0, rr), arriba = suave(-.75, .55, -ny), abajo = suave(-.05, .9, ny);
        var mult = 1.46 * (1 - borde * (.1 + .46 * arriba) * (1 - .55 * abajo)) * (1 - .1 * suave(.1, 1, -ny));
        var claro = suave(.1, 1.05, rr) * suave(0, 1.1, ny) * .46 + abajo * .05;   // degradado ancho, sin línea
        var ex = (nx + .34) / .13, ey = (ny + .56) / .085, esp = Math.exp(-(ex * ex + ey * ey)) * .95;
        var ex2 = (nx + .12) / .05, ey2 = (ny + .66) / .035; esp += Math.exp(-(ex2 * ex2 + ey2 * ey2)) * .55;
        var luzc = [255, 214, 184], col = [0, 0, 0];
        for (var n = 0; n < 3; n++) { var z = c[n] * mult; z += (luzc[n] - z) * claro; z += (255 - z) * Math.min(1, esp); col[n] = z > 255 ? 255 : z; }
        var aa = cub + A * (1 - cub);
        R = (col[0] * cub + R * A * (1 - cub)) / aa; G = (col[1] * cub + G * A * (1 - cub)) / aa; B = (col[2] * cub + B * A * (1 - cub)) / aa; A = aa;
      }
      d[k] = R; d[k + 1] = G; d[k + 2] = B; d[k + 3] = A * 255;
    }
    gg.putImageData(im, 0, 0);
    g.save(); g.globalAlpha = alfa; g.drawImage(lienzoG, x0, y0); g.restore();
  }
  // una gota suelta: centro, radios, giro, peso abajo (pera), irregularidad y corona
  function cuerpo(cx, cy, rx, ry, giro, pera, fase, corona, alfa) {
    var N = 256, tabla = [], liso = [], max = 0;
    for (var i = 0; i <= N; i++) {
      var an = i / N * Math.PI * 2;
      var k = 1 + .075 * Math.sin(2 * an + fase) + .055 * Math.sin(3 * an + fase * 2.3) + .032 * Math.sin(5 * an + fase * 3.1) + .018 * Math.sin(9 * an + fase * 1.7);
      var dedo = 0;
      if (corona > 0) [[.2, 1, .15], [1.05, .55, .11], [1.8, .8, .13], [2.75, .6, .17], [3.5, .95, .12], [4.2, .5, .1], [4.95, .85, .15], [5.65, .65, .11]].forEach(function (f) {
        var da = Math.atan2(Math.sin(an - f[0]), Math.cos(an - f[0])) / f[2]; dedo += f[1] * Math.exp(-da * da);
      });
      tabla.push(k + corona * dedo); liso.push(k); if (k + corona * dedo > max) max = k + corona * dedo;
    }
    var co = Math.cos(giro), se = Math.sin(giro);
    function campo(x, y, o) {
      var dx = x - cx, dy = y - cy, a = (dx * co + dy * se) / rx, b = (dy * co - dx * se) / ry;
      a /= 1 + pera * (b < -1 ? -1 : b > 1 ? 1 : b);
      var an = Math.atan2(b, a); if (an < 0) an += Math.PI * 2;
      var f = an / (Math.PI * 2) * N, i0 = f | 0, i1 = Math.min(N, i0 + 1), R = mix(tabla[i0], tabla[i1], f - i0), L0 = mix(liso[i0], liso[i1], f - i0);
      o[0] = a / L0; o[1] = b / L0; o[2] = Math.sqrt(a * a + b * b) / R;
    }
    var ext = Math.max(rx, ry) * max * (1 + Math.abs(pera)) + 30;
    var ex = giro ? ext : rx * max * (1 + Math.abs(pera)) + 30, ey = giro ? ext : ry * max + 34;
    lente(campo, cx - ex, cy - ey, ex * 2, ey * 2, Math.min(rx, ry), alfa);
  }
  // el hilo que deja al escurrir
  function hilo(x, y0, y1, ancho, alfa) {
    if (y1 - y0 < 8) return;
    function eje(y) { return x + 6 * Math.sin(y * .024) + 1.5 * Math.sin(y * .05 + 2); }
    function campo(px, py, o) {
      var w = ancho * (.74 + .24 * Math.sin(py * .038 + 1)) * (.35 + .65 * cl((py - y0) / (y1 - y0))) * suave(y0 - 2, y0 + 30, py) * (1 - suave(y1 - 4, y1 + 2, py));
      var a = w > .4 ? (px - eje(py)) / w : 9; o[0] = a * .55; o[1] = .12; o[2] = Math.abs(a);   // película fina: lisa, casi transparente
    }
    lente(campo, x - ancho - 26, y0 - 4, ancho * 2 + 52, y1 - y0 + 10, ancho * .8, alfa);
  }
  function golpeGota(t) {
    if (t < 1.6 || t > 3.4) return;
    var u = t - 1.6, a = 1 - sm(2.55, 3.4, t), x = 700, y0 = 820;
    var cae = Math.pow(Math.max(0, u - .18), 1.55), y = y0 + cae * 330, est = suave(.2, 1.0, u);
    var golpe = 1 - eo(0, .34, u);                       // aplastada en el impacto, después cuelga
    var rx = mix(108, 78, est) * (1 + .22 * golpe) * (.45 + .55 * eo(0, .07, u));
    var ry = mix(116, 180, est) * (1 - .14 * golpe) * (.45 + .55 * eo(0, .07, u));
    hilo(x, y0 - 105, y - ry * .7, mix(14, 23, est), .95 * a * suave(.22, .5, u));
    [[-42, 9], [8, 6], [118, 12], [205, 7]].forEach(function (b, i) {   // cuentas que quedan en el hilo
      var by = y0 + b[0]; if (by < y - ry - 14) cuerpo(x + 6 * Math.sin(by * .024) + 1.5 * Math.sin(by * .05 + 2), by, b[1], b[1] * 1.3, 0, .12, i * 2.1, 0, a * suave(.3, .55, u));
    });
    // salpicadura: gotitas de distinto tamaño que vuelan y quedan pegadas
    var vuelo = eo(0, .2, u), estela = 1 - eo(.03, .28, u);
    for (var i = 0; i < 22; i++) {
      var r1 = (Math.sin(i * 91.7 + 3) * 43758.5) % 1, r2 = (Math.sin(i * 17.3 + 8) * 24634.6) % 1; r1 = Math.abs(r1); r2 = Math.abs(r2);
      var an = i / 22 * Math.PI * 2 + r1 * .5, dist = 94 + vuelo * (38 + r2 * 112), r = 4 + Math.pow(r1, 2.2) * 17;
      cuerpo(x + Math.cos(an) * dist, y0 + Math.sin(an) * dist * 1.05, r * (1 + 1.9 * estela), r * (1 - .25 * estela), an, 0, i * 1.9, 0, a * suave(0, .04, u) * (1 - .35 * suave(.5, 1, u)));
    }
    cuerpo(x, y, rx, ry, 0, .19 * est, 1.4, .56 * Math.exp(-u * 6), a);
  }

  // ---------- dibujo por tiempo ----------
  var ESC = [[sSala, 0, 8.9], [sMacro, 8.9, 11.35], [sApp, 11.35, 15.9], [sLago, 15.45, 20.2], [sCu, 20.2, 23.2], [sTo, 23.2, 25.6], [sPuente, 15.15, 16.15], [sMed, 25.6, 30.1], [sFin, 30.1, 36], [sFirma, 30.1, 36]];
  function camara(P, s, x, y, ox, oy) { P.cam.style.transformOrigin = ox + 'px ' + oy + 'px'; P.cam.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; }

  function dibujar(t) {
    ESC.forEach(function (e) { e[0].style.visibility = (t >= e[1] && t < e[2]) ? 'visible' : 'hidden'; });
    g = gFx; g.clearRect(0, 0, W, H); ga.clearRect(0, 0, W, H);

    if (t < 8.9) {
      var atras = sm(2.0, 3.9, t), push = sm(4.6, 8.9, t);
      var s = mix(mix(1.02, 1.07, t / 2), .8, atras);
      var tx = mix(540 * (1 - s), 108, atras), ty = mix(1100 * (1 - s), -10, atras);
      P1.cam.style.transformOrigin = '0 0'; P1.cam.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
      P1.alba.style.opacity = .4 + .6 * sm(0, 1.7, t);
      P1.frente.style.opacity = sm(.1, 1.7, t) * (1 - atras);
      P1.frente.style.transform = 'translateY(' + (atras * 260) + 'px)';
      P1.ruta.avance(.2 + .075 * t);
      var hx = mix(-80, 100, atras), hy = mix(-90, 230, atras), hw = mix(1240, 880, atras), hh = mix(2100, 1190, atras);
      css(hueco, { left: hx + 'px', top: hy + 'px', width: hw + 'px', height: hh + 'px', position: 'absolute', opacity: t < 1.98 ? 0 : 1 });
      var op = sm(2.5, 3.7, t);
      piso.style.opacity = op; derrame.style.opacity = op; sombraB.style.opacity = op;
      bici.style.opacity = sm(2.75, 3.05, t);
      bici.style.transform = 'translateY(' + mix(150, 0, eo(2.7, 4.4, t)) + 'px) scale(' + mix(1, 1.05, push) + ')';
      var z = mix(1, 1.09, push); sSala.style.transformOrigin = '540px 1100px'; sSala.style.transform = 'scale(' + z + ')';
      if (t < 2) copos(t, .8);
      g = ga;   // gotas detrás de la bici
      if (t > 1.9) vidrio(t, hx + 20, hy + 20, hw - 40, hh - 40, sm(1.9, 2.6, t));
      golpeGota(t);
      g = gFx;
    }
    if (t >= 8.8 && t < 11.4 && window.lienzoRender) window.lienzoRender(t);
    if (t >= 11.3 && t < 15.95) {
      var en = eo(11.35, 12.7, t), sal = sm(15.15, 15.6, t);
      fono.style.transform = 'perspective(2400px) translateY(' + mix(240, 0, en) + 'px) rotateY(' + mix(-24, 0, sm(11.35, 14.6, t)) + 'deg) rotateX(' + mix(10, 0, en) + 'deg) scale(' + (mix(.9, 1, en) + sal * .5) + ')';
      fono.style.opacity = 1 - sal; sApp.style.opacity = 1 - sm(15.3, 15.65, t);
      appFondo.style.transform = 'scale(' + mix(1.12, 1, sm(11.35, 15.9, t)) + ')';
      // la cabecera se va antes de que el zoom de salida la empuje a la franja superior
      var oc = 1 - sm(15.0, 15.2, t), of = 1 - sm(15.2, 15.3, t);
      cab.forEach(function (e) { e.style.opacity = oc; e.style.visibility = oc > 0 ? '' : 'hidden'; });
      fecha.style.opacity = of; fecha.style.visibility = of > 0 ? '' : 'hidden';
      var sum = sm(11.7, 14.0, t);
      kmEl.textContent = (18.4 * sum).toFixed(1).replace('.', ',');
      svgApp.avance(.3 + .7 * sm(11.9, 15.0, t));
      sApp.style.zIndex = 2;
    }
    if (t >= 15.1 && t < 16.2) {
      var u = sm(15.3, 16.0, t);
      puente.forma(enPantalla.map(function (p, i) { return [mix(p[0], RL[i][0], u), mix(p[1], RL[i][1], u)]; }));
      puente.avance(mix(1, .3, u));
      puente.svg.style.opacity = sm(15.15, 15.35, t) * (1 - sm(15.95, 16.15, t));
      sPuente.style.zIndex = 3;
    }
    if (t >= 15.45 && t < 20.2) {
      var a = sm(15.45, 20.2, t);
      camara(PL, mix(1.2, 1.04, a), mix(90, -50, a), 0, 540, 1300);
      PL.alba.style.opacity = 1; PL.ruta.svg.style.opacity = sm(15.9, 16.05, t); PL.ruta.avance(.3 + .68 * cl((t - 15.9) / 4.3));
      PL.frente.style.transform = 'translateX(' + mix(-40, 60, a) + 'px)';
      copos(t, .7);
    }
    if (t >= 20.2 && t < 23.2) {
      var b = (t - 20.2) / 3;
      camara(P2, mix(1.12, 1.24, b), mix(50, -40, b), mix(110, 70, b), 540, 960);
      P2.alba.style.opacity = 1; P2.ruta.avance(.12 + .84 * b);
      copos(t, .8);
    }
    if (t >= 23.2 && t < 25.6) {
      var c = cl((t - 23.2) / 2.3);
      camara(P3, mix(1.0, 1.035, sm(23.2, 25.6, t)), 0, 190, 540, 200);
      P3.alba.style.opacity = sm(23.3, 25.0, t); P3.ruta.avance(.08 + .92 * Math.pow(c, 1.5));
      copos(t, 1);
    }
    if (t >= 25.6 && t < 30.1) {
      var m = t - 25.6, giro = Math.sin(m * .9 - 1.1) * 24, sc = mix(.82, 1, eo(25.6, 27.2, t)) + m * .008;
      var tr = 'perspective(2200px) rotateY(' + giro + 'deg) scale(' + sc + ')';
      med.style.transform = tr; brillo.style.transform = tr;
      var bx = -40 + ((m * 52) % 190);
      brillo.style.background = 'linear-gradient(112deg, transparent ' + (bx - 16) + '%, rgba(255,238,214,.55) ' + bx + '%, transparent ' + (bx + 16) + '%)';
      haz.style.transform = 'rotate(' + (m * 2.2 - 5) + 'deg)';
      halo.style.opacity = sm(25.6, 26.6, t);
      rMed.avance(sm(25.8, 28.8, t));
      copos(t * .25, .45);
    }
    if (t >= 30.1) {
      var f = sm(30.1, 31.1, t);
      rFin.forma([[80, 960], [230, 880], [350, 930], [470, 850], [540, 740], [610, 800], [590, 740], [540, 740]].map(function (p) { return [mix(p[0], 540, f), mix(p[1], 740, f)]; }));
      rFin.avance(1); rFin.svg.style.opacity = 1 - sm(30.9, 31.1, t);
      var pl = sm(30.8, 31.3, t), ida = sm(33.8, 34.25, t);
      punto.style.opacity = pl * (1 - ida); punto.style.transform = 'scale(' + (mix(.3, 1, eo(30.8, 31.6, t)) + Math.sin(t * 3.2) * .04) + ')';
      finFondo.style.transform = 'scale(' + mix(1.02, 1.12, (t - 30) / 5) + ')';
      marca.style.opacity = sm(34.0, 34.4, t); marca.style.transform = 'scale(' + mix(.94, 1, eo(34.0, 35, t)) + ')';
      limpio = sm(33.7, 34.0, t);
      vidrio(t, 0, 0, W, H, .5);
      limpio = 0;
    }
  }
  window.dibujar = dibujar;
  var reloj = { _t: 0 };
  Object.defineProperty(reloj, 'p', { get: function () { return this._t; }, set: function (v) { this._t = v; dibujar(v); } });
  tl.fromTo(reloj, { p: 0 }, { p: DUR, duration: DUR, ease: 'none', immediateRender: true }, 0);
  if (P1.alba.decode) P1.alba.decode().then(function () { dibujar(reloj._t); }, function () {});

  // ---------- rótulos, títulos y luz ----------
  L.micros([['PATAGONIA', 'TORRES DEL PAINE', .15, 2.0], ['TU SALA', 'DICIEMBRE', 3.4, 8.9], ['RODILLO', 'EN CASA', 9.0, 11.35], ['RUTA', 'TORRES DEL PAINE', 16.0, 25.6]]);
  function centrar(e) { css(e, { left: '0', width: '1080px', textAlign: 'center' }); }
  function velo(y, a, b) { var v = L.el('div', 'sombra-texto', root, 'top:' + (y - 310) + 'px'); tl.to(v, { opacity: 1, duration: .4 }, a); tl.to(v, { opacity: 0, duration: .25 }, b - .25); }
  function titulo(px, lineas, a, b, y, modo) {
    var e = L.titulos([[px, lineas, a, b, y]])[0];
    if (modo === 'c') centrar(e);
    if (modo === 'd') css(e, { left: 'auto', right: '66px', textAlign: 'right' });
    velo(y + px * lineas.length / 2, a, b);
    return e;
  }
  titulo(114, ['Amanecer en las', '<em>Torres del Paine.</em>'], .25, 2.25, 300);
  titulo(156, ['Afuera', '<em>llueve.</em>'], 7.35, 8.9, 1530, 'c');
  titulo(150, ['Cada vuelta', '<em>cuenta.</em>'], 9.15, 11.3, 1420, 'c');
  titulo(128, ['Lago', '<em>Pehoé</em>'], 16.2, 19.4, 300);
  titulo(128, ['Los', '<em>Cuernos</em>'], 20.5, 22.9, 290, 'd');
  titulo(112, ['Base de', '<em>las Torres</em>'], 23.8, 25.55, 1620, 'c');
  titulo(108, ['Medalla', '<em>Torres del Paine.</em>'], 26.3, 30.05, 1360, 'c');
  titulo(112, ['Pedaleaste', '<em>en tu sala.</em>'], 30.35, 32.4, 1060, 'c');
  titulo(112, ['Llegaste a la', '<em class="acento">Patagonia.</em>'], 32.5, 34.0, 1060, 'c');

  L.destello(820, 1.6, .7); L.paso(2.0, .25);
  L.fuga(8.9); L.destello(960, 8.9);
  L.destello(700, 10.15, .7); L.paso(10.15, .3);
  L.fuga(11.35); L.destello(980, 11.35, .8);
  L.destello(1600, 15.45, .9, true); L.paso(15.6, .3);
  L.fuga(20.2); L.destello(900, 20.2);
  L.fuga(23.2); L.destello(1350, 23.2, 1, true); L.golpe('#escena', 23.2, 10);
  L.estallido(585, 1362, 25.0, 44, 7);
  L.fuga(25.6); L.destello(810, 25.6); L.golpe('#escena', 25.62, 6);
  L.destello(740, 30.1, .8, true); L.destello(740, 31.0, .9, true); L.paso(34.0, .25);
  dibujar(0);
})();
