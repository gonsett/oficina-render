// Macro 3D del rodillo (8,9 – 11,35 s). Autónomo y determinista: window.lienzoRender(t).
(function () {
  var cv = document.getElementById('lienzo');
  if (!cv || !window.THREE) return;
  var T = THREE;
  var R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(1080, 1920, false);
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  var S = new T.Scene();
  var cam = new T.PerspectiveCamera(36, 1080 / 1920, 0.1, 100);

  function lienzo2d(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return x; }
  function mancha(g, x, y, r, col) { var a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, col); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - r, y - r, 2 * r, 2 * r); }

  // Entorno: la ventana del amanecer, para que el metal y el carbono tengan qué reflejar.
  var env = lienzo2d(1024, 512, function (g, w, h) {
    g.fillStyle = '#141112'; g.fillRect(0, 0, w, h);
    var a = g.createLinearGradient(0, 110, 0, 330); a.addColorStop(0, '#5a3430'); a.addColorStop(.55, '#ff9a72'); a.addColorStop(.75, '#fff0dc'); a.addColorStop(1, '#2a1a18');
    g.fillStyle = a; g.fillRect(150, 110, 230, 220); g.fillStyle = '#141112'; g.fillRect(262, 110, 8, 220);
    mancha(g, 740, 90, 150, 'rgba(244,244,242,.75)'); mancha(g, 930, 330, 120, 'rgba(255,59,31,.55)'); mancha(g, 560, 420, 200, 'rgba(120,90,80,.5)');
  });
  env.mapping = T.EquirectangularReflectionMapping;
  var pm = new T.PMREMGenerator(R); S.environment = pm.fromEquirectangular(env).texture;

  // Fondo: la sala a oscuras con la ventana desenfocada.
  S.background = lienzo2d(540, 960, function (g, w, h) {
    g.fillStyle = '#0d0b0c'; g.fillRect(0, 0, w, h);
    g.filter = 'blur(22px)';
    var a = g.createLinearGradient(0, 90, 0, 520); a.addColorStop(0, '#43282a'); a.addColorStop(.6, '#c4715a'); a.addColorStop(.8, '#f4cdb0'); a.addColorStop(1, '#3a2422');
    g.fillStyle = a; g.fillRect(50, 90, 440, 430);
    g.fillStyle = '#1b1213'; g.beginPath(); g.moveTo(50, 470); [[120, 390], [150, 430], [215, 280], [240, 340], [270, 250], [305, 345], [330, 300], [370, 420], [430, 380], [490, 450], [490, 520], [50, 520]].forEach(function (p) { g.lineTo(p[0], p[1]); }); g.fill();
    g.fillStyle = '#0d0b0c'; g.fillRect(264, 80, 14, 460); g.fillRect(40, 250, 460, 10);
    g.filter = 'none';
    var r = 7; function az() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    for (var i = 0; i < 90; i++) { var x = 60 + az() * 420, y = 100 + az() * 400, d = 3 + az() * 9; mancha(g, x, y, d, 'rgba(255,230,210,' + (.15 + az() * .35) + ')'); }
    mancha(g, 270, 900, 420, 'rgba(190,105,80,.28)');
  });

  var carbono = new T.MeshPhysicalMaterial({ color: 0x17181a, roughness: .42, metalness: .35, clearcoat: 1, clearcoatRoughness: .22 });
  var goma = new T.MeshStandardMaterial({ color: 0x121213, roughness: .72, metalness: .05 });
  var acero = new T.MeshStandardMaterial({ color: 0xd9d4cc, roughness: .24, metalness: 1 });
  var grafito = new T.MeshStandardMaterial({ color: 0x55524f, roughness: .33, metalness: 1 });
  var rojo = new T.MeshBasicMaterial({ color: 0xff3b1f, toneMapped: false });

  function malla(geo, mat, padre, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (padre || S).add(m); return m; }
  function tubo(a, b, r, mat, padre) {
    var d = new T.Vector3().subVectors(b, a), m = malla(new T.CylinderGeometry(r, r, d.length(), 128), mat, padre);
    m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
  }
  function V(x, y, z) { return new T.Vector3(x, y, z || 0); }
  function anillo(re, ri, prof, mat, padre, z) {
    var s = new T.Shape(); s.absarc(0, 0, re, 0, Math.PI * 2, false); var h = new T.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(h);
    var g = new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 3, curveSegments: 180 });
    return malla(g, mat, padre, 0, 0, z - prof / 2);
  }
  function engranaje(r, n, prof, mat, hueco, padre, z, ventanas) {
    var s = new T.Shape();
    for (var i = 0; i < n * 4; i++) { var a = i / (n * 4) * Math.PI * 2, q = (i % 4 === 1 || i % 4 === 2) ? r + .045 : r - .012; if (!i) s.moveTo(q, 0); else s.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    if (ventanas) {
      for (var k = 0; k < ventanas; k++) { var a0 = k / ventanas * Math.PI * 2 + .12, a1 = (k + 1) / ventanas * Math.PI * 2 - .12, h = new T.Path(); h.absarc(0, 0, r * .8, a0, a1, false); h.absarc(0, 0, hueco, a1, a0, true); s.holes.push(h); }
    } else { var c = new T.Path(); c.absarc(0, 0, hueco, 0, Math.PI * 2, true); s.holes.push(c); }
    var g = new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelSize: .008, bevelThickness: .01, bevelSegments: 2, curveSegments: 160 });
    return malla(g, mat, padre, 0, 0, z - prof / 2);
  }

  // Rueda trasera
  malla(new T.TorusGeometry(3.05, .15, 28, 200), goma);
  anillo(2.92, 2.52, .2, carbono, S, 0);
  anillo(2.93, 2.885, .26, acero, S, 0);
  anillo(2.545, 2.52, .24, grafito, S, 0);
  var rayos = [];
  for (var c = 0; c < 6; c++) {
    var g = new T.Group(); S.add(g);
    var mr = new T.MeshStandardMaterial({ color: 0xbdb8b0, metalness: 1, roughness: .3, transparent: true, opacity: c ? .16 - c * .018 : .95, depthWrite: !c });
    for (var i = 0; i < 20; i++) { var a = i / 20 * Math.PI * 2, b = a + (i % 2 ? .42 : -.42); tubo(V(Math.cos(b) * .34, Math.sin(b) * .34, i % 2 ? .12 : -.12), V(Math.cos(a) * 2.54, Math.sin(a) * 2.54, 0), .014, mr, g); }
    rayos.push(g);
  }
  var maza = new T.Group(); S.add(maza);
  tubo(V(0, 0, -.5), V(0, 0, .72), .17, grafito); malla(new T.SphereGeometry(.12, 128, 64), acero, S, 0, 0, .72);
  [0.78, .70, .63, .56, .50, .44, .39, .34, .30, .26].forEach(function (r, k) { engranaje(r, Math.round(r * 44), .026, k % 3 === 2 ? grafito : acero, r > .45 ? .17 : .1, maza, .17 + k * .055, r > .45 ? 6 : 0); });

  // Cuadro
  var BB = V(3.35, -.42, 0);
  tubo(V(0, 0, -.34), V(BB.x, BB.y, -.3), .11, carbono);
  tubo(V(0, 0, -.34), V(2.55, 3.1, -.28), .09, carbono);
  tubo(V(BB.x, BB.y, -.3), V(2.5, 3.3, -.28), .17, carbono);
  tubo(V(BB.x, BB.y, -.32), V(6.6, 2.6, -.3), .24, carbono);
  tubo(V(BB.x, BB.y, -.55), V(BB.x, BB.y, .2), .25, carbono);
  // La ruta reflejada en el cuadro: no se corta.
  tubo(V(.15, -.02, -.215), V(3.2, -.41, -.18), .016, rojo);
  tubo(V(3.34, -.2, -.115), V(2.52, 3.15, -.105), .018, rojo);
  tubo(V(3.55, -.25, -.075), V(6.4, 2.38, -.055), .02, rojo);

  // Plato, araña con biela (una sola pieza), tornillos, pedal y cadena
  var negro = new T.MeshPhysicalMaterial({ color: 0x4a4849, roughness: .34, metalness: .85, clearcoat: .6, clearcoatRoughness: .25 });
  var satin = new T.MeshStandardMaterial({ color: 0x9d978f, roughness: .3, metalness: 1 });
  var oscuro = new T.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .5, metalness: .7 });
  var RP = .86, NC = 100;
  var L1 = Math.hypot(BB.x, BB.y + .86 - .46);
  var total = L1 * 2 + Math.PI * (.86 + .46), paso = total / NC;

  function extruir(sh, prof, bisel, mat, padre, z, seg) {
    var g = new T.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: true, bevelSize: bisel, bevelThickness: bisel, bevelOffset: -bisel, bevelSegments: 5, curveSegments: seg || 160 });
    return malla(g, mat, padre, 0, 0, z - prof / 2);
  }
  function circulo(r, horario, cx, cy) { var h = new T.Path(); h.absarc(cx || 0, cy || 0, r, 0, Math.PI * 2, horario); return h; }
  // corona dentada: asiento redondo para el rodillo y punta plana
  function corona(R, n, ri, prof, mat, padre, z, fase) {
    var sh = new T.Shape(), M = n * 24, p = 2 * Math.PI * R / n;
    for (var i = 0; i < M; i++) {
      var u = (i % 24) / 24, d = Math.min(u, 1 - u) * p, q = d < .033 ? R - Math.sqrt(.033 * .033 - d * d) : R + .042 * suave((d - .033) / .016);
      var a = i / M * Math.PI * 2 + fase; if (!i) sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); else sh.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    sh.holes.push(circulo(ri, true));
    return extruir(sh, prof, .004, mat, padre, z);
  }
  function torneado(perfil, mat, padre, x, y, z) {
    var m = malla(new T.LatheGeometry(perfil.map(function (p) { return new T.Vector2(p[0], p[1]); }), 160), mat, padre, x, y, z);
    m.rotation.x = Math.PI / 2; return m;
  }
  function tornillo(padre, x, y, z, r) {
    torneado([[0, -.03], [r, -.03], [r, .012], [r * .9, .026], [r * .62, .03], [r * .55, .018], [0, .018]], satin, padre, x, y, z);
    var h = new T.Shape(); for (var k = 0; k <= 6; k++) { var a = k / 6 * Math.PI * 2 + .3; h[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .42, Math.sin(a) * r * .42); }
    malla(new T.ShapeGeometry(h), oscuro, padre, x, y, z + .0195);
  }

  var plato = new T.Group(); plato.position.copy(BB); S.add(plato);
  var fase = Math.PI / 2 + L1 / RP + .4;
  corona(RP, 50, .715, .024, satin, plato, .3, fase);
  anillo(.805, .70, .012, negro, plato, .318);
  corona(.62, 36, .50, .022, satin, plato, .17, .05);

  // araña y biela: un único contorno afinado, con ventanas curvas entre los brazos
  var ARMS = [0, 1.45, 3.05, 4.62], RT = .775;
  function P(a, r, lado) { return [Math.cos(a) * r - Math.sin(a) * lado, Math.sin(a) * r + Math.cos(a) * lado]; }
  var pieza = new T.Shape(), ini = P(0, .42, -.125);
  pieza.moveTo(ini[0], ini[1]);
  // biela hacia el pedal
  pieza.bezierCurveTo(.66, -.085, .95, -.082, 1.25, -.108);
  pieza.absarc(1.25, 0, .108, -Math.PI / 2, Math.PI / 2, false);
  pieza.bezierCurveTo(.95, .082, .66, .085, .42, .125);
  for (var i = 0; i < 4; i++) {
    var a0 = ARMS[i], a1 = ARMS[(i + 1) % 4] + (i === 3 ? Math.PI * 2 : 0), am = (a0 + a1) / 2;
    var sal = P(a0, .42, i ? .082 : .125), ent = P(a1, .42, i === 3 ? -.125 : -.082);
    if (i) { var t0 = P(a0, RT, .062), c0 = P(a0, .58, .060); pieza.quadraticCurveTo(c0[0], c0[1], sal[0], sal[1]); }
    // las tangentes siguen a la del brazo vecino: sin quiebres que el bisel convierta en pinches
    var antes = i ? P(a0, .58, .060) : [.66, .085], despues = i < 3 ? P(a1, .58, -.060) : [.66, -.085];
    var c1 = [sal[0] + (sal[0] - antes[0]) * 1.1, sal[1] + (sal[1] - antes[1]) * 1.1], c2 = [ent[0] + (ent[0] - despues[0]) * 1.1, ent[1] + (ent[1] - despues[1]) * 1.1];
    pieza.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], ent[0], ent[1]);
    if (i < 3) {
      var e0 = P(a1, .58, -.060), e1 = P(a1, RT - .04, -.066);
      pieza.quadraticCurveTo(e0[0], e0[1], e1[0], e1[1]);
      var k0 = P(a1, RT + .015, -.066), k1 = P(a1, RT + .015, 0), k2 = P(a1, RT + .015, .066), k3 = P(a1, RT - .04, .066);
      pieza.quadraticCurveTo(k0[0], k0[1], k1[0], k1[1]); pieza.quadraticCurveTo(k2[0], k2[1], k3[0], k3[1]);
    }
  }
  extruir(pieza, .085, .03, negro, plato, .43, 128);
  // nervio de la biela y filete rojo de la marca
  var nervio = new T.Shape(); nervio.moveTo(.36, -.038); nervio.lineTo(1.08, -.026); nervio.absarc(1.08, 0, .026, -Math.PI / 2, Math.PI / 2, false); nervio.lineTo(.36, .038); nervio.absarc(.36, 0, .038, Math.PI / 2, Math.PI * 1.5, false);
  extruir(nervio, .02, .009, carbono, plato, .478, 128);
  var filete = new T.Shape(); filete.moveTo(.48, -.007); filete.lineTo(.98, -.005); filete.lineTo(.98, .005); filete.lineTo(.48, .007);
  malla(new T.ShapeGeometry(filete), rojo, plato, 0, 0, .4975);
  // tornillos del plato en la punta de cada brazo (el de la biela queda bajo ella)
  [0, 1, 2, 3].forEach(function (i) {
    var a = ARMS[i], q = P(a, .745, 0);
    torneado([[0, -.075], [.04, -.075], [.04, .07], [0, .07]], grafito, plato, q[0], q[1], .325);
    torneado([[0, -.07], [.034, -.07], [.034, .07], [0, .07]], grafito, plato, Math.cos(a) * .625, Math.sin(a) * .625, .24);
    var puente = new T.Shape(), w = .036, b0 = P(a, .59, -w), b1 = P(a, .755, -w), b2 = P(a, .755, w), b3 = P(a, .59, w);
    puente.moveTo(b0[0], b0[1]); puente.lineTo(b1[0], b1[1]); puente.lineTo(b2[0], b2[1]); puente.lineTo(b3[0], b3[1]);
    extruir(puente, .02, .006, negro, plato, .17);
    if (i) tornillo(plato, q[0], q[1], .49, .044);
  });
  // eje: tapa torneada con bisel y tornillo central
  torneado([[0, -.14], [.13, -.14], [.13, .10], [.0, .10]], grafito, plato, 0, 0, .28);
  torneado([[0, -.02], [.175, -.02], [.175, .02], [.155, .045], [.115, .05], [.105, .036], [.07, .036], [0, .036]], satin, plato, 0, 0, .475);
  tornillo(plato, 0, 0, .515, .068);

  var pedal = new T.Group(); plato.add(pedal); pedal.position.set(1.25, 0, .6);
  tubo(V(0, 0, -.13), V(0, 0, .5), .05, satin, pedal);
  tornillo(plato, 1.25, 0, .505, .062);
  var cuerpo = new T.Shape(); cuerpo.moveTo(-.3, -.08); cuerpo.lineTo(.3, -.08); cuerpo.quadraticCurveTo(.4, 0, .28, .09); cuerpo.lineTo(-.26, .09); cuerpo.quadraticCurveTo(-.4, 0, -.3, -.08);
  malla(new T.ExtrudeGeometry(cuerpo, { depth: .34, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 4, curveSegments: 64 }), carbono, pedal, 0, 0, .14);
  malla(new T.BoxGeometry(.4, .025, .3), satin, pedal, 0, .13, .32);
  malla(new T.BoxGeometry(.42, .018, .02), rojo, pedal, 0, -.02, .515);

  // Cadena: placas exteriores e interiores alternadas, rodillos y pasadores
  var path = [], links = [];
  var p0 = V(0, .46), p1 = V(BB.x, BB.y + .86), p2 = V(BB.x, BB.y - .86), p3 = V(0, -.46);
  function seg(a, b) { var L = a.distanceTo(b); path.push({ L: L, f: function (u) { return a.clone().lerp(b, u); } }); }
  function arco(cx, cy, r, a0, a1) { path.push({ L: Math.abs(a1 - a0) * r, f: function (u) { var a = a0 + (a1 - a0) * u; return V(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }); }
  seg(p0, p1); arco(BB.x, BB.y, .86, Math.PI / 2, -Math.PI / 2); seg(p2, p3); arco(0, 0, .46, -Math.PI / 2, -Math.PI * 1.5);
  total = path.reduce(function (s, p) { return s + p.L; }, 0); paso = total / NC;
  function placa(r, cintura) {
    var h = paso / 2, sh = new T.Shape(), a = .9;
    sh.absarc(h, 0, r, -Math.PI + a, Math.PI - a, false);
    sh.quadraticCurveTo(0, cintura, -h + Math.cos(a) * r, Math.sin(a) * r);
    sh.absarc(-h, 0, r, a, Math.PI * 2 - a, false);
    sh.quadraticCurveTo(0, -cintura, h - Math.cos(a) * r, -Math.sin(a) * r);
    return new T.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelOffset: -.003, bevelSegments: 2, curveSegments: 40 });
  }
  var gExt = placa(.037, .016), gInt = placa(.040, .020);
  var gRod = new T.CylinderGeometry(.031, .031, .036, 128), gPin = new T.CylinderGeometry(.014, .015, .106, 64);
  for (var k = 0; k < NC; k++) {
    var l = new T.Group(); S.add(l); var ext = k % 2 === 0;
    [-1, 1].forEach(function (lado) { malla(ext ? gExt : gInt, ext ? satin : grafito, l, 0, 0, .3 + lado * (ext ? .041 : .025) - .003); });
    malla(gRod, acero, l, -paso / 2, 0, .3).rotation.x = Math.PI / 2;
    malla(gPin, acero, l, -paso / 2, 0, .3).rotation.x = Math.PI / 2;
    links.push(l);
  }
  function punto(s) { s = ((s % total) + total) % total; for (var i = 0; i < path.length; i++) { if (s <= path[i].L) return path[i].f(s / path[i].L); s -= path[i].L; } return path[0].f(0); }

  // Rodillo: volante detrás y base
  var vol = new T.Group(); vol.position.set(-.1, -.15, -1.0); S.add(vol);
  anillo(1.25, .95, .3, grafito, vol, 0); anillo(.95, .3, .12, carbono, vol, 0);
  for (var m = 0; m < 6; m++) { var am = m / 6 * Math.PI * 2; tubo(V(0, 0, .1), V(Math.cos(am) * .97, Math.sin(am) * .97, .1), .07, acero, vol); }
  tubo(V(-.1, -.2, -1.1), V(-1.9, -3.3, -.8), .2, carbono); tubo(V(-.1, -.2, -1.1), V(1.7, -3.3, -.8), .2, carbono);
  var piso = malla(new T.PlaneGeometry(60, 30), new T.MeshStandardMaterial({ color: 0x141110, roughness: .38, metalness: .4 }), S, 0, -3.35, 0); piso.rotation.x = -Math.PI / 2;

  var key = new T.DirectionalLight(0xffc29c, 2.6); key.position.set(-4, 3, 2.5); S.add(key);
  var contra = new T.DirectionalLight(0xfff0e0, 2.2); contra.position.set(5, 2, -3); S.add(contra);
  var borde = new T.PointLight(0xff3b1f, 9, 9); borde.position.set(1.4, -2, 1.6); S.add(borde);
  var barrido = new T.PointLight(0xffe2c4, 14, 7); S.add(barrido);
  S.add(new T.AmbientLight(0x403434, 1.2));
  var frontal = new T.DirectionalLight(0xffd9c2, 1.3); frontal.position.set(3, 1.5, 5); S.add(frontal);

  function mix(a, b, u) { return a + (b - a) * u; }
  function suave(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  window.lienzoRender = function (t) {
    t = Math.max(8.8, Math.min(11.5, t));
    var w = -(t - 8.8) * 9.2;
    rayos.forEach(function (g, i) { g.rotation.z = w + i * .055; });
    var wp = -(t - 8.8) * 5.0;
    plato.rotation.z = wp - .4; pedal.rotation.z = -(wp - .4) + Math.sin(wp) * .18;
    maza.rotation.z = wp * 1.7; vol.rotation.z = w * 1.4;
    links.forEach(function (l, i) { var s = i * paso + (t - 8.8) * 4.3, a = punto(s), b = punto(s - paso); l.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0); l.rotation.z = Math.atan2(a.y - b.y, a.x - b.x); });
    var an = (t - 8.8) * 4.2; barrido.position.set(Math.cos(an) * 2.6, Math.sin(an) * 2.6, 1.1);
    var u;
    if (t < 10.15) {
      u = suave((t - 8.9) / 1.3);
      cam.position.set(mix(-2.5, 1.0, u), mix(1.5, .55, u), mix(5.9, 4.7, u));
      cam.lookAt(mix(.1, .55, u), mix(.35, -.05, u), 0);
    } else {
      u = suave((t - 10.15) / 1.25);
      cam.position.set(mix(5.9, 3.7, u), mix(-1.5, -.35, u), mix(4.6, 5.5, u));
      cam.lookAt(mix(3.5, 3.25, u), mix(-.55, -.35, u), 0);
    }
    R.render(S, cam);
  };
  window.lienzoRender(9);
})();
