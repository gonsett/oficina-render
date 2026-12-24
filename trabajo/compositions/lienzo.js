// Escena 3D de «Todo quieto, menos tú». Todo sale de t (determinista): window.lienzoRender(t).
//   0–13,5 ciudad maqueta · 13,5–21 subida a O Cebreiro · 21–26,5 muro nevado (detrás del teléfono) · 26,5–30,5 medalla · 30,5–36 cierre
(function () {
  var T = THREE, W = 1080, H = 1920;
  var canvas = document.getElementById('lienzo');
  var R = new T.WebGLRenderer({ canvas: canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.setSize(W, H, false);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;

  function azar(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function C(h) { return new T.Color(h).convertSRGBToLinear(); }
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function sm(a, b, t) { var u = cl((t - a) / (b - a)); return u * u * u * (u * (u * 6 - 15) + 10); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function V(x, y, z) { return new T.Vector3(x, y, z); }

  function lienzo2d(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); var tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8; return tx; }
  function rep(tx) { tx.wrapS = tx.wrapT = T.RepeatWrapping; return tx; }
  function mota(g, w, h, n, r, seed, cols) { var a = azar(seed); for (var i = 0; i < n; i++) { g.fillStyle = cols[(a() * cols.length) | 0]; g.beginPath(); g.arc(a() * w, a() * h, r * (.4 + a()), 0, 7); g.fill(); } }

  // ── Geometría fusionada por material (una sola llamada de dibujo por material) ──
  function Lote() { this.p = []; this.n = []; this.u = []; this.c = []; }
  var _v = V(), _n = V(), _nm = new T.Matrix3();
  Lote.prototype.geo = function (g, m, col, uvs) {
    var gg = g.index ? g.toNonIndexed() : g, p = gg.attributes.position, n = gg.attributes.normal, u = gg.attributes.uv;
    _nm.getNormalMatrix(m);
    for (var i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(m); _n.fromBufferAttribute(n, i).applyMatrix3(_nm).normalize();
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      this.u.push(u ? u.getX(i) * (uvs ? uvs[0] : 1) : 0, u ? u.getY(i) * (uvs ? uvs[1] : 1) : 0);
      this.c.push(col.r, col.g, col.b);
    }
  };
  Lote.prototype.quad = function (a, b, c, d, uv, col) {
    var n = V().subVectors(b, a).cross(V().subVectors(d, a)).normalize(), P = [a, b, c, a, c, d], U = [[0, 0], [uv[0], 0], [uv[0], uv[1]], [0, 0], [uv[0], uv[1]], [0, uv[1]]];
    for (var i = 0; i < 6; i++) { this.p.push(P[i].x, P[i].y, P[i].z); this.n.push(n.x, n.y, n.z); this.u.push(U[i][0], U[i][1]); this.c.push(col.r, col.g, col.b); }
  };
  Lote.prototype.mesh = function (mat, padre, sombra) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    var m = new T.Mesh(g, mat); m.castShadow = sombra !== false; m.receiveShadow = true; m.frustumCulled = false; padre.add(m); return m;
  };
  var CAJA = new T.BoxGeometry(1, 1, 1), BLANCO = new T.Color(1, 1, 1);
  function M(x, y, z, sx, sy, sz, rx, ry, rz) { return new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), V(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz)); }
  function std(o) { return new T.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, vertexColors: true }, o)); }
  function liso(hex, o) { return new T.MeshStandardMaterial(Object.assign({ color: C(hex), roughness: .8 }, o || {})); }
  function brillo(r, g, b, o) { var m = new T.MeshBasicMaterial(Object.assign({ fog: false }, o || {})); m.color.setRGB(r, g, b); return m; }

  var suave = lienzo2d(128, 128, function (g) { var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

  // ── La línea roja: cinta con ancho variable, núcleo y halo; la cabeza es un punto con su aro ──
  function Linea3D(pts, padre) {
    var dist = [0]; for (var i = 1; i < pts.length; i++) dist.push(dist[i - 1] + pts[i].distanceTo(pts[i - 1]));
    var pos = [], nor = [], s = [], lado = [], idx = [];
    for (i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      for (var k = -1; k <= 1; k += 2) { pos.push(pts[i].x, pts[i].y, pts[i].z); nor.push(-dz / l, 0, dx / l); s.push(dist[i]); lado.push(k); }
      if (i) { var q = i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); }
    }
    var g = new T.BufferGeometry(); g.setIndex(idx);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('s', new T.Float32BufferAttribute(s, 1)); g.setAttribute('lado', new T.Float32BufferAttribute(lado, 1));
    function mat(halo) {
      return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: halo ? T.AdditiveBlending : T.NormalBlending,
        uniforms: { w: { value: 1 }, head: { value: 0 }, punta: { value: 0 } },
        vertexShader: 'attribute float s;attribute float lado;uniform float w;varying float vS;varying float vL;void main(){vS=s;vL=lado;vec3 p=position+normal*lado*w;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
        fragmentShader: 'uniform float head;uniform float punta;varying float vS;varying float vL;void main(){if(vS>head)discard;float a=abs(vL);' +
          (halo ? 'float f=pow(max(0.,1.-a),2.2);if(punta>0.)f*=smoothstep(0.,punta,head-vS);gl_FragColor=vec4(vec3(1.,.04,.01)*f*.75,f);}' : 'float k=smoothstep(.55,0.,a);vec3 c=vec3(1.25,.045,.012)+vec3(1.3,.45,.25)*k*k;gl_FragColor=vec4(c,smoothstep(1.,.82,a));}') });
    }
    var halo = new T.Mesh(g, mat(true)), nucleo = new T.Mesh(g, mat(false)); halo.renderOrder = 5; nucleo.renderOrder = 6; halo.frustumCulled = nucleo.frustumCulled = false; padre.add(halo, nucleo);
    var punto = new T.Group(); padre.add(punto);
    var bola = new T.Mesh(new T.SphereGeometry(1, 32, 20), brillo(2.6, .12, .03)); var centro = new T.Mesh(new T.SphereGeometry(.42, 20, 12), brillo(3.5, 2.6, 2.2)); centro.position.y = .72;
    var aro = new T.Mesh(new T.TorusGeometry(2.1, .17, 10, 72), brillo(2.2, .1, .03)); aro.rotation.x = Math.PI / 2;
    var luz = new T.Sprite(new T.SpriteMaterial({ map: suave, color: new T.Color(1, .08, .02), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 })); luz.scale.set(8, 8, 1);
    bola.renderOrder = aro.renderOrder = centro.renderOrder = 7; punto.add(bola, centro, aro, luz);
    var total = dist[dist.length - 1];
    function en(d) { d = Math.max(0, Math.min(total, d)); var lo = 0, hi = dist.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (dist[m] < d) lo = m; else hi = m; } return V().lerpVectors(pts[lo], pts[hi], (d - dist[lo]) / ((dist[hi] - dist[lo]) || 1)); }
    return {
      en: en, total: total,
      // La punta flota sobre el piso: su resplandor no se prueba contra el suelo y la cinta se apaga antes de terminar.
      redondo: function (largo) { halo.material.uniforms.punta.value = largo; luz.renderOrder = 8; luz.userData.libre = true; },
      set: function (head, ancho, radio, encima) {
        nucleo.material.uniforms.head.value = halo.material.uniforms.head.value = head; nucleo.material.uniforms.w.value = ancho; halo.material.uniforms.w.value = ancho * 4.5;
        nucleo.visible = halo.visible = head > .01;
        punto.position.copy(en(head)); punto.scale.setScalar(radio);
        [nucleo.material, halo.material, bola.material, centro.material, aro.material, luz.material].forEach(function (m) { m.depthTest = !encima; });
        if (luz.userData.libre) luz.material.depthTest = false;
      }
    };
  }

  // ───────────────────────── CIUDAD MAQUETA ─────────────────────────
  var ciudad = new T.Scene(); ciudad.background = C('#8f9aa4'); ciudad.fog = new T.Fog(C('#a9b3bd'), 200, 1500);
  var hemiC = new T.HemisphereLight(C('#dde8f5'), C('#6b5c4e'), .78); ciudad.add(hemiC);
  var solC = new T.DirectionalLight(C('#fff1df'), .72); solC.castShadow = true; solC.shadow.mapSize.set(4096, 4096); solC.shadow.bias = -.0006; solC.shadow.normalBias = .06; solC.shadow.radius = 4; ciudad.add(solC, solC.target);

  function fachada(tipo) {
    return rep(lienzo2d(256, 256, function (g) {
      g.fillStyle = '#f1ede6'; g.fillRect(0, 0, 256, 256); mota(g, 256, 256, 500, 1.6, 30 + tipo, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.3)']);
      g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, 244, 256, 12); g.fillStyle = '#fff'; g.fillRect(0, 238, 256, 6);
      var x = tipo == 1 ? 58 : 72, w = tipo == 1 ? 140 : 112, y = 46, h = tipo == 2 ? 180 : 150;
      g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x - 6, y - 4, w + 20, h + 14);
      g.fillStyle = '#fbf8f2'; g.fillRect(x - 10, y - 12, w + 20, h + 22);
      g.fillStyle = '#2b343c'; g.fillRect(x, y, w, h);
      var baja = tipo == 0 ? h : tipo == 1 ? h * .72 : h * .9; // persianas bajas
      g.fillStyle = tipo == 2 ? '#5d7568' : '#a89d8d'; g.fillRect(x, y, w, baja);
      for (var k = y + 6; k < y + baja; k += 11) { g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(x, k, w, 3); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, k + 3, w, 2); }
      if (tipo != 0) { g.fillStyle = '#fbf8f2'; g.fillRect(x + w / 2 - 3, y + baja, 6, h - baja); }
      g.fillStyle = '#ffffff'; g.fillRect(x - 18, y + h + 8, w + 36, 10); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 18, y + h + 18, w + 36, 6);
    }));
  }
  var tejaTx = rep(lienzo2d(256, 256, function (g) {
    g.fillStyle = '#e9e2da'; g.fillRect(0, 0, 256, 256); var a = azar(4);
    for (var y = 0; y < 256; y += 32) for (var x = -16; x < 256; x += 32) { var v = 190 + a() * 65 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.beginPath(); g.roundRect(x + (y / 32 % 2) * 16, y, 30, 34, [2, 2, 14, 14]); g.fill(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + (y / 32 % 2) * 16, y, 30, 5); }
    mota(g, 256, 256, 260, 2.4, 9, ['rgba(255,255,255,.55)']);
  }));
  var asfaltoTx = rep(lienzo2d(512, 512, function (g) {
    g.fillStyle = '#8d9196'; g.fillRect(0, 0, 512, 512); mota(g, 512, 512, 5200, 1.7, 12, ['#7b7f85', '#a0a4a9', '#71757b', '#989ca0']);
    g.filter = 'blur(14px)'; mota(g, 512, 512, 18, 44, 13, ['rgba(40,46,56,.14)']); g.filter = 'none';
  })); asfaltoTx.repeat.set(70, 70);
  var veredaTx = rep(lienzo2d(256, 256, function (g) {
    g.fillStyle = '#eeeae3'; g.fillRect(0, 0, 256, 256); mota(g, 256, 256, 900, 1.4, 21, ['#d9d4cc', '#f8f5ef', '#cfcac2']);
    g.strokeStyle = 'rgba(70,60,50,.35)'; g.lineWidth = 3; for (var k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
  }));

  var suelo = new T.Mesh(new T.PlaneGeometry(1400, 1400), liso('#777c83', { map: asfaltoTx, roughness: .42, metalness: .12 })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; ciudad.add(suelo);

  var fach = [new Lote(), new Lote(), new Lote()], techos = new Lote(), plano = new Lote(), veredas = new Lote(), detalle = new Lote(), ventanaL = new Lote(), sombras = new Lote(), pintura = new Lote();
  var rc = azar(2026);
  var MUROS = ['#e3c9a0', '#d58e6c', '#efe3cf', '#a9bca6', '#93abc2', '#e0b36a', '#c97a62', '#d9d3c8', '#b9a48e'].map(C);
  var TEJAS = ['#b4553a', '#a3452f', '#c26a44', '#8c4a3a', '#566270', '#b86040'].map(C);

  function prisma(x0, x1, z0, z1, h, col, f) {
    var y = .2, lo = fach[f], wx = (x1 - x0) / 3.1, wz = (z1 - z0) / 3.1, vh = h / 3.05;
    var rx = Math.max(1, Math.round(wx)), rz = Math.max(1, Math.round(wz)), rv = Math.max(1, Math.round(vh));
    lo.quad(V(x0, y, z1), V(x1, y, z1), V(x1, y + h, z1), V(x0, y + h, z1), [rx, rv], col);
    lo.quad(V(x1, y, z0), V(x0, y, z0), V(x0, y + h, z0), V(x1, y + h, z0), [rx, rv], col);
    lo.quad(V(x1, y, z1), V(x1, y, z0), V(x1, y + h, z0), V(x1, y + h, z1), [rz, rv], col);
    lo.quad(V(x0, y, z0), V(x0, y, z1), V(x0, y + h, z1), V(x0, y + h, z0), [rz, rv], col);
  }
  function edificio(x0, x1, z0, z1, h) {
    var col = MUROS[rc() * MUROS.length | 0], f = rc() * 3 | 0, y = .2 + h, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    prisma(x0, x1, z0, z1, h, col, f);
    detalle.geo(CAJA, M(cx, y, cz, w + .5, .35, d + .5), C('#f1ebe0'));
    detalle.geo(CAJA, M(cx, .7, cz, w + .12, 1, d + .12), C('#6d645c'));
    if (rc() < .62) { // tejado a dos aguas
      var alto = 1.6 + rc() * 1.4, tc = TEJAS[rc() * TEJAS.length | 0], e = .45, a = V(x0 - e, y + .15, z0 - e), b = V(x1 + e, y + .15, z0 - e), c = V(x1 + e, y + .15, z1 + e), dd = V(x0 - e, y + .15, z1 + e);
      if (w > d) { var r0 = V(x0 - e, y + alto, cz), r1 = V(x1 + e, y + alto, cz); techos.quad(dd, c, r1, r0, [w / 4, d / 7], tc); techos.quad(b, a, r0, r1, [w / 4, d / 7], tc); tapa(a, dd, r0, col); tapa(c, b, r1, col); }
      else { var s0 = V(cx, y + alto, z0 - e), s1 = V(cx, y + alto, z1 + e); techos.quad(a, dd, s1, s0, [d / 4, w / 7], tc); techos.quad(c, b, s0, s1, [d / 4, w / 7], tc); tapa(dd, c, s1, col); tapa(b, a, s0, col); }
      var hx = x0 + 1.5 + rc() * (w - 3), hz = z0 + 1.5 + rc() * (d - 3);
      detalle.geo(CAJA, M(hx, y + alto * .7 + .4, hz, .9, 1.8, .9), C('#9c6150')); detalle.geo(CAJA, M(hx, y + alto * .7 + 1.4, hz, 1.15, .22, 1.15), C('#dfe5ec'));
    } else {
      plano.geo(CAJA, M(cx, y + .25, cz, w - .7, .12, d - .7), C(rc() < .5 ? '#c3c6ca' : '#a9a29a'), [w / 5, d / 5]);
      [[cx, z0 + .2, w, .4], [cx, z1 - .2, w, .4], [x0 + .2, cz, .4, d], [x1 - .2, cz, .4, d]].forEach(function (q) { detalle.geo(CAJA, M(q[0], y + .55, q[1], q[2], .8, q[3]), col); detalle.geo(CAJA, M(q[0], y + 1, q[1], q[2] + .14, .16, q[3] + .14), C('#eef1f4')); });
      for (var k = 0, n = 1 + rc() * 4 | 0; k < n; k++) detalle.geo(CAJA, M(x0 + 1.4 + rc() * (w - 2.8), y + .8, z0 + 1.4 + rc() * (d - 2.8), 1 + rc() * 1.3, .9, .9 + rc()), C(rc() < .5 ? '#d4d6d8' : '#6f7780'));
      if (rc() < .25) { var tx = cx + (rc() - .5) * (w - 4), tz = cz + (rc() - .5) * (d - 4); detalle.geo(new T.CylinderGeometry(1.2, 1.2, 1.8, 14), M(tx, y + 2, tz), C('#8a6a52')); detalle.geo(new T.ConeGeometry(1.35, .8, 14), M(tx, y + 3.3, tz), C('#dfe5ec')); }
    }
    sombras.quad(V(x0 - 1.1, .215, z1 + 1.1), V(x1 + 1.1, .215, z1 + 1.1), V(x1 + 1.1, .215, z0 - 1.1), V(x0 - 1.1, .215, z0 - 1.1), [1, 1], BLANCO);
  }
  function tapa(a, b, c, col) { var n = V().subVectors(b, a).cross(V().subVectors(c, a)).normalize(); [a, b, c].forEach(function (p) { detalle.p.push(p.x, p.y, p.z); detalle.n.push(n.x, n.y, n.z); detalle.u.push(0, 0); detalle.c.push(col.r, col.g, col.b); }); }

  // Manzanas entre calles. Avenida en x=0 (media calzada 6 + vereda 4); transversales cada 60 m (z = 60k+30).
  var xs = []; for (var x = -280; x <= 280; x += 40) xs.push(x);
  function hw(x) { return x === 0 ? { calle: 6, total: 10 } : { calle: 4, total: 6 }; }
  for (var i = 0; i < xs.length - 1; i++) for (var zc = -570; zc < 330; zc += 60) {
    var bx0 = xs[i] + hw(xs[i]).total, bx1 = xs[i + 1] - hw(xs[i + 1]).total, bz0 = zc + 6, bz1 = zc + 54;
    var vx0 = xs[i] + hw(xs[i]).calle, vx1 = xs[i + 1] - hw(xs[i + 1]).calle;
    veredas.geo(CAJA, M((vx0 + vx1) / 2, .1, (bz0 + bz1) / 2, vx1 - vx0, .2, bz1 - bz0 + 4), C('#cfc9bf'), [(vx1 - vx0) / 6, (bz1 - bz0 + 4) / 6]);
    var ancho = (bx1 - bx0) / 2, nz = 4, prof = (bz1 - bz0) / nz;
    for (var cx = 0; cx < 2; cx++) for (var cz = 0; cz < nz; cz++) {
      var h = 6 + Math.floor(rc() * 3) * 3 + rc() * 1.2; if (rc() < .08) h += 5;
      var aveni = (xs[i] === 0 && cx === 0) || (xs[i + 1] === 0 && cx === 1); if (aveni && bz0 < 40 && bz1 > -80) h = 7.5 + rc() * 4;
      edificio(bx0 + cx * ancho + .15, bx0 + (cx + 1) * ancho - .15, bz0 + cz * prof + .15, bz0 + (cz + 1) * prof - .15, h);
    }
  }
  // Marcas viales
  for (var z = -560; z < 320; z += 7) if (Math.abs(((z - 30) % 60 + 60) % 60 - 30) < 21) pintura.geo(CAJA, M(0, .02, z, .22, .02, 3.4), C('#e9e6dc'));
  for (z = -510; z < 300; z += 60) [-9, 9].forEach(function (o) { for (var k = -5; k <= 5; k += 1.45) pintura.geo(CAJA, M(k, .025, z + o * .93, .75, .02, 2.8), C('#e4e2da')); });

  [0, 1, 2].forEach(function (f) { fach[f].mesh(std({ map: fachada(f) }), ciudad); });
  techos.mesh(std({ map: tejaTx, roughness: .78 }), ciudad); plano.mesh(std({}), ciudad); detalle.mesh(std({ side: T.DoubleSide }), ciudad);
  veredas.mesh(std({ map: veredaTx }), ciudad, false); pintura.mesh(std({ roughness: .6 }), ciudad, false);
  var contacto = lienzo2d(128, 128, function (g) { g.filter = 'blur(9px)'; g.fillStyle = 'rgba(20,18,22,.62)'; g.fillRect(14, 14, 100, 100); });
  sombras.mesh(new T.MeshBasicMaterial({ map: contacto, transparent: true, depthWrite: false }), ciudad, false).receiveShadow = false;

  // Balcones con guirnaldas apagadas sobre la avenida
  var balc = new Lote(), ra = azar(51), focos = ['#7a1f1c', '#1f5c3a', '#8a6a22', '#244a73'].map(C);
  [-1, 1].forEach(function (lado) {
    for (var bz = -72; bz < 30; bz += 6) {
      if (Math.abs(bz + 30) < 9) continue;
      var x = lado * 10.0;
      [3.3, 6.35].forEach(function (y, piso) {
        if (ra() < .3 && piso) return;
        balc.geo(CAJA, M(x - lado * .75, y, bz + 2.8, 1.5, .2, 3.8), C('#ece5d8'));
        balc.geo(CAJA, M(x - lado * 1.45, y + 1.05, bz + 2.8, .09, .09, 3.8), C('#2a2d31'));
        for (var k = .95; k <= 4.7; k += .38) balc.geo(CAJA, M(x - lado * 1.45, y + .55, bz + k, .06, 1, .06), C('#2a2d31'));
        var pts = [], n = 3; for (var j = 0; j <= n * 8; j++) { var u = j / (n * 8); pts.push(V(x - lado * 1.56, y + 1.05 - Math.abs(Math.sin(u * n * Math.PI)) * .55, bz + .9 + u * 3.8)); }
        balc.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, .055, 5), M(0, 0, 0), C('#1f3326'));
        for (j = 2; j < pts.length; j += 3) balc.geo(new T.SphereGeometry(.14, 8, 6), M(pts[j].x, pts[j].y - .14, pts[j].z, 1, 1.35, 1), focos[(j + piso) % 4]);
      });
    }
  });
  balc.mesh(std({ roughness: .35, metalness: .25 }), ciudad);

  // La ventana de anoche, todavía prendida (y alguna más lejos)
  var cortina = lienzo2d(128, 160, function (g) { var gr = g.createRadialGradient(64, 90, 8, 64, 90, 110); gr.addColorStop(0, '#fff0c4'); gr.addColorStop(1, '#e08a2c'); g.fillStyle = gr; g.fillRect(0, 0, 128, 160); g.fillStyle = 'rgba(120,40,10,.45)'; g.fillRect(0, 0, 26, 160); g.fillRect(102, 0, 26, 160); g.fillStyle = '#4a2c18'; g.fillRect(61, 0, 6, 160); g.fillRect(0, 70, 128, 6); });
  var matVentana = new T.MeshBasicMaterial({ map: cortina }); matVentana.color.setRGB(1.75, 1.55, 1.3);
  [[-9.93, 4.7, -11, 1], [9.93, 4.6, -40, -1], [-9.93, 7.6, -47, 1]].forEach(function (p) {
    var m = new T.Mesh(new T.PlaneGeometry(1.7, 2.1), matVentana); m.position.set(p[0], p[1], p[2]); m.rotation.y = p[3] * Math.PI / 2; ciudad.add(m);
    var s = new T.Sprite(new T.SpriteMaterial({ map: suave, color: new T.Color(1, .55, .2), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: .5 })); s.position.set(p[0] + p[3] * .6, p[1], p[2]); s.scale.set(5, 5, 1); ciudad.add(s);
  });

  // Autos quietos con escarcha
  var escarchaTx = lienzo2d(256, 256, function (g) { mota(g, 256, 256, 2600, 2.2, 71, ['rgba(255,255,255,.75)', 'rgba(230,242,255,.45)']); mota(g, 256, 256, 60, 16, 72, ['rgba(240,248,255,.25)']); });
  function auto(x, z, hex, giro) {
    var g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = giro || 0; ciudad.add(g);
    function perfil(pts, ancho, mat, b) {
      var s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.quadraticCurveTo(pts[i][0], pts[i][1], pts[i][2], pts[i][3]);
      var e = new T.ExtrudeGeometry(s, { depth: ancho - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 14 }); e.translate(0, 0, -(ancho - 2 * b) / 2); e.rotateY(Math.PI / 2);
      var m = new T.Mesh(e, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m;
    }
    var pintura = liso(hex, { roughness: .28, metalness: .45 }), vidrio = liso('#1c2933', { roughness: .08, metalness: .7 });
    perfil([[-2.3, .45], [-2.42, .5, -2.4, .95], [-2.38, 1.2, -1.9, 1.25], [0, 1.4, 1.2, 1.22], [2.3, 1.1, 2.4, .8], [2.45, .45, 2.2, .4], [0, .35, -2.3, .45]], 2.25, pintura, .2);
    perfil([[-1.55, 1.2], [-1.2, 1.95, -.65, 2.02], [0, 2.1, .45, 1.98], [.9, 1.8, 1.45, 1.2], [0, 1.2, -1.55, 1.2]], 1.95, vidrio, .12);
    var techo = perfil([[-1, 1.98], [-.4, 2.16, .35, 2.02], [0, 1.98, -1, 1.98]], 1.7, pintura, .05);
    var esc = new T.MeshStandardMaterial({ map: escarchaTx, transparent: true, roughness: .5, depthWrite: false });
    [[0, 2.2, .3, 1.75, 1.45, 0], [0, 1.66, -1.2, 1.72, 1.05, .68], [0, 1.47, -1.95, 2, .85, .1], [0, 1.4, 2.05, 2, .6, -.08]].forEach(function (p) { var m = new T.Mesh(new T.PlaneGeometry(p[3], p[4]), esc); m.position.set(p[0], p[1], p[2]); m.rotation.x = -Math.PI / 2 + p[5]; g.add(m); });
    [[-1.1, -1.55], [1.1, -1.55], [-1.1, 1.55], [1.1, 1.55]].forEach(function (p) {
      var r = new T.Mesh(new T.CylinderGeometry(.47, .47, .34, 24), liso('#15161a', { roughness: .7 })); r.rotation.z = Math.PI / 2; r.position.set(p[0] * .97, .47, p[1]); r.castShadow = true; g.add(r);
      var ll = new T.Mesh(new T.CylinderGeometry(.24, .24, .37, 18), liso('#c4c9cf', { roughness: .25, metalness: .8 })); ll.rotation.z = Math.PI / 2; ll.position.copy(r.position); g.add(ll);
    });
    [[-.72, -2.4, '#e8edf2'], [.72, -2.4, '#e8edf2'], [-.72, 2.42, '#8e1d17'], [.72, 2.42, '#8e1d17']].forEach(function (p) { var f = new T.Mesh(CAJA, liso(p[2], { roughness: .15, metalness: .3 })); f.scale.set(.48, .2, .12); f.position.set(p[0], .95, p[1]); g.add(f); });
  }
  auto(4.55, -4.2, '#2f5d7c'); auto(-4.6, -15, '#d9d4c9'); auto(4.6, -47, '#8a2f2a'); auto(-4.6, -58, '#3d4a45'); auto(4.6, 17, '#c9a24e'); auto(-4.6, 19, '#4a525c'); auto(36.5, -40, '#b8bcc0'); auto(-43, 8, '#7b3b30');

  // Bolsa de papel de regalo en la vereda
  var bolsa = new T.Group(); bolsa.position.set(-6.8, .2, 1.6); bolsa.rotation.y = .45; bolsa.scale.setScalar(1.55); ciudad.add(bolsa);
  var papelTx = lienzo2d(256, 320, function (g) {
    g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#b3362a'; for (var k = -320; k < 320; k += 56) { g.beginPath(); g.moveTo(k, 320); g.lineTo(k + 22, 320); g.lineTo(k + 342, 0); g.lineTo(k + 320, 0); g.fill(); }
    g.fillStyle = '#1f5c3a'; g.fillRect(108, 0, 40, 320); g.fillStyle = '#e6c56a'; g.fillRect(114, 0, 5, 320); g.fillRect(137, 0, 5, 320);
  });
  var cuerpo = new T.Mesh(new T.BoxGeometry(1.5, 1.8, .85, 1, 1, 1), liso('#ffffff', { map: papelTx, roughness: .6 })); cuerpo.position.y = .9; cuerpo.castShadow = cuerpo.receiveShadow = true; bolsa.add(cuerpo);
  [-.3, .3].forEach(function (z) { var a = new T.Mesh(new T.TorusGeometry(.4, .045, 8, 32, Math.PI), liso('#8c2a20')); a.position.set(0, 1.8, z); a.castShadow = true; bolsa.add(a); });
  var rp = azar(81);
  for (var k = 0; k < 7; k++) { var tis = new T.Mesh(new T.ConeGeometry(.24 + rp() * .14, .5 + rp() * .35, 4), liso(k % 2 ? '#f4f4f2' : '#e8b9ae', { flatShading: true })); tis.position.set(-.55 + k * .18, 1.85 + rp() * .1, (rp() - .5) * .4); tis.rotation.set((rp() - .5) * .7, rp() * 3, (rp() - .5) * .8); tis.castShadow = true; bolsa.add(tis); }
  var caja = new T.Mesh(CAJA, liso('#24573c', { roughness: .45 })); caja.scale.set(1, .55, .8); caja.position.set(1.35, .28, .35); caja.rotation.y = -.5; caja.castShadow = true; bolsa.add(caja);
  [[1.02, .57, .14], [.14, .57, .82]].forEach(function (s) { var m = new T.Mesh(CAJA, liso('#d8b25a', { roughness: .3, metalness: .5 })); m.scale.set(s[0], s[1], s[2]); m.position.copy(caja.position); m.position.y += .005; m.rotation.y = -.5; bolsa.add(m); });

  // Árboles pelados
  function arbol(semilla, grosor) {
    var r = azar(semilla), lo = new Lote();
    function rama(p, dir, largo, rad, niv) {
      var fin = p.clone().addScaledVector(dir, largo), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
      var g = new T.CylinderGeometry(rad * .68, rad, largo, niv > 2 ? 7 : 5, 1, true);
      lo.geo(g, new T.Matrix4().compose(p.clone().lerp(fin, .5), q, V(1, 1, 1)), BLANCO, [2, largo]);
      if (niv <= 0) return;
      for (var k = 0, n = niv > 2 ? 3 : 2 + (r() * 2 | 0); k < n; k++) {
        var d = dir.clone().add(V((r() - .5) * 1.7, r() * .5 - .05, (r() - .5) * 1.7)).normalize();
        rama(k ? p.clone().lerp(fin, .65 + r() * .35) : fin, d, largo * (.66 + r() * .18), rad * .6, niv - 1);
      }
    }
    rama(V(0, 0, 0), V(0, 1, 0), 2.6, grosor, 4); return lo;
  }
  var arbolC = arbol(5, .3).mesh(liso('#4b3d33', { vertexColors: true }), new T.Group()).geometry;
  var puestos = []; var rarb = azar(61);
  for (z = -200; z < 90; z += 11) [-8.3, 8.3].forEach(function (x) { if (Math.abs(((z - 30) % 60 + 60) % 60 - 30) < 20 && !(z > -9 && z < 9 && x < 0) && rarb() < .8) puestos.push([x, z + rarb() * 2]); });
  var inst = new T.InstancedMesh(arbolC, liso('#57483b', { vertexColors: true }), puestos.length); inst.castShadow = true; inst.frustumCulled = false;
  puestos.forEach(function (p, i) { inst.setMatrixAt(i, M(p[0], .2, p[1], .72, .72, .72, 0, rarb() * 6, 0)); }); ciudad.add(inst);

  // Faroles y semáforos (cambian solos para nadie)
  var hierro = liso('#23262b', { roughness: .4, metalness: .6 });
  function poste(x, z, h) { var m = new T.Mesh(new T.CylinderGeometry(.1, .16, h, 10), hierro); m.position.set(x, h / 2, z); m.castShadow = true; ciudad.add(m); return m; }
  for (z = -110; z < 60; z += 24) [-6.7, 6.7].forEach(function (x) { poste(x, z + 9, 4.6); var f = new T.Mesh(new T.CylinderGeometry(.32, .22, .55, 8), liso('#cfd8de', { roughness: .1, metalness: .4 })); f.position.set(x, 4.85, z + 9); ciudad.add(f); var t = new T.Mesh(new T.ConeGeometry(.45, .28, 8), hierro); t.position.set(x, 5.25, z + 9); ciudad.add(t); });
  var semaforos = [];
  [[-6.6, -22.6], [6.6, -37.4], [6.6, -22.6], [-6.6, 37.4], [-6.6, -82.6]].forEach(function (p, i) {
    poste(p[0], p[1], 4.4); var c = new T.Mesh(CAJA, hierro); c.scale.set(.62, 1.7, .55); c.position.set(p[0], 5.1, p[1]); c.castShadow = true; ciudad.add(c);
    var luces = [[5, .12, .06], [3.4, 2, .1], [.1, 3.6, 1.1]].map(function (col, k) {
      var m = brillo(col[0] * .03, col[1] * .03, col[2] * .03), e = new T.Mesh(new T.SphereGeometry(.19, 14, 10), m); e.position.set(p[0], 5.62 - k * .52, p[1] + .29); ciudad.add(e);
      var e2 = new T.Mesh(e.geometry, m); e2.position.set(p[0], 6.02, p[1] + .2 - k * .2); e2.scale.setScalar(.6); ciudad.add(e2); return { m: m, c: col };
    });
    semaforos.push({ l: luces, fase: i * 1.7 });
  });

  // Recorrido
  function recorrido(v, r, y) {
    var out = [], cur = V(v[0][0], y, v[0][1]);
    function recta(b) { var n = Math.max(1, Math.ceil(cur.distanceTo(b) / 1.2)), a = cur.clone(); for (var i = 0; i < n; i++) out.push(a.clone().lerp(b, i / n)); cur = b.clone(); }
    for (var i = 1; i < v.length - 1; i++) {
      var p = V(v[i][0], y, v[i][1]), a = V(v[i - 1][0], y, v[i - 1][1]), c = V(v[i + 1][0], y, v[i + 1][1]);
      var i0 = p.clone().addScaledVector(a.sub(p).normalize(), r), i1 = p.clone().addScaledVector(c.sub(p).normalize(), r);
      recta(i0); var cu = new T.QuadraticBezierCurve3(i0, p, i1); for (var k = 0; k < 10; k++) out.push(cu.getPoint(k / 10)); cur = i1.clone();
    }
    recta(V(v[v.length - 1][0], y, v[v.length - 1][1])); out.push(cur.clone()); return out;
  }
  var lineaC = Linea3D(recorrido([[0, 0], [0, -90], [-80, -90], [-80, -210], [80, -210], [80, 90], [0, 90], [0, 0], [0, -400]], 7, .42), ciudad); lineaC.redondo(2.8);
  var SVUELTA = lineaC.en(0) && (function () { var mejor = 0, md = 1e9; for (var s = 700; s < 1100; s += .5) { var p = lineaC.en(s), d = Math.hypot(p.x, p.z); if (d < md) { md = d; mejor = s; } } return mejor; })();
  var S75 = 9 * (7.5 - 1.2 - .4);
  function cabeza(t) {
    if (t < 1.2) return 0;
    if (t < 2.0) { var u = t - 1.2; return 9 * u * u / 1.6; }
    if (t < 7.5) return 9 * (t - 1.6);
    if (t < 12.5) { var v = (t - 7.5) / 5, v2 = v * v, v3 = v2 * v; return (2 * v3 - 3 * v2 + 1) * S75 + (v3 - 2 * v2 + v) * 9 * 5 + (-2 * v3 + 3 * v2) * SVUELTA + (v3 - v2) * 48 * 5; }
    return SVUELTA + 48 * (t - 12.5);
  }

  var camC = new T.PerspectiveCamera(35, W / H, 4, 2200);
  function verCiudad(t) {
    var u = sm(2.0, 7.5, t), s = cabeza(t);
    var sig = t < 2 ? 0 : (s - cabeza(2)) * sm(2, 4.2, t) * .92 + 2.4 * sm(2, 4, t);
    var tx = 0, tz = -4 - sig, D = lerp(70, 64, u), pit = lerp(46, 41, u), yaw = lerp(0, -5, u);
    var o = sm(6.7, 9.0, t);
    tx = lerp(tx, 0, o); tz = lerp(tz, -26, o); D = lerp(D, 805, o); pit = lerp(pit, 64, o); yaw = lerp(yaw, 12, o) + sm(9.5, 12.8, t) * 6;
    var f = sm(12.35, 13.7, t);
    var tip = lineaC.en(s);
    tx = lerp(tx, 0, f); tz = lerp(tz, tip.z + 6, f); D = lerp(D, 120, f); pit = lerp(pit, 56, f); yaw = lerp(yaw, 0, f);
    var p = pit * Math.PI / 180, y = yaw * Math.PI / 180;
    camC.position.set(tx + D * Math.sin(y) * Math.cos(p), D * Math.sin(p), tz + D * Math.cos(y) * Math.cos(p)); camC.lookAt(tx, 0, tz);
    ciudad.fog.near = D * 1.05; ciudad.fog.far = D * 3.4;
    var lado = Math.max(48, D * .55);
    solC.position.set(tx - 90, 170, tz + 60); solC.target.position.set(tx, 0, tz - 10); solC.target.updateMatrixWorld();
    var sc = solC.shadow.camera; sc.left = sc.bottom = -lado; sc.right = sc.top = lado; sc.near = 10; sc.far = 600; sc.updateProjectionMatrix();
    var ancho = Math.max(.34, D * .0031), radio = Math.max(.72, D * .0067);
    lineaC.set(s, ancho, t < 1.2 ? .78 : radio, o > .35);
    semaforos.forEach(function (sf) { var c = ((t + sf.fase) % 6.2) / 6.2, on = c < .45 ? 2 : c < .57 ? 1 : 0; if (t < 2) on = 0; sf.l.forEach(function (l, k) { var v = k === on ? .75 : .035; l.m.color.setRGB(l.c[0] * v, l.c[1] * v, l.c[2] * v); }); });
    return { esc: ciudad, cam: camC, focoY: lerp(.46, .5, o), nitido: lerp(.15, .2, o), rampa: .3, desenfoque: lerp(21, 13, o) * (1 - sm(12.4, 13.1, t)), base: 0, blanco: sm(12.7, 13.48, t), bloom: .8, sat: 1.12 };
  }

  // ───────────────────────── O CEBREIRO ─────────────────────────
  var monte = new T.Scene(); monte.fog = new T.FogExp2(C('#9eabbd'), .0105);
  monte.add(new T.HemisphereLight(C('#bfd1ee'), C('#5a5660'), .66));
  var solM = new T.DirectionalLight(C('#ffe6c8'), .55); solM.castShadow = true; solM.shadow.mapSize.set(4096, 4096); solM.shadow.bias = -.0005; solM.shadow.normalBias = .05; solM.shadow.radius = 4; monte.add(solM, solM.target);
  var cielo = new T.Mesh(new T.SphereGeometry(900, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
      'void main(){vec3 d=normalize(p);float y=clamp(d.y,0.,1.);vec3 c=mix(vec3(.36,.42,.52),vec3(.028,.04,.072),smoothstep(0.,.34,y));vec2 q=vec2(atan(d.x,-d.z)*3.,d.y*11.);float nb=n(q)*.55+n(q*2.3)*.3+n(q*5.)*.15;c+=smoothstep(.45,.85,nb)*.075*(1.-y);c+=vec3(.16,.09,.04)*exp(-abs(d.y-.02)*16.)*exp(-pow(d.x-.25,2.)*5.);gl_FragColor=vec4(c,1.);}' }));
  monte.add(cielo);

  function ruido(x, z) { function h(i, j) { var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); } var i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz); return lerp(lerp(h(i, j), h(i + 1, j), fx), lerp(h(i, j + 1), h(i + 1, j + 1), fx), fz); }
  function px(z) { return 4.6 * Math.sin(z * .06) + 1.7 * Math.sin(z * .139); }
  function alto(x, z) {
    var d = x - px(z), base = -z * .115, lejos = cl((Math.abs(d) - 5) / 16);
    var lomas = (ruido(x * .06, z * .06) - .4) * 6 + (ruido(x * .17, z * .17) - .5) * 1.6;
    var h = base + lomas * lejos + (ruido(x * .5, z * .5) - .5) * .14;
    if (d > 9) h -= Math.pow(cl((d - 9) / 50), 1.3) * 16; // el valle a la derecha
    if (d < -12) h += cl((-d - 12) / 30) * 7;
    return h;
  }
  var nieveTx = rep(lienzo2d(512, 512, function (g) { g.fillStyle = '#eef0f4'; g.fillRect(0, 0, 512, 512); mota(g, 512, 512, 5000, 1.6, 91, ['#ffffff', '#dde2ea', '#f8f9fc', '#d2d8e2']); mota(g, 512, 512, 90, 14, 92, ['rgba(150,165,190,.12)', 'rgba(255,255,255,.2)']); }));
  function terreno() {
    var g = new T.PlaneGeometry(220, 300, 330, 450); g.rotateX(-Math.PI / 2); g.translate(0, 0, -110);
    var p = g.attributes.position, col = [], uv = g.attributes.uv, nieve = C('#d9e0ea'), sendero = C('#9b9fa8'), pasto = C('#6c6250'), c = new T.Color();
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), z = p.getZ(i), d = Math.abs(x - px(z));
      p.setY(i, alto(x, z) - (d < 1.7 ? .09 * cl((1.7 - d) / .6) : 0));
      c.copy(nieve).lerp(sendero, cl((1.9 - d) / .8) * (.65 + ruido(x * 2, z * 2) * .35));
      var m = cl((ruido(x * .23 + 7, z * .23) - .66) * 6) * cl((d - 4) / 4); c.lerp(pasto, m * .85);
      col.push(c.r, c.g, c.b); uv.setXY(i, x / 9, z / 9);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    var m2 = new T.Mesh(g, std({ map: nieveTx, roughness: .78 })); m2.receiveShadow = true; monte.add(m2);
  }
  terreno();
  // pisadas alternadas en el sendero
  var pis = new T.InstancedMesh(new T.CircleGeometry(.5, 14), liso('#6e7482', { roughness: 1, transparent: true, opacity: .75 }), 300); pis.frustumCulled = false;
  for (i = 0; i < 300; i++) { var zz = 30 - i * .62, lad = (i % 2 ? .3 : -.3) - .72, xx = px(zz) + lad, dx = (px(zz - .5) - px(zz + .5)); pis.setMatrixAt(i, M(xx, alto(xx, zz) - .05, zz, .24, .46, 1, -Math.PI / 2, -Math.atan(dx), 0)); }
  monte.add(pis);

  var piedraTx = rep(lienzo2d(512, 512, function (g) {
    g.fillStyle = '#4e4a46'; g.fillRect(0, 0, 512, 512); var a = azar(101);
    for (var y = 0; y < 512; y += 46) for (var x = -30 + (y % 92 ? 20 : 0); x < 512;) { var w = 40 + a() * 56, v = 120 + a() * 70 | 0; g.fillStyle = 'rgb(' + (v + 6) + ',' + v + ',' + (v - 8) + ')'; g.beginPath(); g.roundRect(x + 2, y + 3 + a() * 5, w - 6, 36 + a() * 6, 13); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 12, y + 8, w - 26, 4); x += w; }
    mota(g, 512, 512, 2600, 2, 102, ['rgba(0,0,0,.18)', 'rgba(255,255,255,.14)', 'rgba(90,100,60,.2)']);
  }));
  var pajaTx = rep(lienzo2d(512, 512, function (g) {
    g.fillStyle = '#7d6338'; g.fillRect(0, 0, 512, 512); var a = azar(111);
    for (var i = 0; i < 5200; i++) { var x = a() * 512, y = a() * 512, l = 18 + a() * 40; g.strokeStyle = ['#a98d52', '#5c4626', '#bda368', '#8d7241', '#4d3b21'][a() * 5 | 0]; g.lineWidth = 1.2 + a() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (a() - .5) * 8, y + l); g.stroke(); }
    for (var k = 60; k < 512; k += 92) { g.fillStyle = 'rgba(30,20,8,.35)'; g.fillRect(0, k, 512, 7); }
  }));
  var matPiedra = liso('#ffffff', { map: piedraTx, roughness: .95 }), matPaja = liso('#ffffff', { map: pajaTx, roughness: 1 }), matNieve = liso('#dfe5ef', { roughness: .72, map: nieveTx });
  var matMadera = liso('#3a281c', { roughness: .9 });
  var ventanaCalida = new T.MeshBasicMaterial({ map: cortina }); ventanaCalida.color.setRGB(2.1, 1.7, 1.2);

  // Palloza: muro de piedra redondeado, techo cónico de paja con nieve encima
  function palloza(padre, x, z, y, r, giro, semilla, humo) {
    var g = new T.Group(); g.position.set(x, y, z); g.rotation.y = giro; padre.add(g);
    var rr = azar(semilla), sx = 1.25;
    function malla(geo, mat) { var m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
    var muroT = piedraTx.clone(); muroT.needsUpdate = true; muroT.repeat.set(4, 1);
    var muro = malla(new T.CylinderGeometry(r, r * 1.04, 2.5, 48, 1, true), liso('#ffffff', { map: muroT, roughness: .95 })); muro.position.y = .9; muro.scale.x = sx;
    function techo(radio, altura, y0, mat, hasta, ondas) {
      var pts = [], N = 22; for (var i = 0; i <= N; i++) { var u = i / N * hasta, rad = radio * Math.pow(u, .9), h = altura * (1 - Math.pow(u, 1.25)); pts.push(new T.Vector2(Math.max(.02, rad), y0 + h)); }
      pts.reverse(); var lg = new T.LatheGeometry(pts, 72), p = lg.attributes.position;
      for (i = 0; i < p.count; i++) { var vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), ang = Math.atan2(vz, vx), ca = cl(1 - (vy - y0) / altura); var n = ruido(Math.cos(ang) * 4 + semilla, Math.sin(ang) * 4 + vy * 1.7); p.setY(i, vy + (n - .5) * ondas * ca * 1.6); var k = 1 + (ruido(ang * 14, vy * 3) - .5) * .06; p.setX(i, vx * k); p.setZ(i, vz * k); }
      lg.computeVertexNormals(); var m = malla(lg, mat); m.scale.x = sx; return m;
    }
    var pt = pajaTx.clone(); pt.needsUpdate = true; pt.repeat.set(6, 1);
    techo(r * 1.22, r * 1.15, 1.95, liso('#ffffff', { map: pt, roughness: 1, side: T.DoubleSide }), 1, .2);
    techo(r * 1.22, r * 1.15, 2.02, liso('#dce3ee', { roughness: .75, map: nieveTx, side: T.DoubleSide }), .7 + rr() * .1, .75);
    var cumbre = malla(new T.SphereGeometry(r * .17, 16, 10), matNieve); cumbre.position.y = 2 + r * 1.13; cumbre.scale.y = .7;
    var puerta = malla(CAJA, matMadera); puerta.scale.set(.95, 1.55, .14); puerta.position.set(0, .7, r + .02);
    [[-.98, 1.5], [1.0, 1.5]].forEach(function (p) { var dz = Math.sqrt(1 - Math.pow(p[0] / sx, 2)) * r; var v = new T.Mesh(new T.PlaneGeometry(.55, .62), ventanaCalida); v.position.set(p[0] * r / 2.6 * 2, 1.15, dz * .985 + .08); v.rotation.y = Math.atan2(p[0] * r / 2.6 * 2 / (sx * sx), dz); g.add(v); var s = new T.Sprite(new T.SpriteMaterial({ map: suave, color: new T.Color(1, .5, .16), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: .55 })); s.position.copy(v.position); s.position.z += .3; s.scale.set(2.2, 2.2, 1); g.add(s); var marco = malla(CAJA, matMadera); marco.scale.set(.74, .1, .2); marco.position.set(v.position.x, .8, v.position.z); });
    var chim = malla(CAJA, matPiedra); chim.scale.set(.5, 1.1, .5); chim.position.set(r * .5, 2.3 + r * .62, -.2);
    var cn = malla(CAJA, matNieve); cn.scale.set(.66, .16, .66); cn.position.set(chim.position.x, chim.position.y + .62, -.2);
    if (humo) for (var k = 0; k < 9; k++) { var sp = new T.Sprite(new T.SpriteMaterial({ map: suave, color: C('#d5d8e0'), transparent: true, depthWrite: false, opacity: .32 * (1 - k / 10) })); g.add(sp); humos.push({ s: sp, b: chim.position.clone().add(V(0, .7, 0)), k: k }); }
    var falda = new T.Mesh(new T.TorusGeometry(r * 1.1, .34, 8, 48), matNieve); falda.rotation.x = Math.PI / 2; falda.scale.set(sx, 1, .9); falda.position.y = .05; falda.receiveShadow = true; g.add(falda);
    return g;
  }
  var humos = [];
  var PALLOZAS = [[-8.2, -22, 3.3, .65, true], [8.0, -38, 3.1, -.6, true], [-8.4, -54, 3.6, .9, true], [-7.6, -73, 2.9, .5, true], [8.4, -79, 3.3, -.7, false], [-8.4, -96, 3.5, .7, true], [7.6, -108, 3.3, -.5, true], [-9, -124, 3.0, .6, false], [5, -134, 2.8, -.3, true], [-11, -4, 3.2, .8, false]];
  PALLOZAS.forEach(function (p, i) { var x = px(p[1]) + p[0]; palloza(monte, x, p[1], alto(x, p[1]) - .12, p[2], p[3], 120 + i, p[4]); });

  // Muros bajos de piedra con nieve
  var roca = new T.DodecahedronGeometry(.5, 1); (function () { var p = roca.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (ruido(x * 5 + 3, y * 5 + z * 7) - .5) * .45; p.setXYZ(i, x * k, y * k, z * k); } roca.computeVertexNormals(); })();
  var copo = new T.SphereGeometry(.5, 14, 10);
  var rocaBaja = roca.clone(); (function () { var p = rocaBaja.attributes.position; for (var i = 0; i < p.count; i++) if (p.getY(i) > .24) p.setY(i, .24); rocaBaja.computeVertexNormals(); })();
  function muros(lista, geo) {
    var n = lista.length, piedras = new T.InstancedMesh(geo || roca, liso('#ffffff', { flatShading: true, roughness: .95, map: piedraTx }), n), nieves = new T.InstancedMesh(copo, matNieve, n), r = azar(131), col = new T.Color();
    lista.forEach(function (m, i) { piedras.setMatrixAt(i, m.p); col.set(['#c9c3b8', '#a9a49c', '#8f8a84', '#bcb2a2'][r() * 4 | 0]).convertSRGBToLinear(); piedras.setColorAt(i, col); nieves.setMatrixAt(i, m.n); });
    piedras.castShadow = piedras.receiveShadow = nieves.castShadow = nieves.receiveShadow = true; piedras.frustumCulled = nieves.frustumCulled = false; return [piedras, nieves];
  }
  var lista = [], rm = azar(132), nada = M(0, -99, 0, .001, .001, .001);
  [-3.35, 3.35].forEach(function (lado) {
    for (var z = 34; z > -150; z -= .5) {
      if (ruido(z * .09 + lado, 3) > .72) continue;
      var x = px(z) + lado + (rm() - .5) * .18, y = alto(x, z);
      for (var fila = 0; fila < 2; fila++) { var w = .55 + rm() * .35, yy = y + .16 + fila * .34, zz = z + fila * .25; lista.push({ p: M(x, yy, zz, w, .4 + rm() * .12, w * .95, rm() * .12, rm() * 6, rm() * .12), n: fila ? M(x, yy + .16, zz, w * 1.2, .28 + rm() * .1, w * 1.16, 0, rm() * 6, 0) : nada }); }
    }
  });
  muros(lista, rocaBaja).forEach(function (m) { monte.add(m); });

  // Flechas amarillas y mojones
  function flecha(g, x, y, s) { g.fillStyle = '#f5c21b'; g.beginPath(); g.moveTo(x - s, y - s * .24); g.lineTo(x + s * .15, y - s * .24); g.lineTo(x + s * .15, y - s * .62); g.lineTo(x + s, y); g.lineTo(x + s * .15, y + s * .62); g.lineTo(x + s * .15, y + s * .24); g.lineTo(x - s, y + s * .24); g.closePath(); g.fill(); }
  function caraMojon(km, dir) {
    return lienzo2d(256, 512, function (g) {
      g.fillStyle = '#b6b2aa'; g.fillRect(0, 0, 256, 512); mota(g, 256, 512, 2400, 2, 141, ['#8d8982', '#d3cfc7', '#a29e96']);
      g.fillStyle = '#1b4f9c'; g.fillRect(38, 48, 180, 180); g.strokeStyle = '#f5c21b'; g.lineWidth = 11; g.lineCap = 'round';
      for (var k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(62, 138); g.lineTo(62 + Math.cos(k * .2) * 138, 138 + Math.sin(k * .2) * 92); g.stroke(); }
      g.save(); g.translate(128, 312); g.rotate(dir); flecha(g, 0, 0, 84); g.restore();
      g.fillStyle = '#23201c'; g.font = '700 58px Arial'; g.textAlign = 'center'; g.fillText('K. ' + km, 128, 452);
    });
  }
  function mojon(z, lado, km) {
    var x = px(z) + lado, y = alto(x, z);
    var gris = liso('#a7a39c', { roughness: .95 });
    var m = new T.Mesh(new T.BoxGeometry(.8, 1.9, .5), [gris, gris, gris, gris, liso('#ffffff', { map: caraMojon(km, -Math.PI / 2), roughness: .85 }), gris]);
    m.position.set(x, y + .9, z); m.rotation.y = lado < 0 ? .3 : -.3; m.castShadow = m.receiveShadow = true; monte.add(m);
    var n = new T.Mesh(copo, matNieve); n.scale.set(.98, .4, .68); n.position.set(x, y + 1.9, z); n.rotation.y = m.rotation.y; monte.add(n);
  }
  mojon(-17, 2.5, '155'); mojon(-44, -2.5, '154'); mojon(-68, 2.5, '153'); mojon(-93, -2.5, '152');
  var flechaTx = lienzo2d(256, 160, function (g) { flecha(g, 128, 80, 100); });
  var granitoTx = lienzo2d(512, 256, function (g) {
    g.fillStyle = '#8f8a82'; g.fillRect(0, 0, 512, 256); g.filter = 'blur(11px)'; mota(g, 512, 256, 110, 17, 301, ['rgba(60,55,50,.3)', 'rgba(205,198,184,.3)', 'rgba(105,110,75,.25)']); g.filter = 'none';
    mota(g, 512, 256, 5200, 1.3, 302, ['rgba(35,32,30,.4)', 'rgba(235,230,220,.4)', 'rgba(120,105,90,.35)']); mota(g, 512, 256, 90, 3.4, 303, ['rgba(190,190,150,.35)', 'rgba(50,46,42,.3)']);
  });
  function bulto(nevado) {
    var g = new T.SphereGeometry(.5, 64, 44), p = g.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (ruido(x * 3.1 + 5, y * 3.3 + z * 2.7) - .5) * .34 + (ruido(y * 7 + 2, z * 7 + x * 5) - .5) * .09;
      if (nevado) { var c = cl((y + (ruido(x * 7 + 9, z * 7) - .5) * .22 - .19) / .13); k *= lerp(.9, 1.09, c * c * (3 - 2 * c)); }
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals(); return g;
  }
  var rocaLisa = bulto(false), nieveRoca = bulto(true), matGranito = liso('#ffffff', { map: granitoTx, bumpMap: granitoTx, bumpScale: .035, roughness: .92 });
  [[-12, -1, 0], [-31, 1, 1], [-56, -1, 0], [-80, 1, 1]].forEach(function (p) {
    var x = px(p[0]) + p[1] * 2.55, y = alto(x, p[0]);
    var piedra = new T.Mesh(rocaLisa, matGranito); piedra.scale.set(1.3, .95, .9); piedra.position.set(x, y + .35, p[0]); piedra.castShadow = piedra.receiveShadow = true; monte.add(piedra);
    var cap = new T.Mesh(nieveRoca, matNieve); cap.scale.copy(piedra.scale); cap.position.copy(piedra.position); cap.castShadow = cap.receiveShadow = true; monte.add(cap);
    // La flecha se pinta sobre la roca: cada vértice del plano se proyecta hasta la superficie.
    var fg = new T.PlaneGeometry(.58, .46, 24, 16); fg.rotateZ(Math.PI / 2 + p[1] * .25); piedra.updateMatrixWorld();
    var fp = fg.attributes.position, rayo = new T.Raycaster();
    for (var i = 0; i < fp.count; i++) { rayo.set(V(x + fp.getX(i), y + .3 + fp.getY(i), p[0] + 3), V(0, 0, -1)); var h = rayo.intersectObject(piedra)[0]; fp.setXYZ(i, x + fp.getX(i), y + .3 + fp.getY(i), (h ? h.point.z : p[0]) + .012); }
    fg.computeVertexNormals();
    monte.add(new T.Mesh(fg, new T.MeshStandardMaterial({ map: flechaTx, transparent: true, roughness: .8, emissive: C('#3a2a00'), polygonOffset: true, polygonOffsetFactor: -2 })));
  });
  // Cartel de llegada
  (function () {
    var z = -104, x = px(z), y = alto(x, z);
    var tx = lienzo2d(512, 230, function (g) { g.fillStyle = '#efe9dc'; g.fillRect(0, 0, 512, 230); g.strokeStyle = '#3a2a1c'; g.lineWidth = 12; g.strokeRect(12, 12, 488, 206); g.fillStyle = '#1d1712'; g.textAlign = 'center'; g.font = '700 70px Arial'; g.fillText('O CEBREIRO', 256, 112); g.font = '600 44px Arial'; g.fillText('1.300 m · Galicia', 256, 180); });
    var c = new T.Mesh(new T.PlaneGeometry(4.6, 2.07), new T.MeshStandardMaterial({ map: tx })); c.position.set(x, y + 4.4, z); monte.add(c);
    [-3.3, 3.3].forEach(function (o) { var p = new T.Mesh(new T.CylinderGeometry(.16, .2, 6, 10), matMadera); p.position.set(x + o, y + 2.6, z - .12); p.castShadow = true; monte.add(p); });
    var viga = new T.Mesh(CAJA, matMadera); viga.scale.set(7.2, .3, .3); viga.position.set(x, y + 5.6, z - .12); monte.add(viga);
    var vn = new T.Mesh(CAJA, matNieve); vn.scale.set(7.2, .14, .36); vn.position.set(x, y + 5.8, z - .12); monte.add(vn);
  })();

  // Castaños con nieve en las ramas
  var castano = arbol(17, .46).mesh(liso('#ffffff', { vertexColors: true }), new T.Group()).geometry;
  var nCast = 150, iC = new T.InstancedMesh(castano, liso('#43342a', { vertexColors: true, roughness: 1 }), nCast), iN = new T.InstancedMesh(castano, liso('#cfd8e6', { vertexColors: true, roughness: .8 }), nCast), rk = azar(151);
  for (i = 0; i < nCast; i++) {
    var az = 20 - rk() * 190, al = (rk() < .5 ? -1 : 1) * (7 + rk() * rk() * 30), ax = px(az) + al, e = .7 + rk() * .75, giro = rk() * 6;
    if (PALLOZAS.some(function (p) { return Math.hypot(ax - px(p[1]) - p[0], az - p[1] - 3) < 8.5; })) e = .001;
    iC.setMatrixAt(i, M(ax, alto(ax, az) - .2, az, e, e, e, 0, giro, 0)); iN.setMatrixAt(i, M(ax - .03, alto(ax, az) - .2 + .09 * e, az, e * .985, e, e * .985, 0, giro, 0));
  }
  iC.castShadow = true; iC.frustumCulled = iN.frustumCulled = false; monte.add(iN, iC);
  // Sierras lejanas
  [[-330, 46, '#56637c', 0], [-420, 86, '#6e7c96', 3], [-560, 138, '#8592ab', 9]].forEach(function (s) {
    var g = new T.PlaneGeometry(1300, 1, 200, 1), p = g.attributes.position;
    for (var i = 0; i < p.count; i++) { var x = p.getX(i), arriba = p.getY(i) > 0; p.setY(i, arriba ? s[1] * (.45 + ruido(x * .012 + s[3], s[3]) * .75 + (ruido(x * .05, s[3]) - .5) * .22) : -60); }
    var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: C(s[2]), fog: false })); m.position.set(0, -4, s[0]); monte.add(m);
  });
  // Bancos de niebla
  var nieblas = [], rn = azar(161);
  for (i = 0; i < 70; i++) { var nz = -rn() * 180, nx = px(nz) + (rn() < .5 ? -1 : 1) * (7 + rn() * 30); var sp = new T.Sprite(new T.SpriteMaterial({ map: suave, color: C('#c3cddd'), transparent: true, depthWrite: false, opacity: .2 + rn() * .14 })); sp.position.set(nx, alto(nx, nz) + 1 + rn() * 2, nz); var es = 12 + rn() * 18; sp.scale.set(es, es * .34, 1); monte.add(sp); nieblas.push({ s: sp, x: nx, v: (rn() - .5) * .9 }); }

  // Nieve que cae (desenfoque: los copos cercanos son grandes y blandos; la forma se estira con la caída)
  function nevada(n, semilla) {
    var r = azar(semilla), pos = [], q = [];
    for (var i = 0; i < n; i++) { pos.push(r(), r(), r()); q.push(r()); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new T.Float32BufferAttribute(q, 1));
    var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: V() }, caja: { value: V(34, 20, 34) }, op: { value: 1 } },
      vertexShader: 'attribute float q;uniform float t;uniform vec3 c;uniform vec3 caja;varying float vq;varying float vd;void main(){vec3 p=position*caja;p.y-=t*(1.1+q*1.1);p.x+=t*.55+sin(t*1.3+q*30.)*.35;p=mod(p-c+caja*.5,caja)-caja*.5+c;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vd=-mv.z;vq=q;gl_PointSize=min(70.,(70.+q*150.)/max(1.5,-mv.z));}',
      fragmentShader: 'uniform float op;varying float vq;varying float vd;void main(){vec2 d=gl_PointCoord-.5;d=vec2(d.x*.94+d.y*.34,-d.x*.34+d.y*.94);d.x*=1.7;float cerca=smoothstep(9.,2.,vd);float a=smoothstep(.5,mix(.18,0.,cerca),length(d));gl_FragColor=vec4(vec3(.92,.95,1.),a*op*mix(.95,.5,cerca)*smoothstep(.6,2.2,vd));}' });
    var o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 9; return o;
  }
  var copos = nevada(5200, 171); monte.add(copos);

  var lp = []; for (var lz = 30; lz > -175; lz -= .5) lp.push(V(px(lz), alto(px(lz), lz) + .16, lz));
  var lineaM = Linea3D(lp, monte); lineaM.redondo(1.4);
  function zMonte(t) { var u = t - 13.5; return -3 - 11.2 * u - .25 * u * u * .5; }
  function sDeZ(z) { var i = Math.min(lp.length - 1, Math.max(0, (30 - z) / .5)), a = Math.floor(i); return (function () { if (!sDeZ.d) { sDeZ.d = [0]; for (var k = 1; k < lp.length; k++) sDeZ.d.push(sDeZ.d[k - 1] + lp[k].distanceTo(lp[k - 1])); } return sDeZ.d[a] + ((sDeZ.d[a + 1] || sDeZ.d[a]) - sDeZ.d[a]) * (i - a); })(); }

  var camM = new T.PerspectiveCamera(48, W / H, .3, 2000);
  function ambiente(t, cam) {
    copos.material.uniforms.t.value = t; copos.material.uniforms.c.value.copy(cam.position).add(V(0, 0, -13));
    humos.forEach(function (h) { var a = ((t * .28 + h.k / 9) % 1); h.s.position.set(h.b.x + a * a * 2.6, h.b.y + a * 3.6, h.b.z); h.s.scale.setScalar(.6 + a * 2.6); h.s.material.opacity = .34 * (1 - a) * cl(a * 6); });
    nieblas.forEach(function (n) { n.s.position.x = n.x + n.v * (t - 17); });
  }
  function sombraEn(x, y, z, lado) { solM.position.set(x + 30, y + 42, z + 18); solM.target.position.set(x, y, z); solM.target.updateMatrixWorld(); var sc = solM.shadow.camera; sc.left = sc.bottom = -lado; sc.right = sc.top = lado; sc.near = 5; sc.far = 130; sc.updateProjectionMatrix(); }
  function verMonte(t) {
    var z = zMonte(t), zc = zMonte(t - .45) * .985, x = px(z);
    var u = sm(13.5, 21, t);
    var cx = lerp(px(zc), px(zc + 9), .6), dist = lerp(15.5, 14, u), alt = lerp(7.6, 6.2, u) + sm(19.2, 21, t) * 1.6;
    camM.fov = 50; camM.updateProjectionMatrix();
    camM.position.set(cx + lerp(1.4, -.6, u), alto(px(zc), zc) + alt, zc + dist);
    camM.lookAt(lerp(cx, x, .7), alto(x, z) + 1.6 + sm(19.2, 21, t) * .8, z - 7);
    camM.position.y = Math.max(camM.position.y, alto(camM.position.x, camM.position.z) + 3);
    sombraEn(x, alto(x, z), z - 16, 42);
    var s = sDeZ(z); lineaM.set(s, .2, .36, false);
    cielo.position.copy(camM.position); ambiente(t, camM);
    return { esc: monte, cam: camM, focoY: .42, nitido: .22, rampa: .34, desenfoque: 9, base: 0, blanco: 1 - sm(13.5, 14.25, t), bloom: .95, sat: 1.06 };
  }

  // Muro en primer plano para apoyar el teléfono (aparte, a un costado del sendero)
  var rincon = new T.Group(); rincon.position.set(300, 0, 0); monte.add(rincon);
  var pisoR = new T.Mesh(new T.PlaneGeometry(200, 200), matNieve); pisoR.rotation.x = -Math.PI / 2; pisoR.receiveShadow = true; rincon.add(pisoR);
  var lr = [], rq = azar(181);
  for (var fila = 0; fila < 4; fila++) for (var wx = -5; wx < 5; wx += .52 + rq() * .1) { var w = .6 + rq() * .28; lr.push({ p: M(wx + (fila % 2) * .25, .16 + fila * .27, (rq() - .5) * .12, w, .34 + rq() * .08, .72, rq() * .3, rq() * .4, rq() * .3), n: fila === 3 ? M(wx + (fila % 2) * .25, 1.11 + rq() * .04, 0, w * 1.25, .26 + rq() * .14, .95, 0, rq() * 6, 0) : nada }); }
  muros(lr).forEach(function (m) { rincon.add(m); });
  [[-6, -13, 3.0, .35, 191], [7.5, -22, 3.2, -.4, 192], [-1, -46, 3.4, .1, 193]].forEach(function (p) { palloza(rincon, p[0], p[1], -.2, p[2], p[3], p[4], true); });
  for (i = 0; i < 22; i++) { var tr = new T.Mesh(castano, liso('#43342a', { vertexColors: true })); var ex = (i % 2 ? 1 : -1) * (5 + rq() * 20); tr.position.set(ex, -.2, -12 - rq() * 55); tr.scale.setScalar(.8 + rq() * .6); tr.rotation.y = rq() * 6; tr.castShadow = true; rincon.add(tr); var tn = new T.Mesh(castano, iN.material); tn.position.copy(tr.position); tn.position.y += .09; tn.scale.copy(tr.scale); tn.rotation.y = tr.rotation.y; rincon.add(tn); }
  function verRincon(t) {
    var u = (t - 21) / 5.5;
    camM.fov = 40; camM.updateProjectionMatrix();
    camM.position.set(300 + lerp(-.35, .25, u), 3.05 - u * .12, lerp(7.7, 7.2, u)); camM.lookAt(300, 2.75, 0);
    sombraEn(300, 0, -8, 24); cielo.position.copy(camM.position); ambiente(t, camM);
    return { esc: monte, cam: camM, focoY: .09, nitido: .13, rampa: .18, desenfoque: 17, base: 0, blanco: 0, bloom: 1.1, sat: 1.05 };
  }

  // ───────────────────────── MEDALLA ─────────────────────────
  var sala = new T.Scene(); sala.background = C('#0a0a0b');
  sala.add(new T.HemisphereLight(C('#fff2e0'), C('#201810'), .55));
  var luzA = new T.DirectionalLight(C('#ffe3b8'), 1.15); luzA.position.set(-4, 3, 4); sala.add(luzA);
  var luzB = new T.DirectionalLight(C('#8fb0ff'), .5); luzB.position.set(5, -1, 2); sala.add(luzB);
  var giraLuz = new T.PointLight(C('#fff0d0'), 1.3, 18); sala.add(giraLuz);
  var medalla = new T.Group(); sala.add(medalla);
  var medTx = null, medLista = new Promise(function (ok) { new T.TextureLoader().load(window.TEX.medalla, function (tx) { tx.encoding = T.sRGBEncoding; tx.anisotropy = 16; medTx = tx; armarMedalla(tx); ok(); }); });
  function armarMedalla(tx) {
    var bump = tx.clone(); bump.encoding = T.LinearEncoding; bump.needsUpdate = true;
    var geo = new T.PlaneGeometry(4.2, 4.2 * 1024 / 863);
    for (var k = 16; k >= 1; k--) { var m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tx, color: C(k > 14 ? '#e8c58a' : '#8a6a40'), alphaTest: .5, metalness: .75, roughness: .38 })); m.position.z = -k * .018; medalla.add(m); }
    medalla.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map: tx, bumpMap: bump, bumpScale: .09, alphaTest: .5, metalness: .42, roughness: .34 })));
  }
  var halo = new T.Sprite(new T.SpriteMaterial({ map: suave, color: new T.Color(.55, .3, .1), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: .55 })); halo.position.z = -1.5; halo.scale.set(10, 10, 1); sala.add(halo);
  var polvo = nevada(500, 201); polvo.material.uniforms.caja.value.set(12, 18, 6); sala.add(polvo);
  var camS = new T.PerspectiveCamera(30, W / H, .1, 100);
  function verMedalla(t) {
    var u = (t - 26.5), ent = 1 - Math.pow(1 - cl(u / 1.1), 4);
    camS.position.set(0, 0, 19.4 - u * .3); camS.lookAt(0, 0, 0);
    medalla.position.set(0, -.15, 0); medalla.scale.setScalar(lerp(.86, 1, ent));
    medalla.rotation.set(.06 - u * .012, lerp(-.85, -.26, ent) + u * .12, 0);
    halo.position.set(0, -.9, -1.5); halo.material.opacity = .24 * ent;
    giraLuz.position.set(lerp(-6, 6, cl(u / 4)), 2.2, 3);
    polvo.material.uniforms.t.value = t * .35; polvo.material.uniforms.c.value.set(0, 0, 2); polvo.material.uniforms.op.value = .5;
    return { esc: sala, cam: camS, focoY: .5, nitido: .45, rampa: .2, desenfoque: 0, base: 0, blanco: 0, bloom: .85, sat: 1.04, grade: 0 };
  }
  var fin = new T.Scene(); fin.background = C('#0a0a0b'); var polvo2 = nevada(380, 211); polvo2.material.uniforms.caja.value.set(12, 20, 8); fin.add(polvo2);
  function verFin(t) { camS.position.set(0, 0, 14); camS.lookAt(0, 0, 0); polvo2.material.uniforms.t.value = t * .3; polvo2.material.uniforms.c.value.set(0, 0, 3); polvo2.material.uniforms.op.value = .42; return { esc: fin, cam: camS, focoY: .5, nitido: .5, rampa: .1, desenfoque: 0, base: 0, blanco: 0, bloom: .5, sat: 1, grade: 0 }; }

  // ───────────────────────── POSPROCESO ─────────────────────────
  function rt(w, h, s) { return new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples: s || 0 }); }
  var base = rt(W, H, 4), t1 = rt(W, H), t2 = rt(W, H), q1 = rt(270, 480), q2 = rt(270, 480), o1 = rt(135, 240), o2 = rt(135, 240);
  var cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc2 = new T.Scene(), tri = new T.Mesh(new T.PlaneGeometry(2, 2)); tri.frustumCulled = false; esc2.add(tri);
  function sh(f, u) { return new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + f }); }
  var brillos = sh('uniform sampler2D a;void main(){vec3 s=vec3(0.);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){vec3 c=texture2D(a,v+vec2(i,j)/vec2(1080.,1920.)).rgb;float l=max(c.r,max(c.g,c.b));s+=c*max(0.,l-1.02)/max(l,.001);}gl_FragColor=vec4(s*.25,1.);}', { a: { value: null } });
  var gauss = sh('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.227;c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316;c+=(texture2D(a,v+d*3.23).rgb+texture2D(a,v-d*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}', { a: { value: null }, d: { value: new T.Vector2() } });
  var tilt = sh('uniform sampler2D a;uniform vec2 d;uniform float foco,nitido,rampa,r,b;void main(){float k=max(b,r*smoothstep(nitido,nitido+rampa,abs(v.y-foco)));k=max(k,.001);vec3 c=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float x=float(i)/8.;float g=exp(-x*x*2.2);c+=texture2D(a,v+d*x*k).rgb*g;w+=g;}gl_FragColor=vec4(c/w,1.);}', { a: { value: null }, d: { value: new T.Vector2() }, foco: { value: .5 }, nitido: { value: .2 }, rampa: { value: .3 }, r: { value: 0 }, b: { value: 0 } });
  var final = sh('uniform sampler2D a,b1,b2;uniform float blanco,bloom,sat,grade;' +
    'vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}' +
    'void main(){vec3 c=texture2D(a,v).rgb;float rojo=smoothstep(.5,.85,c.r-max(c.g,c.b)*2.);vec3 g=texture2D(b1,v).rgb*.75+texture2D(b2,v).rgb*.9;c+=g*bloom;' +
    'vec3 x=c;c=mix(x,1.-.22*exp(-(x-.78)/.22),step(.78,x));c=srgb(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);' +
    'c=mix(c,c*c*(3.-2.*c),.22*grade);c+=grade*(vec3(-.008,0.,.014)*(1.-l)+vec3(.012,.004,-.008)*l);' +
    'vec3 nieve=vec3(.905,.928,.955)-.04*abs(v.y-.45);float rl=max(rojo,smoothstep(.25,.6,g.r-g.g*2.));vec3 linea=mix(c,vec3(1.,.231,.122),rojo*.6);c=mix(c,mix(nieve,linea,rl),blanco);gl_FragColor=vec4(c,1.);}',
    { a: { value: null }, b1: { value: null }, b2: { value: null }, blanco: { value: 0 }, bloom: { value: 1 }, sat: { value: 1 }, grade: { value: 1 } });
  function pasada(m, dst) { tri.material = m; R.setRenderTarget(dst); R.render(esc2, cam2); }

  function dibujar(t) {
    var v = t < 13.5 ? verCiudad(t) : t < 21 ? verMonte(t) : t < 26.5 ? verRincon(t) : t < 30.5 ? verMedalla(t) : verFin(t);
    var texRec = t >= 21 && t < 26.5; rincon.visible = texRec;
    R.setRenderTarget(base); R.clear(); R.render(v.esc, v.cam);
    brillos.uniforms.a.value = base.texture; pasada(brillos, q1);
    function blur(a, b, w, h, k) { gauss.uniforms.a.value = a.texture; gauss.uniforms.d.value.set(k / w, 0); pasada(gauss, b); gauss.uniforms.a.value = b.texture; gauss.uniforms.d.value.set(0, k / h); pasada(gauss, a); }
    blur(q1, q2, 270, 480, 1); blur(q1, q2, 270, 480, 1.8);
    gauss.uniforms.a.value = q1.texture; gauss.uniforms.d.value.set(1 / 270, 0); pasada(gauss, o1); blur(o1, o2, 135, 240, 1.6); blur(o1, o2, 135, 240, 2.6);
    var fuente = base;
    if (v.desenfoque > .3 || v.base > .3) {
      var u = tilt.uniforms; u.foco.value = v.focoY; u.nitido.value = v.nitido; u.rampa.value = v.rampa; u.r.value = v.desenfoque; u.b.value = v.base;
      u.a.value = base.texture; u.d.value.set(1 / W, 0); pasada(tilt, t1); u.a.value = t1.texture; u.d.value.set(0, 1 / H); pasada(tilt, t2); fuente = t2;
    }
    var f = final.uniforms; f.a.value = fuente.texture; f.b1.value = q1.texture; f.b2.value = o1.texture; f.blanco.value = v.blanco; f.bloom.value = v.bloom; f.sat.value = v.sat; f.grade.value = v.grade == null ? 1 : v.grade;
    pasada(final, null);
  }
  var ultimo = 0;
  window.lienzoRender = function (t) { ultimo = t; dibujar(t); };
  window.lienzoListo = medLista.then(function () { dibujar(ultimo); });
  dibujar(0);
})();
