// La actuación de la cinta, cuadro a cuadro: pura función de t (mismos tiempos que reel.js y sonido/GOLPES.json).
(function () {
  var C = window.CINTA_U, p = C.p, out = C.out, io = C.io, lerp = C.lerp;
  var dibujar = window.Cinta(document.getElementById('lienzo'));
  var SIN = Math.sin, PI = Math.PI;
  // cinta casi plana entre dos puntos, con una onda de tela
  function tira(x0, y0, x1, y1, w, t, o) {
    o = o || {};
    var am = o.am == null ? 16 : o.am;
    var r = { w: w, N: o.N || 200, fr0: o.fr0, fr1: o.fr1, uo: o.uo, gl: o.gl, br: o.br, a: o.a, sh: o.sh,
      f: function (s) { return [lerp(x0, x1, s), lerp(y0, y1, s) + SIN(s * 7.5 - t * 2.1) * am * SIN(PI * s) + (o.cae || 0) * SIN(PI * s), SIN(s * 9 - t * 2.4) * am * 2.2]; },
      tw: function (s) { return .16 * SIN(s * 8 - t * 1.6) + (o.tw ? o.tw(s) : 0); } };
    return r;
  }
  // pedazo suelto: centro, ángulo, largo
  function pedazo(cx, cy, ang, largo, w, curva, giro, uo, a, br) {
    var c = Math.cos(ang), s_ = SIN(ang);
    return { w: w, N: 90, uo: uo, a: a, br: br,
      f: function (s) { var x = (s - .5) * largo, y = curva * SIN(PI * s) ; return [cx + x * c - y * s_, cy + x * s_ + y * c, SIN(PI * 2 * s) * curva * .9]; },
      tw: function (s) { return giro * (s - .5); } };
  }

  // gancho: la cinta tensa, el corte en 0,33 s y las dos mitades que caen
  function gancho(t) {
    var TC = .333, W = 236;
    var x0 = -170, y0 = 1385, x1 = 1250, y1 = 1135, mx = 540, my = 1260;
    if (t < TC) return [tira(x0, y0, x1, y1, W, t, { am: 5 + 3 * SIN(t * 40), gl: .1 + t * 1.3, uo: .1 })];
    var u = t - TC, snap = out(p(u, 0, .25)), cae = 1 - Math.pow(1 - p(u, 0, 2.0), 2);
    var base = Math.atan2(y1 - y0, x1 - x0), medio = Math.hypot(x1 - x0, y1 - y0) / 2;
    function mitad(d) {
      var ax = d < 0 ? x0 : x1, ay = d < 0 ? y0 : y1;
      var largo = medio - 36 * snap - 6;
      var giro = base * 1 + (d < 0 ? 1 : -1) * (.05 * snap + .40 * cae);
      var dirx = -d * Math.cos(giro), diry = -d * SIN(giro);
      var fuera = io(p(t, 2.42, 2.95)) * d * 1250;
      return { w: W, N: 170, fr1: 24, fib: { len: 58, caida: .5, abre: .2, n: 1.1, grosor: 1.9 }, uo: d < 0 ? .1 : .6, gl: d < 0 ? .95 - u * .25 : .1 + u * .3,
        f: function (s) { var comba = s * s * 120 * cae; return [ax + fuera + dirx * largo * s, ay + diry * largo * s + comba + SIN(s * 8 - t * 5) * 16 * s * (1 - cae * .6), SIN(s * 5 - t * 3) * 60 * s]; },
        tw: function (s) { return d * (1.15 * cae) * s * s * s + .14 * SIN(s * 7 - t * 2); } };
    }
    // los hilos salen del propio filo (fib); solo en el tijeretazo saltan unas pocas fibras
    return [mitad(-1), mitad(1), C.sueltas(mx, my, u)];
  }

  // regla: la cinta rueda desde la derecha y se acomoda; luego los cuatro cortes, y cada pedazo cae a su fila
  var X0 = 60, X1 = 1020, K = 960 / 1240;
  var CORTES = [{ t: 5.80, de: 1060, a: 1240 }, { t: 7.30, de: 965, a: 1060 }, { t: 8.70, de: 545, a: 965 }, { t: 9.70, de: 0, a: 545 }];
  var FILAS = [1108, 1273, 1438, 1603];
  function regla(t) {
    var mover = io(p(t, 5.2, 5.6)), W = lerp(330, 340, mover), Y = 712;
    var e = out(p(t, 2.04, 2.72));
    var y = lerp(1170, Y, mover);
    var fin = 1240, L = [];
    CORTES.forEach(function (c) { if (t >= c.t) fin = c.de; });
    var hx = lerp(560, X0, e), tx = lerp(1900, X0 + fin * K, e);
    if (t >= 5.3) tx = X0 + fin * K;
    var tens = 0; CORTES.forEach(function (c) { if (t >= c.t) tens = Math.max(tens, 1 - p(t, c.t, c.t + .5)); });
    if (fin > 0) {
      L.push(tira(hx, y, tx, y, W, t, { am: 7 + 22 * (1 - e) + 10 * tens, uo: .2, fr0: true, fr1: true, gl: (t * .42) % 1.4 - .2, tw: function (s) { return (1 - e) * (1 - s) * (1 - s) * 3; } }));
    }
    CORTES.forEach(function (c, i) {
      var u = t - c.t; if (u < 0) return;
      var largo = (c.a - c.de) * K, cx0 = X0 + c.de * K + largo / 2, q = io(p(u, 0, .6));
      // primero se corre a la derecha y recién después baja: no pasa por encima de los rótulos
      var qx = io(p(u, 0, .32)), cx = lerp(cx0, 1024 - largo / 2, qx) + 30 * SIN(PI * qx), cy = lerp(y, FILAS[i], io(p(u, .14, .62)));
      var r = pedazo(cx, cy, SIN(PI * q) * (.16 + i * .03) + .012 * SIN(t * 1.4 + i), largo, lerp(W, 146, q), (8 + 26 * SIN(PI * q)) * Math.min(1, largo / 420) * (1 - .8 * q), .9 * SIN(PI * q), .35 + i * .17, 1, i === 3 ? 1.18 : 1.05);
      r.fr0 = r.fr1 = 9; r.w0 = lerp(W, 146, q); L.push(r);
    });
    return L;
  }

  // 2 de enero: del aguinaldo queda una punta deshilachada y unos hilos sueltos
  function cabo(t) {
    var e = out(p(t, 10.45, 11.15)), apaga = p(t, 11.6, 12.9);
    var fx = lerp(265, 315, e) + 26 * p(t, 11.15, 13.1), y = 1390 + SIN(t * 1.1) * 6, w = 540, br = 1 - .07 * apaga;
    var punta = { w: w, w0: w, N: 130, M: 24, uo: .3, br: br, fr1: 118, fib: { len: 320, larga: 1.15, n: 1.25, dentro: 34, caida: .08, abre: .24, grosor: 2.6 }, gl: lerp(.45, 1.0, p(t, 10.9, 12.8)),
      f: function (s) { return [lerp(fx - 720, fx, s), y - 70 * (1 - s) + SIN(s * 5.5 - t * .5) * 24, SIN(s * 7 - t * .7) * 55]; },
      tw: function (s) { return .42 * SIN(s * 4.6 - t * .4) * s; } };
    return [punta];
  }

  // con Caudal: tirón, la cinta entera tensa de punta a punta
  function tiron(t) {
    var u = t - 13.1, e = out(p(u, 0, .5)), vib = Math.exp(-u * 4.5) * SIN(u * 38);
    var sale = Math.pow(p(t, 15.15, 15.5), 2) * 1500;
    var y = 1185;
    var x0 = lerp(-900, -40, e) + sale, x1 = lerp(620, 1120, e) + sale;
    var r = tira(x0, y + 30, x1, y - 30, 290, t, { am: 7 + 50 * vib, gl: lerp(-.05, 1.08, io(p(t, 13.45, 14.75))), uo: .15, N: 240 });
    return [r];
  }

  // presupuesto: cada tramo baja y se apoya en su fila
  var TRAMOS = [{ t: 16.30, y: 1022, l: 277 }, { t: 17.20, y: 1199, l: 146 }, { t: 18.10, y: 1376, l: 646 }, { t: 19.20, y: 1553, l: 838 }];
  function reparto(t) {
    var L = [], salida = io(p(t, 21.2, 21.55));
    TRAMOS.forEach(function (T, i) {
      var u = p(t, T.t - .75, T.t); if (u <= 0) return;
      var e = out(u), vuelo = 1 - e;
      var x = 122 - vuelo * (T.l + 500) - salida * 1150, y = T.y + vuelo * 14;
      var asienta = Math.exp(-Math.max(0, t - T.t) * 7) * (t > T.t ? SIN((t - T.t) * 24) : 0);
      L.push({ w: 58 + 8 * vuelo, w0: 62, N: 100, fr0: 7, fr1: 7, uo: .1 + i * .22, gl: t > T.t ? p(t, T.t, T.t + .8) * 1.3 - .1 : -1, sh: .5 + vuelo,
        f: function (s) { return [x + s * T.l, y + SIN(s * PI) * (vuelo * 24 - asienta * 9), vuelo * 60 * SIN(s * 4 + t * 6)]; },
        tw: function (s) { return vuelo * (2.6 * (1 - s)); } });
    });
    return L;
  }

  // gastos: la cinta subraya el monto
  function subraya(t) {
    var e = io(p(t, 22.0, 23.1)), fuera = io(p(t, 24.35, 24.65));
    if (e <= 0) return [];
    var r = tira(-90 - fuera * 1200, 969, -90 + 1240 * e - fuera * 1200, 969, 50, t, { am: 4, uo: .4, gl: p(t, 22.9, 24.3) * 1.2 - .1, sh: .6 });
    return [r];
  }

  // metas y cierre: el moño, atado al borde de abajo de la tarjeta
  function mono(t) {
    var banda = out(p(t, 24.62, 25.3)), g = out(p(t, 25.3, 26.85));
    var aprieta = t > 26.85 ? Math.exp(-(t - 26.85) * 6) * SIN((t - 26.85) * 22) : 0;
    var q = io(p(t, 29.1, 30.1));
    var cy = lerp(1345, 1050, q), e = lerp(.95, 1.26, q) * (1 - aprieta * .05);
    return C.mono(540, cy, e, g, banda, t, { cola: lerp(1, .82, q), gl: t < 29 ? p(t, 26.9, 28.6) * 1.3 - .15 : p(t, 29.8, 31.4) * 1.3 - .15 });
  }

  // la cinta grande que cruza de borde a borde y arrastra el cambio de tarjeta
  function arrastre(t) {
    var q = p(t, 21.1, 22.0); if (q <= 0 || q >= 1) return [];
    var x = lerp(1180, -2300, io(q));
    var r = tira(x, 1225, x + 2150, 1085, 400, t, { am: 26, uo: .77, fr0: true, fr1: true, N: 240, gl: q * 1.2 - .1 });
    return [r];
  }

  // el render busca varias veces el mismo cuadro: se dibuja una sola (el lienzo conserva lo dibujado)
  var ultimo = null;
  window.lienzoRender = function (t) {
    t = Math.round(t * 240) / 240; if (t === ultimo) return; ultimo = t;
    var L = t < 2.04 ? gancho(t) : t < 2.96 ? gancho(t).concat(regla(t)) : t < 10.45 ? regla(t) : t < 13.1 ? cabo(t) : t < 15.45 ? tiron(t) : t < 21.5 ? reparto(t) : t < 24.6 ? subraya(t) : mono(t);
    if (t >= 15.45 && t < 15.5) L = L.concat(tiron(t));
    if (t >= 24.6 && t < 24.66) L = L.concat(subraya(t));
    L = L.concat(arrastre(t));
    dibujar(L);
  };
  window.lienzoRender(0);
})();
