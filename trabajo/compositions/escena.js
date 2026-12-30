// Escena 3D: mostrador de madera, hoja que se escribe, se arruga, se pliega y vuela. Todo determinista en función de t.
(function () {
  var W = 6, H = 9.8, TW = 1000, TH = 1630, K = 1.75;
  var D2R = Math.PI / 180;
  function azar(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function suave(a, b, t) { var x = lim((t - a) / (b - a)); return x * x * (3 - 2 * x); }
  function mez(a, b, k) { return a + (b - a) * k; }
  function lienzo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ───── escritura a lápiz: glifos propios, trazo que avanza ───── */
  var G = {
    '0': [.68, [1, .33,0, .08,.22, .05,.65, .22,.98, .45,.98, .62,.7, .62,.28, .46,.02, .28,.02]],
    '1': [.5, [0, .08,.22, .34,0, .33,1]],
    '2': [.7, [1, .06,.25, .22,.02, .46,0, .6,.17, .55,.4, .06,.99], [0, .06,.99, .64,.97]],
    '3': [.68, [1, .08,.1, .4,0, .6,.18, .46,.43, .24,.49, .52,.53, .62,.76, .42,.99, .05,.91]],
    '4': [.72, [0, .46,0, .02,.69, .66,.66], [0, .5,.34, .48,1]],
    '5': [.68, [0, .56,.02, .13,.04, .09,.46], [1, .09,.46, .38,.39, .61,.6, .55,.89, .3,1, .05,.92]],
    '6': [.68, [1, .52,.02, .22,.28, .06,.68, .18,.97, .46,.98, .6,.75, .46,.55, .11,.65]],
    '7': [.66, [0, .04,.04, .62,.02, .24,1]],
    '8': [.68, [1, .33,.47, .11,.29, .18,.05, .45,.03, .55,.25, .33,.47, .07,.73, .18,.97, .47,.98, .6,.75, .33,.47]],
    '9': [.68, [1, .57,.28, .37,.52, .1,.46, .08,.2, .3,0, .53,.06, .59,.3], [0, .59,.3, .5,1]],
    '$': [.7, [1, .55,.19, .35,.09, .13,.19, .14,.39, .34,.49, .55,.6, .56,.81, .34,.92, .08,.81], [0, .35,-.1, .32,1.1]],
    '.': [.28, [0, .1,.94, .13,.99]],
    '+': [.62, [0, .06,.56, .5,.55], [0, .29,.33, .27,.79]],
    '=': [.62, [0, .06,.45, .5,.43], [0, .07,.69, .51,.67]],
    ' ': [.34],
    'N': [.76, [0, .06,1, .08,0, .6,.99, .63,0]],
    'L': [.62, [0, .09,0, .06,.99, .54,.96]],
    'M': [.9, [0, .02,1, .14,0, .4,.66, .66,0, .78,1]],
    'i': [.26, [0, .11,.46, .09,1], [0, .11,.2, .13,.24]],
    'í': [.28, [0, .11,.46, .09,1], [0, .07,.29, .25,.1]],
    'c': [.54, [1, .45,.51, .25,.43, .07,.66, .1,.92, .28,1, .47,.89]],
    'o': [.56, [1, .26,.43, .07,.66, .11,.94, .3,.99, .46,.79, .41,.51, .24,.44]],
    'u': [.56, [1, .07,.45, .06,.84, .18,.99, .34,.91, .42,.7], [0, .44,.44, .42,1]],
    'a': [.6, [1, .42,.53, .22,.43, .07,.66, .11,.95, .28,.96, .42,.68], [1, .44,.44, .42,.88, .53,.97]],
    's': [.5, [1, .4,.5, .2,.43, .08,.56, .22,.69, .4,.81, .36,.97, .18,1, .04,.91]],
    't': [.46, [1, .18,.12, .17,.84, .27,.99, .41,.9], [0, .02,.43, .38,.41]]
  };
  var sellos = [], rs = azar(41);
  function cr(p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3); }
  function camino(pts, suaveizar) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
      var L = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.max(2, Math.ceil(L / 1.7));
      for (var k = 0; k < n; k++) {
        var u = k / n;
        out.push(suaveizar ? [cr(a[0], b[0], c[0], d[0], u), cr(a[1], b[1], c[1], d[1], u)] : [mez(b[0], c[0], u), mez(b[1], c[1], u)]);
      }
    }
    out.push(pts[pts.length - 1]); return out;
  }
  // trazos: lista de {p:[[x,y]], w} → sellos repartidos entre t0 y t1
  function volcar(trazos, t0, t1, alfa) {
    var total = 0; trazos.forEach(function (z) { total += z.p.length; });
    var n = 0;
    trazos.forEach(function (z) {
      z.p.forEach(function (q, i) {
        var t = t1 <= 0 ? -1 : mez(t0, t1, n++ / total);
        var u = i / Math.max(1, z.p.length - 1), punta = (1.34 - .74 * Math.pow(u, 1.3)) * Math.min(1, .7 + u * 9);
        var presion = (.82 + .2 * Math.sin(i * .09 + z.w + n * .003) + (rs() - .5) * .12) * punta;
        sellos.push([t, q[0] + (rs() - .5) * .5, q[1] + (rs() - .5) * .5, z.w * presion * .5, (alfa || .9) * (.55 + .45 * presion)]);
      });
    });
  }
  function ancho(s, h) { var w = 0; for (var i = 0; i < s.length; i++) w += (G[s[i]][0] + .1) * h; return w; }
  function escribir(s, x, y, h, t0, t1, o) {
    o = o || {}; var trazos = [], cx = x, j = azar(s.length * 97 + Math.round(y) * 31 + Math.round(x) * 7);
    for (var i = 0; i < s.length; i++) {
      var g = G[s[i]], ap = o.apreta ? mez(1, o.apreta, i / s.length) : 1, dy = (j() - .5) * h * .08, inc = .05 + j() * .11, ex = .9 + j() * .2, ey = .93 + j() * .13;
      for (var k = 1; k < g.length; k++) {
        var z = g[k], pts = [];
        for (var m = 1; m < z.length; m += 2) pts.push([cx + (z[m] * ex + (1 - z[m + 1]) * inc + (j() - .5) * .075) * h * ap, y + dy + (z[m + 1] * ey + (j() - .5) * .065) * h]);
        trazos.push({ p: camino(pts, z[0]), w: h * (o.g || .072) * (.88 + j() * .26) });
      }
      cx += (g[0] + .1) * h * ap;
    }
    volcar(trazos, t0, t1, o.alfa);
  }
  function tachon(x0, x1, y, alto, t0, t1, g) {
    var j = azar(Math.round(x0 * 3 + y)), w = (g || 9) * .5, pasadas = [], pts = [], n = 5, L = x1 - x0;
    // vaivén de mano: ida y vuelta cruzada, cada pasada con su ángulo
    var n2 = Math.max(6, Math.round(L / (alto * .85 + 14)));
    for (var i = 0; i <= n2; i++) pts.push([x0 + L * i / n2 + (i % 2 ? .85 : -.45) * L / n2 + (j() - .5) * 16, y + (i % 2 ? -1 : 1) * alto * (.1 + j() * .2) + (j() - .5) * 8]);
    pasadas.push({ p: camino(pts, 1), w: w * .95 });
    pasadas.push({ p: camino([[x0 - 8, y + alto * (.35 + j() * .3)], [x0 + L * .45, y + (j() - .5) * alto * .4], [x1 + 10, y - alto * (.3 + j() * .3)]], 1), w: w * 1.25 });
    volcar(pasadas, t0, t1, .86);
  }

  var filas = [['Nico', 430], ['Lucas', 830], ['Matías', 1310]];
  var errados = ['$ 11.900', '$ 10.400', '$ 6.800'];
  escribir('$ 9.800', 640, 345, 50, 0, 0, { alfa: .6 });
  tachon(625, 880, 372, 16, 0, 0, 4);
  filas.forEach(function (f, i) {
    escribir(f[0], 60, f[1] + 8, 92, 0, 0);
    var h = 86, w = ancho(errados[i], h), x = 950 - w;
    escribir(errados[i], x, f[1] + 6, h, 0, 0);
    var ly = [775, 1192, 1580][i]; volcar([{ p: camino([[70, ly], [480, ly - 4], [935, ly + 4]], 1), w: 3.5 }], 0, 0, .5);
    tachon(x - 18, 950, f[1] + 56, 52, .62 + i * .36, .62 + i * .36 + .2, 11);
  });
  escribir('$ 7.050', 690, 1228, 52, 0, 0, { alfa: .7 });
  tachon(675, 930, 1256, 16, 0, 0, 4);
  // Nico: se escribe y queda
  escribir('4.160+3.900+4.420', 78, 582, 63, 6.55, 7.35);
  escribir('= 12.480', 560, 672, 72, 7.38, 7.72);
  volcar([{ p: camino([[610, 756], [760, 750], [935, 746]], 1), w: 7 }], 7.72, 7.86);
  // Lucas: se escribe y se tacha
  escribir('3.250+3.120+2.990', 78, 982, 63, 7.95, 8.55);
  escribir('= 9.360', 600, 1072, 72, 8.55, 8.75);
  tachon(580, 950, 1108, 56, 8.78, 9.0, 11);
  // Matías: se amontona contra el margen y frena
  escribir('2.340+1.950+2.210+1.8', 78, 1456, 66, 9.25, 10.35, { apreta: .48 });
  volcar([{ p: camino([[928, 1484], [948, 1499], [972, 1522]], 1), w: 9 }], 10.33, 10.4);
  // De nuevo: un solo tachón largo
  volcar([{ p: camino([[30, 1530], [260, 1250], [520, 930], [720, 610], [975, 250]], 1), w: 14 }], 11.28, 12.05, .8);
  volcar([{ p: camino([[48, 1540], [300, 1215], [545, 915], [985, 262]], 1), w: 9 }], 11.3, 12.07, .7);

  var fijos = sellos.filter(function (s) { return s[0] < 0; });
  var vivos = sellos.filter(function (s) { return s[0] >= 0; }).sort(function (a, b) { return a[0] - b[0]; });

  function grafito(base, seed) {
    var w = base.width, h = base.height, bd = base.getContext('2d').getImageData(0, 0, w, h).data;
    var cov = new Float32Array(w * h), diente = new Float32Array(w * h), n1 = ruido(seed), n2 = ruido(seed + 1), r = azar(seed + 2);
    for (var y = 0, p = 0; y < h; y++) for (var x = 0; x < w; x++, p++) diente[p] = n1(x * .34, y * .34) * .72 + n2(x * .12, y * .12) * .22 + r() * .24 - .09;
    var caja = null;
    function sello(s) {
      var cx = s[1] * K, cy = s[2] * K, rr = Math.max(1.2, s[3] * K), a = Math.min(1, s[4]);
      var x0 = Math.max(1, Math.floor(cx - rr - 1)), x1 = Math.min(w - 2, Math.ceil(cx + rr + 1)), y0 = Math.max(1, Math.floor(cy - rr - 1)), y1 = Math.min(h - 2, Math.ceil(cy + rr + 1));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        var d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / rr; if (d >= 1.15) continue;
        var v = a * Math.min(1, (1.15 - d) * 1.9), i = y * w + x; if (v > cov[i]) cov[i] = v; else if (v > .3) cov[i] = Math.min(1, cov[i] + v * .025);
      }
      if (!caja) caja = [x0, y0, x1, y1]; else { if (x0 < caja[0]) caja[0] = x0; if (y0 < caja[1]) caja[1] = y0; if (x1 > caja[2]) caja[2] = x1; if (y1 > caja[3]) caja[3] = y1; }
    }
    function volcarA(g) {
      if (!caja) return;
      var x0 = Math.max(0, caja[0] - 3), y0 = Math.max(0, caja[1] - 3), x1 = Math.min(w - 1, caja[2] + 3), y1 = Math.min(h - 1, caja[3] + 3), W2 = x1 - x0 + 1, H2 = y1 - y0 + 1;
      var im = g.createImageData(W2, H2), d = im.data;
      for (var y = y0, q = 0; y <= y1; y++) for (var x = x0; x <= x1; x++, q += 4) {
        var i = y * w + x, j = i * 4, c = cov[i], R0 = bd[j], G0 = bd[j + 1], B0 = bd[j + 2];
        var up = cov[i - 2 * w - 2] || 0, dn = cov[i + 2 * w + 2] || 0, surco = (up - dn);
        if (c > 0) {
          var t = diente[i], hueco = lim((t - .28) * 2.6), k = lim(c * 1.5) * (.34 + .62 * hueco) * Math.min(1, c * 1.5);
            var luzG = lim(n2(x * .011, y * .011) * 2.2 - .9), brillo = (t > .62 ? (t - .62) * 95 : 0) * c * (.4 + luzG) + luzG * 16, tono = 80 + (1 - c) * 30;
            R0 = mez(R0, tono + 2 + brillo, k); G0 = mez(G0, tono - 2 + brillo, k); B0 = mez(B0, tono - 5 + brillo * 1.05, k);
          }
var lz = surco * 24; d[q] = R0 + lz; d[q + 1] = G0 + lz; d[q + 2] = B0 + lz * .9; d[q + 3] = 255;
      }
      g.putImageData(im, x0, y0); caja = null;
    }
    return { sello: sello, volcar: volcarA, limpiar: function () { cov.fill(0); caja = null; }, cov: cov };
  }

  /* ───── texturas ───── */
  function papelBase(img, dorso) {
    var c = lienzo(TW * K, TH * K), g = c.getContext('2d');
    // color sangrado hasta el borde: la silueta va aparte (alphaMap), así no hay dientes ni puntos negros
    g.fillStyle = '#e4d4b8'; g.fillRect(0, 0, c.width, c.height);
    if (dorso) { g.translate(c.width, 0); g.scale(-1, 1); }
    g.drawImage(img, -6, -6, c.width + 12, c.height + 12); g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  function silueta(img) {
    var c = lienzo(1000, 1630), g = c.getContext('2d'); g.drawImage(img, 0, 0, 1000, 1630);
    var im = g.getImageData(0, 0, 1000, 1630), d = im.data; for (var i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = d[i + 3]; d[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
  // marcas de doblez: fibra quebrada a lo largo de cada pliegue que sale de la punta
  function marcas(g, w, h) {
    var r = azar(77), px = w / W, angs = [ALA, 22.5 * D2R, 45 * D2R, 0];
    angs.forEach(function (a) {
      [-1, 1].forEach(function (l) {
        if (a === 0 && l < 0) return;
        var R = rmax(a) * px, dx = l * Math.sin(a), dy = Math.cos(a);
        for (var pasada = 0; pasada < 2; pasada++) {
          g.strokeStyle = pasada ? 'rgba(255,250,236,.7)' : 'rgba(120,88,58,.16)'; g.lineWidth = pasada ? 3 : 7;
          g.beginPath(); for (var q = 0; q <= R; q += 14) { var x = w / 2 + dx * q + (r() - .5) * 2 + pasada * 4, y = dy * q; if (q) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
        }
        for (var k = 0; k < 140; k++) { var q2 = r() * R; g.fillStyle = 'rgba(255,252,240,' + (.3 + r() * .5) + ')'; g.fillRect(w / 2 + dx * q2 + (r() - .5) * 9, dy * q2 + (r() - .5) * 9, 1.6 + r() * 3, 1.2 + r() * 2); }
      });
    });
  }
  function ruido(seed) {
    var r = azar(seed), P = new Float32Array(65536); for (var i = 0; i < 65536; i++) P[i] = r();
    return function (x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
      function v(a, b) { return P[((b & 255) << 8) | (a & 255)]; }
      return mez(mez(v(xi, yi), v(xi + 1, yi), xf), mez(v(xi, yi + 1), v(xi + 1, yi + 1), xf), yf);
    };
  }
  // El local de noche, cerrado, fuera de foco (queda detrás del mostrador).
  function local(objs, tabla) {
    var c = lienzo(1080, 1920), g = c.getContext('2d'), r = azar(23);
    var luz = 1.6;
    var f = g.createLinearGradient(0, 0, 0, 1920); f.addColorStop(0, '#0b0705'); f.addColorStop(.25, '#1a0f07'); f.addColorStop(.45, '#24140a'); f.addColorStop(.75, '#0b0705');
    g.fillStyle = f; g.fillRect(0, 0, 1080, 1920);
    g.filter = 'blur(8px)';
    // pared de listones
    for (var x = 0; x < 1080; x += 74) { g.fillStyle = 'rgba(92,52,26,' + (.2 + r() * .2) + ')'; g.fillRect(x, 0, 66, 1250); }
    // dos espejos con marco
    [[70, 40, 330, 520], [690, 10, 340, 560]].forEach(function (e) {
      g.fillStyle = '#3a200e'; g.fillRect(e[0], e[1], e[2], e[3]);
      var v = g.createLinearGradient(e[0], e[1], e[0] + e[2], e[1] + e[3]); v.addColorStop(0, '#0c0b0c'); v.addColorStop(.45, '#2a211c'); v.addColorStop(.52, '#4a382a'); v.addColorStop(.6, '#1b1512'); v.addColorStop(1, '#090706');
      g.fillStyle = v; g.fillRect(e[0] + 20, e[1] + 20, e[2] - 40, e[3] - 40);
      g.fillStyle = 'rgba(200,149,78,.65)'; g.fillRect(e[0], e[1], 5, e[3]); g.fillRect(e[0], e[1], e[2], 4);
    });
    // repisas con latas, frascos y herramientas fotografiados
    [330, 640, 905].forEach(function (y, n3) {
      var fila = n3 % 2;
      var halo = g.createRadialGradient(fila ? 790 : 250, y - 120, 10, fila ? 790 : 250, y - 120, 430);
      halo.addColorStop(0, 'rgba(255,170,85,.62)'); halo.addColorStop(1, 'rgba(255,150,70,0)');
      g.fillStyle = halo; g.fillRect(0, y - 330, 1080, 360);
      g.filter = 'blur(5px) brightness(1.15)';
      var x = fila ? -40 : n3 ? -75 : 10, k = fila * 3 + (n3 === 2 ? 2 : 0);
      while (x < 1080) {
        var im = objs[k % objs.length], alto = [150, 175, 96, 185, 120][k % 5] * (.85 + r() * .3), an = alto * im.width / im.height;
        g.save(); g.translate(x + an / 2, y); if (r() < .5) g.scale(-1, 1); g.drawImage(im, -an / 2, -alto, an, alto); g.restore();
        x += an + 8 + r() * 34; k++;
      }
      g.drawImage(tabla, 0, 600, 1225, 130, -60, y - 22, 1200, 70);
      g.filter = 'blur(8px)';
    });
    // luces de la calle por la vidriera
    g.filter = 'blur(5px)'; g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 34; i++) {
      var bx = r() * 1080, by = 30 + r() * 560, br = 8 + r() * 30;
      g.fillStyle = i % 3 ? 'rgba(222,130,50,' + (.08 + r() * .22) + ')' : 'rgba(255,215,160,' + (.08 + r() * .2) + ')';
      g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    return c;
  }

  /* ───── malla polar desde la punta: todos los dobleces salen de ahí ───── */
  var ALA = 7.5 * D2R;
  function rmax(phi) {
    var s = Math.abs(Math.sin(phi)), c = Math.cos(phi);
    return Math.min(s > 1e-4 ? (W / 2) / s : 1e9, c > 1e-4 ? H / c : 1e9);
  }
  function malla() {
    var esquina = Math.atan((W / 2) / H), cortes = [0, ALA, esquina, 22.5 * D2R, 45 * D2R, 67.5 * D2R, 90 * D2R];
    var pos = [], uv = [], idx = [], info = [], NR = 46;
    [-1, 1].forEach(function (lado) {
      for (var s = 0; s < cortes.length - 1; s++) {
        var a0 = cortes[s], a1 = cortes[s + 1], NA = Math.max(3, Math.ceil((a1 - a0) / (2.4 * D2R))), base = info.length, medio = (a0 + a1) / 2;
        for (var i = 0; i <= NA; i++) {
          var a = mez(a0, a1, i / NA), R = rmax(a);
          for (var j = 0; j <= NR; j++) {
            var r = R * j / NR, x = lado * r * Math.sin(a), y = H / 2 - r * Math.cos(a);
            info.push({ a: a, r: r, lado: lado, medio: medio, x: x, y: y });
            pos.push(0, 0, 0); uv.push(x / W + .5, y / H + .5);
          }
        }
        for (i = 0; i < NA; i++) for (j = 0; j < NR; j++) {
          var p = base + i * (NR + 1) + j, q = p + NR + 1;
          if (lado > 0) idx.push(p, q + 1, q, p, p + 1, q + 1); else idx.push(p, q, q + 1, p, q + 1, p + 1);
        }
      }
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return { geo: geo, info: info };
  }
  // giro de Rodrigues alrededor de un eje que pasa por la punta
  function girar(p, ex, ey, ez, ang) {
    var c = Math.cos(ang), s = Math.sin(ang), d = (p[0] * ex + p[1] * ey + p[2] * ez) * (1 - c);
    var x = p[0] * c + (ey * p[2] - ez * p[1]) * s + ex * d;
    var y = p[1] * c + (ez * p[0] - ex * p[2]) * s + ey * d;
    var z = p[2] * c + (ex * p[1] - ey * p[0]) * s + ez * d;
    p[0] = x; p[1] = y; p[2] = z;
  }
  // f1, f2, quilla, alas de 0 a 1; arruga y punta vencida
  function deformar(M, f) {
    var pos = M.geo.attributes.position, P = [0, 0, 0];
    var th1 = f.f1 * Math.PI, th2 = f.f2 * Math.PI, beta = f.q * 84 * D2R, gam = f.al * 71 * D2R;
    for (var i = 0; i < M.info.length; i++) {
      var v = M.info[i], lado = v.lado, a = v.a, m = v.medio, h = .004;
      // coordenadas con la punta en el origen: x, y (altura), z hacia la cola
      P[0] = v.x; P[1] = 0; P[2] = H / 2 - v.y;
      var ap = a, mp = m, aa = a;
      if (m > 45 * D2R) { // primer doblez: las puntas al centro
        girar(P, lado * Math.sin(45 * D2R), 0, Math.cos(45 * D2R), lado * th1);
        P[1] += .02 * f.f1 * lim((a - 45 * D2R) * v.r / .16);
        ap = Math.PI / 2 - a; mp = Math.PI / 2 - m; aa = Math.PI / 2 - a;
      }
      if (mp > 22.5 * D2R) { // segundo: los bordes al centro
        var antes = P[1];
        girar(P, lado * Math.sin(22.5 * D2R), 0, Math.cos(22.5 * D2R), lado * th2);
        P[1] += f.f2 * (.06 * lim((aa - 22.5 * D2R) * v.r / .2) + (m > 45 * D2R ? 0 : 0));
        ap = Math.PI / 4 - ap; mp = Math.PI / 4 - mp; aa = Math.PI / 4 - aa;
      }
      if (aa > ALA && gam > 0) girar(P, lado * Math.sin(ALA), 0, Math.cos(ALA), -lado * gam * lim((aa - ALA) * v.r / .14));
      if (beta > 0) { girar(P, 0, 0, 1, lado * beta); P[0] += lado * .064 * f.q * lim(v.a * v.r / .22); }
      // arruga bajo la presión del tachón
      if (f.arr > 0) {
        var d = (v.x * .82 - v.y * .52), e = Math.exp(-d * d * .8);
        P[1] += f.arr * (e * (.09 * Math.sin((v.x * .5 + v.y * .84) * 4.1) + .05 * Math.sin((v.x + v.y) * 7.3)) + .025 * Math.sin(v.x * 3.1 + v.y * 2.2));
      }
      // papel usado: siempre una leve ondulación y los cantos vencidos
      var vivo = 1 - f.f1;
      P[1] += vivo * (.05 * Math.sin(v.x * 1.1 + .6) * Math.sin(v.y * .7 + 1.2) + .05 + .09 * Math.pow(Math.abs(v.x) / (W / 2), 4));
      var cr1 = Math.max(0, 1 - Math.abs(v.y - 1.62 - v.x * .04) / 1.7), cr2 = Math.max(0, 1 - Math.abs(v.y + 1.75 - v.x * .03) / 1.5), cr3 = Math.max(0, 1 - Math.abs(v.x) / 1.6);
      P[1] += vivo * (.15 * cr1 + .12 * (.5 - cr2 * .5) * (f.f1 > 0 ? 0 : 1) * cr2 + .09 * cr3);
      // alas con panza y puntas que flamean: papel, no placa
      if (f.al > 0) {
        var env = Math.min(1, v.r / H), ala = aa > ALA ? 1 : 0;
        P[1] += f.al * ala * (.34 * Math.sin(env * Math.PI) * Math.min(1, (aa - ALA) * 5) - .16 * env * env + .05 * Math.sin(env * 9 + (f.t || 0) * 22 + lado) * env * env);
        P[0] += f.al * lado * .05 * Math.sin(env * Math.PI);
      }
      // punta de abajo vencida que se levanta
      var dx = v.x - W / 2, dy = v.y + H / 2, dc = Math.max(0, 1 - Math.hypot(dx, dy) / 3.6);
      P[1] += dc * dc * f.punta * 2.1;
      // esquina inferior derecha enrollada hacia arriba (portada)
      if (f.rizo) {
        var s2 = (v.x - W / 2) * .7071 - (v.y + H / 2) * .7071 + 1.68;
        if (s2 > 0) { var RR = .66, th = s2 / RR * f.rizo, dn = Math.sin(th) * RR / f.rizo - s2; P[0] += .7071 * dn; P[2] += .7071 * dn; P[1] += (1 - Math.cos(th)) * RR / f.rizo; }
      }
      pos.setXYZ(i, P[0], P[1] + f.arr * .15, P[2] - H / 2);
    }
    pos.needsUpdate = true;
    M.geo.computeVertexNormals();
  }

  /* ───── cámara por claves ───── */
  // [t, tx, ty, tz, distancia, elevación, azimut, cy en pantalla]
  var CAM = [
    [0, 0, 0, 0, 24.6, 66, 0, 1310], [2.0, 0, 0, 0, 22.8, 63, -3, 1300],
    [2.0, .5, .2, 1.7, 15.5, 27, 17, 1180], [4.2, .1, .2, .8, 13.4, 29, 5, 1180], [6.4, -.3, .2, -.6, 13.6, 34, -8, 1170],
    [6.4, -1.25, 0, -1.6, 13.2, 41, -3, 1250], [6.75, -1.1, 0, -1.6, 13, 41, -3, 1250], [7.55, .8, 0, -1.45, 12.8, 41, 2, 1250],
    [8.0, -1.0, 0, .8, 13.6, 38, -5, 1420], [8.85, .8, 0, .95, 13.3, 38, 0, 1420],
    [9.25, -.9, 0, 3.6, 14.6, 37, -5, 1560], [10.4, 1.2, 0, 3.65, 13.2, 38, 3, 1560], [11.2, 1.25, 0, 3.65, 13, 38, 3, 1560],
    [11.2, 0, 0, 0, 23.6, 84, 0, 1180], [12.8, 0, 0, 0, 22.2, 84, 0, 1180],
    [12.8, 0, .2, 0, 22.8, 66, -6, 1170], [13.9, 0, .3, -.2, 21.5, 52, -16, 1170], [15.2, 1.5, .5, .2, 29, 33, -22, 1180],
    [16.0, .5, .5, .2, 25, 34, -22, 1420], [25.6, .5, .5, .2, 24, 34, -18, 1420],
    [26.6, 1.4, .6, .2, 28, 30, -12, 1230], [27.5, 0, 1.2, 0, 21, 30, -8, 1240], [31.1, 0, 1.4, 0, 22.5, 30, 0, 1250],
    [31.1, 0, 0, 0, 22.4, 52, 0, 1330], [34, 0, 0, 0, 20.8, 50, -3, 1320]
  ];
  // [t, x, y, z, rumbo, cabeceo, alabeo]
  var VUELO = [
    [12.8, 0, 0, 0, 0, 0, 0], [13.9, 0, 0, 0, 0, 0, 0], [15.2, 0, 0, 0, .95, 0, .24], [31.2, 0, 0, 0, .95, 0, .24]
  ];
  function clave(T, t) {
    if (t <= T[0][0]) return T[0].slice(1);
    for (var i = T.length - 1; i >= 0; i--) if (t >= T[i][0]) break;
    if (i >= T.length - 1) return T[i].slice(1);
    var a = T[i], b = T[i + 1], u = (t - a[0]) / (b[0] - a[0]), out = [];
    if (T === CAM) { u = u * u * (3 - 2 * u) * .82 + u * .18; for (var k = 1; k < a.length; k++) out.push(mez(a[k], b[k], u)); return out; }
    u = u * u * (3 - 2 * u);
    for (k = 1; k < a.length; k++) out.push(mez(a[k], b[k], u));
    return out;
  }
  function paso(a, b, t) { var x = lim((t - a) / (b - a)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function crearLapiz(img, tex) {
    var c = lienzo(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0);
    var d = g.getImageData(0, 0, c.width, c.height).data, perf = [], NX = 180, NA = 28, largo = 7.2, px = largo / c.width;
    for (var i = 0; i <= NX; i++) {
      var x = Math.min(c.width - 1, Math.round(i / NX * (c.width - 1))), a = -1, b = -1;
      for (var y = 0; y < c.height; y++) if (d[(y * c.width + x) * 4 + 3] > 128) { if (a < 0) a = y; b = y; }
      perf.push(a < 0 ? [c.height / 2, 0] : [(a + b) / 2, (b - a) / 2]);
    }
    var pos = [], uv = [], idx = [];
    for (i = 0; i <= NX; i++) for (var j = 0; j <= NA; j++) {
      var th = j / NA * Math.PI * 2, r = perf[i][1] * px;
      pos.push((i / NX - .5) * largo, Math.sin(th) * r, -Math.cos(th) * r);
      uv.push(i / NX, 1 - (perf[i][0] - Math.cos(th - Math.PI / 2) * 0 - Math.cos(th) * perf[i][1] * .97) / c.height);
    }
    for (i = 0; i < NX; i++) for (j = 0; j < NA; j++) { var p = i * (NA + 1) + j, q = p + NA + 1; idx.push(p, q, q + 1, p, q + 1, p + 1); }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    var t = tex(c); var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: .32, metalness: .25, side: THREE.DoubleSide, emissive: 0xb89a80, emissiveMap: t }));
    m.castShadow = true; m.receiveShadow = false;
    var gr = new THREE.Group(); gr.add(m);
    var sb = lienzo(512, 64), sx = sb.getContext('2d'); sx.filter = 'blur(9px)'; sx.fillStyle = 'rgba(0,0,0,.8)'; sx.fillRect(22, 22, 468, 22);
    var som = new THREE.Mesh(new THREE.PlaneGeometry(largo * 1.08, .8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sb), transparent: true, depthWrite: false }));
    som.rotation.x = -Math.PI / 2; som.position.set(.1, -.2, .12); gr.add(som);
    return gr;
  }
  function cargar(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }

  var E = null, pendiente = 0;
  function armar(img, relieve, madImg, lapizImg, objs, tabla) {
    var cv = document.getElementById('lienzo');
    var R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    R.setPixelRatio(1); R.setSize(1080, 1920, false);
    R.outputEncoding = THREE.sRGBEncoding;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
    var sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1080 / 1920, .5, 200);
    function tex(c) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 16; return t; }
    var fondo = local(objs, tabla), fx = fondo.getContext('2d'); fx.globalCompositeOperation = 'lighter'; fx.globalAlpha = .55; fx.drawImage(fondo, 0, 0); sc.background = tex(fondo);
    sc.fog = new THREE.Fog(0x0b0705, 30, 62);

    var mad = tex(madImg); mad.wrapS = mad.wrapT = THREE.RepeatWrapping; mad.repeat.set(1, 1);
    var mesa = new THREE.Mesh(new THREE.PlaneGeometry(34, 21), new THREE.MeshStandardMaterial({ map: mad, bumpMap: mad, bumpScale: .0022, roughness: .62, metalness: 0, color: 0xc9d5d2 }));
    var uRef = { value: 1 }, uLado = { value: 0 };
    mesa.material.onBeforeCompile = function (sh) {
      sh.uniforms.uRef = uRef; sh.uniforms.uLado = uLado;
      sh.vertexShader = 'varying vec3 vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = (modelMatrix * vec4(position, 1.)).xyz;');
      sh.fragmentShader = 'uniform float uRef, uLado; varying vec3 vM;\n' + sh.fragmentShader.replace('#include <output_fragment>', 'float rz = (vM.z + 4.6) / 2.2, rx = (vM.x - 1.) / 11.; outgoingLight += vec3(1., .56, .24) * exp(-rz * rz - rx * rx) * uRef * (.022 + diffuseColor.rgb * .34);\noutgoingLight *= mix(1., mix(3.1, 1.7, smoothstep(-6., 7., vM.x)), uLado); outgoingLight += diffuseColor.rgb * vec3(1., .74, .55) * (1.05 - .77 * uLado);\noutgoingLight += diffuseColor.rgb * vec3(1., .84, .7) * uLado * smoothstep(2., 6.5, vM.x) * (1.8 + 4.2 * smoothstep(-1.5, 4.5, vM.z));\noutgoingLight = mix(vec3(dot(outgoingLight, vec3(.3, .59, .11))), outgoingLight, .66);\n#include <output_fragment>');
    };
    mesa.rotation.x = -Math.PI / 2; mesa.position.set(0, -.06, 3.3); mesa.receiveShadow = true; sc.add(mesa);
    var canto = new THREE.Mesh(new THREE.BoxGeometry(34, .5, .22), new THREE.MeshStandardMaterial({ color: 0x6a3c1c, roughness: .38 }));
    canto.position.set(0, -.3, -7.25); sc.add(canto);
    var base = papelBase(img), frente = lienzo(base.width, base.height), fg = frente.getContext('2d');
    var dorsoC = papelBase(img, true), dg = dorsoC.getContext('2d');
    var lapizTinta = grafito(base, 31);
    // el grafito se transparenta apenas por el dorso
    var tmp = lienzo(base.width, base.height), tg = tmp.getContext('2d');
    fijos.forEach(function (s) { lapizTinta.sello(s); }); tg.drawImage(base, 0, 0); lapizTinta.volcar(tg);
    dg.globalAlpha = .09; dg.translate(base.width, 0); dg.scale(-1, 1); dg.drawImage(tmp, 0, 0); dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalAlpha = 1;
    var frenteM = lienzo(base.width, base.height), dorsoM = lienzo(base.width, base.height);
    marcas(dorsoM.getContext('2d'), base.width, base.height);
    var tf = tex(frente), td = tex(dorsoC), ta = new THREE.CanvasTexture(silueta(img)), tb = new THREE.CanvasTexture(relieve);
    ta.anisotropy = tb.anisotropy = 16;
    var rim = { value: 0 }, uHoja = { value: 0 };

    var M = malla();
    function mat(map, side) {
      var m = new THREE.MeshStandardMaterial({ map: map, alphaMap: ta, bumpMap: tb, bumpScale: .006, roughness: .76, side: side, alphaTest: .5, emissive: 0x44342a, emissiveMap: map, emissiveIntensity: .3 });
      m.alphaToCoverage = true;
      // contraluz: el borde se enciende y el papel deja pasar algo de luz
      m.onBeforeCompile = function (sh) { sh.uniforms.rim = rim; sh.uniforms.uHoja = uHoja; sh.fragmentShader = 'uniform float rim, uHoja;\n' + sh.fragmentShader.replace('#include <output_fragment>', 'outgoingLight *= mix(1., mix(1.3, .7, smoothstep(.05, .95, vUv.x)), uHoja);\noutgoingLight += vec3(1.,.5,.2) * rim * (pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.2) * 1.1 + .06) * diffuseColor.rgb;\noutgoingLight = mix(vec3(dot(outgoingLight, vec3(.3, .59, .11))), outgoingLight, .8) * vec3(.99, 1.015, 1.03);\n#include <output_fragment>'); };
      return m;
    }
    var hoja = new THREE.Group(), giro = new THREE.Group();
    var m1 = new THREE.Mesh(M.geo, mat(tf, THREE.FrontSide)), m2 = new THREE.Mesh(M.geo, mat(td, THREE.BackSide));
    // la cara escrita mira hacia arriba
    var normalArriba = true;
    [m1, m2].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.material.shadowSide = THREE.DoubleSide; giro.add(m); });
    var papeles = [m1, m2];
    hoja.add(giro); sc.add(hoja);
    // sombra de contacto bajo la hoja
    var sb = lienzo(256, 384), sx = sb.getContext('2d'); sx.filter = 'blur(13px)'; sx.fillStyle = 'rgba(0,0,0,.85)'; sx.fillRect(34, 34, 188, 316);
    var contacto = new THREE.Mesh(new THREE.PlaneGeometry(W * 256 / 188, H * 384 / 316), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sb), transparent: true, depthWrite: false }));
    contacto.rotation.x = -Math.PI / 2; contacto.position.set(.22, -.045, .1); sc.add(contacto);
    function proyectada(blur, alfa, dx, dz, y) {
      var c = lienzo(400, 600), g = c.getContext('2d'); g.filter = 'blur(' + blur + 'px)'; g.drawImage(img, 80, 120, 240, 360);
      g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(17,9,5,' + alfa + ')'; g.fillRect(0, 0, 400, 600);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(W * 400 / 240, H * 600 / 360), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      m.rotation.set(-Math.PI / 2, 0, .12); m.position.set(dx, y, dz); m.visible = false; sc.add(m); return m;
    }
    var sombras = [proyectada(34, .66, 1.1, .45, -.05), proyectada(10, .78, .55, .24, -.04)];
    var lapiz = crearLapiz(lapizImg, tex); sc.add(lapiz);

    sc.add(new THREE.HemisphereLight(0xc4ab98, 0x1c0f07, .36));
    var sol = new THREE.SpotLight(0xffead2, 1.02, 0, .66, .9, 0);
    sol.position.set(-17, 12.5, 4); sol.target.position.set(1, 0, 0); sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048); sol.shadow.camera.near = 6; sol.shadow.camera.far = 45; sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; sol.shadow.radius = 5;
    sc.add(sol); sc.add(sol.target);
    var contra = new THREE.DirectionalLight(0xde5a22, .3); contra.position.set(10, 4, -8); sc.add(contra);

    // motas de polvo en la luz
    // lomo: tira de papel con pliegue redondo que cierra la unión de las alas
    var NL = 60, lp = [], lu = [], li = [];
    for (var i = 0; i <= NL; i++) { var r = .25 + (H * .985 - .25) * i / NL, semi = .045 + .017 * r, alto = r * .129;
      for (var j = 0; j <= 4; j++) { var e = j / 2 - 1; lp.push(e * semi, alto - .02 + .035 * (1 - e * e), r - H / 2); lu.push(.5 + e * semi / W, 1 - r / H * .96); } }
    for (i = 0; i < NL; i++) for (j = 0; j < 4; j++) { var p = i * 5 + j; li.push(p, p + 5, p + 6, p, p + 6, p + 1); }
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2)); lg.setIndex(li); lg.computeVertexNormals();
    var lomo = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: td, roughness: .76, side: THREE.DoubleSide, emissive: 0x44342a, emissiveMap: td, emissiveIntensity: .45 }));
    lomo.frustumCulled = false; lomo.visible = false; giro.add(lomo);

    var rm = azar(12), motas = [], mp = new Float32Array(220 * 3);
    var est = new Float32Array(260 * 3), eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(est, 3));
    for (var i = 0; i < 220; i++) motas.push([(rm() - .5) * 18, rm() * 7 + .2, (rm() - .5) * 18, rm() * 6]);
    var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    var pc = lienzo(32, 32), px = pc.getContext('2d'), gr = px.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); px.fillStyle = gr; px.fillRect(0, 0, 32, 32);
    var nube = new THREE.Points(mg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(pc), color: 0xffd0a0, size: .075, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending }));
    nube.frustumCulled = false; sc.add(nube);
    var estela = new THREE.Points(eg, new THREE.PointsMaterial({ map: nube.material.map, color: 0xffc58a, size: .16, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending }));
    estela.frustumCulled = false; estela.visible = false; sc.add(estela);

    var rt = new THREE.WebGLRenderTarget(2160, 3840, { samples: 4 }); rt.texture.encoding = THREE.sRGBEncoding;
    var post = new THREE.ShaderMaterial({
      uniforms: { t: { value: rt.texture }, blur: { value: 0 }, dim: { value: 1 }, foco: { value: .4 }, banda: { value: .3 }, dof: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'uniform sampler2D t; uniform float blur,dim,foco,banda,dof; varying vec2 v; void main(){ float r=blur+dof*smoothstep(banda,banda+.3,abs(v.y-foco)); vec3 c=texture2D(t,v).rgb; if(r>.3){ c=vec3(0.); for(int i=0;i<64;i++){ float f=float(i); float q=sqrt((f+.5)/64.)*r; float a=f*2.39996; c+=texture2D(t,v+vec2(cos(a)*q/1080.,sin(a)*q/1920.)).rgb; } c/=64.; } gl_FragColor=vec4(c*dim,1.); }',
      depthTest: false, depthWrite: false
    });
    post.blending = THREE.CustomBlending; post.blendSrc = THREE.OneFactor; post.blendDst = THREE.OneFactor;
    var acc = new THREE.WebGLRenderTarget(1080, 1920, { type: THREE.HalfFloatType });
    var cs = new THREE.Scene(); cs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: acc.texture } }, vertexShader: post.vertexShader, fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,1.); }', depthTest: false, depthWrite: false })));
    var ps = new THREE.Scene(), pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    ps.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

    var hechos = -1, marcado = null;
    function escritura(t) {
      var n = 0; while (n < vivos.length && vivos[n][0] <= t) n++;
      var doblado = t >= 13 && t < 31.5;
      if (hechos < 0 || n < hechos) {
        lapizTinta.limpiar(); fg.drawImage(base, 0, 0);
        fijos.forEach(function (s) { lapizTinta.sello(s); }); lapizTinta.volcar(fg);
        hechos = 0; marcado = false; tf.needsUpdate = true;
      }
      if (n > hechos) { for (var i = hechos; i < n; i++) lapizTinta.sello(vivos[i]); lapizTinta.volcar(fg); hechos = n; tf.needsUpdate = true; }
    }
    var marcadoAhora = null, fm = frenteM.getContext('2d');
    function conMarcas(si) {
      if (si === marcadoAhora && !(si && tf.needsUpdate)) return;
      marcadoAhora = si;
      if (si) { fm.drawImage(frente, 0, 0); marcas(fm, frente.width, frente.height); }
      tf.image = si ? frenteM : frente; tf.needsUpdate = true;
      td.needsUpdate = true; if (si) { if (!dorsoC.marcado) { dg.drawImage(dorsoM, 0, 0); dorsoC.marcado = true; } }
    }

    // o = estado forzado (portada)
    function dibujar(t, o) {
      o = o || {};
      var tt = o.tinta != null ? o.tinta : t; escritura(tt); conMarcas(t >= 13 && t < 31.5);
      var f = {
        t: t,
        f1: paso(13.0, 13.34, t), f2: paso(13.44, 13.8, t), q: paso(13.98, 14.42, t), al: paso(14.55, 14.98, t),
        arr: suave(11.35, 12.0, t) * (1 - suave(12.85, 13.1, t)) * .9 + (t > 12.9 ? 0 : 0),
        punta: t > 2 && t < 6.4 ? (suave(2.9, 3.9, t) * (1 - Math.pow(lim((t - 4.45) / .22), 2)) + (t > 4.67 ? Math.abs(Math.sin((t - 4.67) * 14)) * .09 * Math.exp(-(t - 4.67) * 6) : 0)) * .8 : .06
      };
      if (o.pliegue) for (var k in o.pliegue) f[k] = o.pliegue[k];
      deformar(M, f);
      lomo.visible = f.al > .97 && !o.lado;

      var v = o.vuelo || clave(VUELO, t);
      // caída inicial con rebote
      var cae = 0, inc = 0;
      if (t < .3) { var u = t / .3; cae = 1.5 * (1 - u * u); inc = .1 * (1 - u * u); }
      else if (t < .62) { var w = (t - .3) / .32; cae = Math.sin(w * Math.PI) * .3; inc = -Math.sin(w * Math.PI) * .035; }
      hoja.position.set(v[0], v[1] + cae, v[2]);
      hoja.rotation.set(0, v[3], 0, 'YXZ'); hoja.rotation.order = 'YXZ'; hoja.rotation.x = v[4] + inc; hoja.rotation.z = v[5] + inc * .5;
      // la quilla se apoya sobre la madera
      giro.position.y = 0;
      hoja.visible = t < 31.2;
      uHoja.value = o.lado || 0; sombras.forEach(function (m) { m.visible = !!o.lado; });
      contacto.visible = t < 13 && !o.lado; contacto.position.y = -.045;
      papeles.forEach(function (m) { if (m.receiveShadow !== (t < 13)) { m.receiveShadow = t < 13; m.material.needsUpdate = true; } });
      rim.value = o.rim != null ? o.rim : suave(12.9, 13.6, t) * .35 + suave(27.3, 28.2, t) * .75 * (t < 31.2 ? 1 : 0);
      // el lápiz: abandonado junto a la planilla en el cierre
      var finL = t >= 31.1;
      lapiz.visible = finL || !!o.lapiz;
      if (o.lapiz) { lapiz.position.set(o.lapiz[0], o.lapiz[1], o.lapiz[2]); lapiz.rotation.set(0, o.lapiz[3], 0); lapiz.scale.setScalar(o.lapiz[4]); }
      else if (finL) { // entra rodando desde abajo y frena
        var falta = Math.pow(1 - lim((t - 31.1) / .95), 3), rumbo = .5 - suave(31.1, 34, t) * .08;
        lapiz.position.set(.15 + Math.sin(rumbo) * falta * 9, .24, 2.7 + Math.cos(rumbo) * falta * 9);
        lapiz.rotation.set(0, rumbo, 0); lapiz.children[0].rotation.x = -falta * 9 / .18; lapiz.scale.setScalar(1.08); }

      var c = o.cam || clave(CAM, t);
      var el = c[4] * D2R, az = c[5] * D2R, dist = c[3];
      var tiembla = t > .3 && t < .6 ? Math.sin((t - .3) * 90) * .09 * (1 - (t - .3) / .3) : 0;
      cam.position.set(c[0] + Math.sin(az) * Math.cos(el) * dist, c[1] + Math.sin(el) * dist + tiembla, c[2] + Math.cos(az) * Math.cos(el) * dist);
      cam.lookAt(c[0], c[1] + tiembla, c[2]);
      cam.setViewOffset(1080, 1920, 0, 960 - c[6], 1080, 1920);

      // la luz respira y barre el mostrador vacío al final
      var barre = t > 31.1 ? suave(31.1, 33.8, t) : 0;
      sol.position.set(-17 + barre * 9, 9.5 - barre * 1.5, 4 - barre * 6);
      if (o.sol) { sol.position.set(o.sol[0], o.sol[1], o.sol[2]); }
      uRef.value = o.ref != null ? o.ref : 1; uLado.value = o.lado || 0; sol.intensity = 1.08 + (t > 31.1 ? .55 : 0) + .05 * Math.sin(t * 1.7) + (t < .7 ? .2 * (1 - t / .7) : 0);

      for (var i = 0; i < motas.length; i++) {
        var m = motas[i];
        mp[i * 3] = m[0] + Math.sin(t * .3 + m[3]) * .5; mp[i * 3 + 1] = m[1] + Math.sin(t * .22 + m[3] * 2) * .4; mp[i * 3 + 2] = m[2] + Math.cos(t * .27 + m[3]) * .5;
      }
      mg.attributes.position.needsUpdate = true;

      var atras = suave(15.2, 16.0, t) * (1 - suave(25.8, 26.6, t));
      post.uniforms.blur.value = o.blur != null ? o.blur : atras * 9;
      post.uniforms.dim.value = o.dim != null ? o.dim : 1 - atras * .42;
      var macro = (t >= 2 && t < 11.2) ? 1 : 0;
      post.uniforms.dof.value = o.dof != null ? o.dof : macro * (t < 6.4 ? 15 : 9);
      post.uniforms.foco.value = o.foco != null ? o.foco : (t < 6.4 ? .34 : t < 8 ? .38 : .27);
      post.uniforms.banda.value = t < 6.4 ? .13 : .2;
      if (o.sol) { sol.intensity = o.sol[3]; papeles.forEach(function (m) { m.material.emissiveIntensity = .07; }); }
      m2.material.emissiveIntensity = o.lado ? 2.4 : .3;

      var vuela = !o.vuelo && t > 27.0 && t < 31.2;
      estela.visible = vuela;
      if (vuela) {
        var re = azar(99);
        for (var i = 0; i < 260; i++) {
          var atr = re() * .55, pv = trayecto(t - atr, cam), ab = .4 + atr * 3.4;
          est[i * 3] = pv[0] + (re() - .5) * ab; est[i * 3 + 1] = pv[1] + (re() - .5) * ab - atr * .8; est[i * 3 + 2] = pv[2] + (re() - .5) * ab;
        }
        eg.attributes.position.needsUpdate = true;
      }
      var N = vuela ? 10 : 1;
      post.uniforms.dim.value /= N;
      R.autoClear = true; R.setRenderTarget(acc); R.clear();
      for (var q = 0; q < N; q++) {
        if (vuela && hoja.visible) colocar(t + (N > 1 ? ((q + .5) / N - .5) / 120 : 0), cam);
        R.autoClear = true; R.setRenderTarget(rt); R.render(sc, cam);
        R.autoClear = false; R.setRenderTarget(acc); R.render(ps, pcam);
      }
      R.autoClear = true; R.setRenderTarget(null); R.render(cs, pcam);
      R.autoClear = true;
    }
    // vuelo final: una sola curva continua hacia la cámara, en coordenadas de cámara
    // [t, derecha, arriba, distancia]; arranca desde el reposo sobre el mostrador
    var PASADA = [[27.0, 0, -1.13, 22.1], [28.1, -.5, .7, 22.6], [29.0, -.3, .6, 20.6], [29.6, .1, .1, 17], [30.15, -.1, -.7, 13.5], [30.6, -2.3, -1.9, 11.1], [31.2, -7.5, -5, 8.6]];
    function pendienteDe(i, k) { if (i === 0) return 0; var a = PASADA[Math.max(0, i - 1)], b = PASADA[Math.min(PASADA.length - 1, i + 1)]; return (b[k] - a[k]) / (b[0] - a[0]); }
    function curva(t) {
      if (t <= PASADA[0][0]) return PASADA[0].slice(1);
      var i = PASADA.length - 2; while (i > 0 && t < PASADA[i][0]) i--;
      var a = PASADA[i], b = PASADA[i + 1], h = b[0] - a[0], u = Math.min(1, (t - a[0]) / h), u2 = u * u, u3 = u2 * u;
      return [1, 2, 3].map(function (k) { return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * pendienteDe(i, k) + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * pendienteDe(i + 1, k); });
    }
    function trayecto(t, cam) {
      var v = curva(t), m = cam.matrixWorld.elements;
      var p = [0, 1, 2].map(function (k) { return cam.position.getComponent(k) + m[k] * v[0] + m[4 + k] * v[1] - m[8 + k] * v[2]; });
      var mix = suave(27.0, 28.1, t);
      return p.map(function (x) { return x * mix; });
    }
    var mira = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler();
    function colocar(t, cam) {
      cam.updateMatrixWorld();
      var p = trayecto(t, cam), m = cam.matrixWorld.elements;
      hoja.position.set(p[0], p[1], p[2]);
      // orientación final: punta (-z local) hacia cámara, abajo a la izquierda, lomo escrito a la vista
      var der = new THREE.Vector3(m[0], m[1], m[2]), arr = new THREE.Vector3(m[4], m[5], m[6]), atrasC = new THREE.Vector3(m[8], m[9], m[10]);
      var av = der.multiplyScalar(-.66).add(arr.multiplyScalar(-.3)).add(atrasC.clone().multiplyScalar(.69)).normalize();
      var arriba = new THREE.Vector3(0, .55, 0).add(atrasC).normalize();
      mira.lookAt(new THREE.Vector3(), av, arriba); qb.setFromRotationMatrix(mira);
      eu.set(0, .95, .24, 'YXZ'); qa.setFromEuler(eu);
      hoja.quaternion.copy(qa).slerp(qb, suave(27.0, 30.1, t));
    }
    E = { dibujar: dibujar };
  }

  window.lienzoRender = function (t) { pendiente = t; if (E) E.dibujar(t); };
  window.lienzoEstado = function (t, o) { if (E) E.dibujar(t, o); };
  var BIB = (window.ASSETS_BASE || '') + 'compositions/img/';
  window.lienzoListo = Promise.all([cargar(window.HOJA_SRC), cargar(window.RELIEVE_SRC), cargar(window.MADERA_SRC), cargar(window.LAPIZ_SRC), cargar(window.TABLA_SRC)].concat(window.OBJ_SRC.map(cargar))).then(function (a) {
    armar(a[0], a[1], a[2], a[3], a.slice(5), a[4]);
    var tl = window.__timelines && window.__timelines.main;
    E.dibujar(tl ? tl.time() : pendiente);
  });
})();
