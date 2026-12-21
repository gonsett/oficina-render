// Escena 3D: ciudad en hora azul (0–7 s) y amanecer en la Gran Muralla (11–29,5 s).
// Todo es función pura de t (semillas fijas): se puede hornear por partes.
(function () {
  var T = THREE, W = 1080, H = 1920;
  var cv = document.getElementById('lienzo');
  var R = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(W, H, false);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;

  function azar(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var sm = function (a, b, x) { var k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  var lerp = function (a, b, k) { return a + (b - a) * k; };
  var col = function (h) { return new T.Color(h); };
  var mix = function (a, b, k) { return col(a).lerp(col(b), k); };
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };

  function lienzo2d(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 8; return t; }
  var halo = lienzo2d(128, 128, function (g) { var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.55)'); r.addColorStop(.5, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

  function sprite(color, s, op) { var p = new T.Sprite(new T.SpriteMaterial({ map: halo, color: color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op == null ? 1 : op, fog: false })); p.scale.set(s, s, 1); return p; }

  /* ---------- cielo ---------- */
  function cielo() {
    var m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { arriba: { value: col('#050917') }, medio: { value: col('#14264a') }, horiz: { value: col('#4a6690') }, sol: { value: V(0, 0, -1) }, solK: { value: 0 }, discoR: { value: .045 }, t: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: [
        'varying vec3 d; uniform vec3 arriba,medio,horiz,sol; uniform float solK,discoR,t;',
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
        'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}',
        'void main(){ vec3 v=normalize(d); float y=v.y;',
        ' vec3 c=mix(horiz,medio,smoothstep(0.,.17,y)); c=mix(c,arriba,smoothstep(.14,.55,y));',
        ' float a=acos(clamp(dot(v,normalize(sol)),-1.,1.));',
        ' c+=solK*(vec3(1.,.36,.10)*exp(-a*3.6)*.55+vec3(1.,.52,.22)*exp(-a*11.)*.42);',
        ' float nb=smoothstep(.48,.82,fbm(vec2(atan(v.x,-v.z)*3.2+t*.006,y*26.)));',
        ' float banda=smoothstep(.01,.06,y)*(1.-smoothstep(.16,.34,y));',
        ' c=mix(c,mix(vec3(.10,.13,.24),vec3(1.,.50,.24),solK*exp(-a*2.2)),nb*banda*.6);',
        ' float disco=smoothstep(discoR+.0016,discoR-.0016,a);',
        ' float alto=clamp((v.y-normalize(sol).y)/max(discoR,.001)*.5+.5,0.,1.); vec3 dc=mix(vec3(1.,.231,.122),vec3(1.,.69,.44),alto);',
        ' c=mix(min(c,vec3(.93,.80,.70)),dc,disco*step(.001,solK));',
        ' gl_FragColor=vec4(c,1.); }'].join('\n')
    });
    var s = new T.Mesh(new T.SphereGeometry(900, 48, 32), m); s.renderOrder = -1; return s;
  }

  /* =============== CIUDAD =============== */
  var ciudad = new T.Scene(); ciudad.fog = new T.Fog(col('#3d5a86'), 70, 250);
  var cieloC = cielo(); ciudad.add(cieloC);
  var BL = 9, CA = 3.4, PASO = BL + CA; // manzana, calle
  var calleX = function (i) { return i * PASO; };

  // Recorrido: polilínea por el centro de las calles, con esquinas redondeadas.
  var ruta = (function () {
    var k = [[0, 3.2], [0, -2], [1, -2], [1, -4], [-0, -4], [0, -7], [1, -7], [1, -9]].map(function (p) { return V(calleX(p[0]), .22, calleX(p[1])); });
    var pts = [k[0].clone()];
    for (var i = 1; i < k.length - 1; i++) {
      var a = k[i - 1], b = k[i], c = k[i + 1], r = 2.6;
      var p0 = b.clone().add(a.clone().sub(b).setLength(r)), p1 = b.clone().add(c.clone().sub(b).setLength(r));
      pts.push(p0); for (var j = 1; j < 9; j++) { var u = j / 9; pts.push(p0.clone().multiplyScalar((1 - u) * (1 - u)).add(b.clone().multiplyScalar(2 * u * (1 - u))).add(p1.clone().multiplyScalar(u * u))); } pts.push(p1);
    }
    pts.push(k[k.length - 1].clone());
    return camino(pts, .25);
  })();

  // Remuestrea una polilínea a paso fijo y permite leer punto por distancia.
  function camino(pts, paso) {
    var ac = [0]; for (var i = 1; i < pts.length; i++) ac.push(ac[i - 1] + pts[i].distanceTo(pts[i - 1]));
    var L = ac[ac.length - 1], n = Math.ceil(L / paso), o = [], j = 0;
    for (var k = 0; k <= n; k++) { var d = L * k / n; while (j < pts.length - 2 && ac[j + 1] < d) j++; o.push(pts[j].clone().lerp(pts[j + 1], (d - ac[j]) / Math.max(1e-6, ac[j + 1] - ac[j]))); }
    return { p: o, L: L, n: n, en: function (d) { var u = cl(d / L) * n, a = Math.min(n - 1, Math.floor(u)); return o[a].clone().lerp(o[a + 1], u - a); } };
  }
  function tubo(pts, r, color, op, aditivo) {
    var c = new T.CatmullRomCurve3(pts), seg = pts.length * 2;
    var g = new T.TubeGeometry(c, seg, r, 8, false);
    var m = new T.MeshBasicMaterial({ color: color, transparent: op < 1 || !!aditivo, opacity: op, blending: aditivo ? T.AdditiveBlending : T.NormalBlending, depthWrite: !aditivo, fog: false });
    var mesh = new T.Mesh(g, m);
    mesh.userData.corta = function (k) { g.setDrawRange(0, Math.floor(cl(k) * seg) * 8 * 6); };
    return mesh;
  }

  // Suelo: calles con marcas.
  var asfalto = lienzo2d(512, 512, function (g, w) {
    var r = azar(3); g.fillStyle = '#131c30'; g.fillRect(0, 0, w, w);
    for (var i = 0; i < 9000; i++) { g.fillStyle = 'rgba(' + (r() > .5 ? '150,170,215' : '0,0,0') + ',' + r() * .09 + ')'; g.fillRect(r() * w, r() * w, 2, 2); }
  });
  asfalto.wrapS = asfalto.wrapT = T.RepeatWrapping; asfalto.repeat.set(60, 60);
  var suelo = new T.Mesh(new T.PlaneGeometry(700, 700), new T.MeshLambertMaterial({ map: asfalto })); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; ciudad.add(suelo);

  // Edificios con ventanas.
  function fachada(seed, base) {
    return lienzo2d(256, 256, function (g, w) {
      var r = azar(seed); g.fillStyle = base; g.fillRect(0, 0, w, w);
      for (var y = 14; y < w - 20; y += 30) {
        g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y + 22, w, 3);
        for (var x = 12; x < w - 16; x += 26) { var q = r(); g.fillStyle = q > .955 ? '#ffc878' : q > .93 ? '#9fc2ff' : q > .5 ? '#0b1020' : '#1a2440'; g.fillRect(x, y, 14, 18); }
      }
    });
  }
  var techos = lienzo2d(128, 128, function (g, w) { var r = azar(8); g.fillStyle = '#29344f'; g.fillRect(0, 0, w, w); for (var i = 0; i < 900; i++) { g.fillStyle = 'rgba(0,0,0,' + r() * .25 + ')'; g.fillRect(r() * w, r() * w, 3, 3); } g.strokeStyle = '#46557a'; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, w - 6); });
  var fach = [fachada(11, '#1d2843'), fachada(12, '#252d46'), fachada(13, '#182238'), fachada(14, '#2b3048')];
  var matTecho = new T.MeshLambertMaterial({ map: techos });
  var tintes = [0xffffff, 0xc9a9a4, 0x8f9bb4, 0xe8d8c4].map(function (c) { return new T.MeshLambertMaterial({ map: techos, color: c }); });
  var matF = fach.map(function (t, i) { var m = new T.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .48 }); return [m, m, tintes[i], tintes[i], m, m]; });
  var tanque = new T.CylinderGeometry(.5, .5, 1, 12); tanque.translate(0, .5, 0);
  var matLuz = new T.MeshBasicMaterial({ color: 0xc99a62 });
  var cubo = new T.BoxGeometry(1, 1, 1); cubo.translate(0, .5, 0);
  var matCosa = new T.MeshLambertMaterial({ color: 0x3a4664 }), matVereda = new T.MeshLambertMaterial({ color: 0x222c46 });
  (function () {
    var r = azar(21);
    function caja(mat, x, y, z, sx, sy, sz, sombra) { var m = new T.Mesh(cubo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = !!sombra; ciudad.add(m); return m; }
    for (var i = -7; i <= 7; i++) for (var j = -17; j <= 5; j++) {
      var cx = calleX(i) + PASO / 2, cz = calleX(j) + PASO / 2;
      caja(matVereda, cx, 0, cz, BL + .7, .12, BL + .7);
      for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) {
        if (r() < .08) continue;
        var sx = BL / 2 - .25 - r() * .5, sz = BL / 2 - .25 - r() * .5, h = 1.6 + r() * r() * 6, x = cx + (a - .5) * BL / 2, z = cz + (b - .5) * BL / 2;
        caja(matF[Math.floor(r() * 4)], x, 0, z, sx, h, sz, true);
        if (r() < .35) { var tq = new T.Mesh(tanque, matCosa); tq.position.set(x - sx * .22, h, z - sz * .2); tq.scale.set(.9, .5 + r() * .6, .9); tq.castShadow = true; ciudad.add(tq); }
        if (r() < .28) caja(matLuz, x + sx * .18, h + .02, z + sz * .22, .75, .04, .5);
        if (r() < .7) caja(matCosa, x + (r() - .5) * 1.6, h, z + (r() - .5) * 1.6, .5 + r(), .25 + r() * .5, .5 + r(), true);
      }
    }
    // rayas de calle
    var mr = new T.MeshBasicMaterial({ color: 0x3d4a6c });
    for (var k = -6; k <= 7; k++) for (var z = -200; z < 70; z += 3) caja(mr, calleX(k), 0, z, .12, .02, 1.4);
  })();

  // Faroles: poste, lámpara, charco de luz y halo. Se apagan al pasar la punta.
  var faroles = [];
  (function () {
    var dist = function (x, z) { var m = 1e9, at = 0; for (var i = 0; i < ruta.p.length; i += 2) { var p = ruta.p[i], d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; at = ruta.L * i / ruta.n; } } return [m, at]; };
    var add = function (x, z) { var q = dist(x, z); faroles.push({ x: x, z: z, d: q[0], a: q[1] }); };
    for (var i = -6; i <= 6; i++) for (var z = -190; z < 60; z += PASO / 2) add(calleX(i) + (Math.round(z / (PASO / 2)) % 2 ? 1.45 : -1.45), z + 3);
    for (var d = 2; d < ruta.L; d += 4.2) { var p = ruta.en(d), q = ruta.en(d + .6), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1, lad = (Math.round(d / 4.2) % 2) ? 1.3 : -1.3; faroles.push({ x: p.x - dz / l * lad, z: p.z + dx / l * lad, d: 1.3, a: d, g: 1 }); }
    for (var j = -15; j <= 4; j++) for (var x = -74; x < 76; x += PASO) add(x + PASO / 2, calleX(j) + (j % 2 ? 1.45 : -1.45));
  })();
  var N = faroles.length, M4 = new T.Matrix4();
  var poste = new T.InstancedMesh(new T.CylinderGeometry(.06, .11, 2.6, 6), new T.MeshLambertMaterial({ color: 0x0c1020 }), N);
  var lamp = new T.InstancedMesh(new T.SphereGeometry(.2, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), N);
  var charcoG = new T.PlaneGeometry(5.6, 5.6); charcoG.rotateX(-Math.PI / 2);
  var charco = new T.InstancedMesh(charcoG, new T.MeshBasicMaterial({ map: halo, blending: T.AdditiveBlending, transparent: true, depthWrite: false }), N);
  var haloG = new T.BufferGeometry(), hp = new Float32Array(N * 3), hc = new Float32Array(N * 3);
  faroles.forEach(function (f, i) {
    poste.setMatrixAt(i, M4.makeTranslation(f.x, 1.3, f.z)); lamp.setMatrixAt(i, M4.makeTranslation(f.x, 2.65, f.z)); charco.setMatrixAt(i, M4.makeTranslation(f.x, .16, f.z));
    lamp.setColorAt(i, col('#ffd89a')); if (f.g) f.esc = 1.5; charco.setColorAt(i, col('#ff9a3c'));
    hp.set([f.x, 2.7, f.z], i * 3);
  });
  haloG.setAttribute('position', new T.BufferAttribute(hp, 3)); haloG.setAttribute('color', new T.BufferAttribute(hc, 3));
  var halos = new T.Points(haloG, new T.PointsMaterial({ map: halo, size: 4.2, vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
  halos.frustumCulled = lamp.frustumCulled = charco.frustumCulled = poste.frustumCulled = false;
  ciudad.add(poste, lamp, charco, halos);

  var lineaC = tubo(ruta.p, .24, 0xff3b1f, 1), brilloC = tubo(ruta.p, .75, 0xff3b1f, .2, true);
  var puntaC = sprite(0xff5a35, 5), punta2 = sprite(0xffe2d8, 1.5);
  ciudad.add(lineaC, brilloC, puntaC, punta2);

  ciudad.add(new T.HemisphereLight(0x8fa9e0, 0x141a2c, .95));
  var luna = new T.DirectionalLight(0x9db8ff, .55); luna.castShadow = true; luna.shadow.mapSize.set(4096, 4096);
  var sc = luna.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.far = 250; luna.shadow.bias = -.0008; ciudad.add(luna, luna.target);
  var luzPunta = new T.PointLight(0xff3b1f, 2.2, 16, 2); ciudad.add(luzPunta);

  var camC = new T.PerspectiveCamera(46, W / H, .5, 1500);
  var headC = function (t) { return 11 + t * 11.2; };
  function ciudadFrame(t) {
    var d = headC(t), p = ruta.en(d);
    var f = V(0, 0, 0); for (var k = -16; k <= 22; k += 2) f.add(ruta.en(d + k)); f.divideScalar(20);
    var k2 = sm(1.3, 6.8, t);
    var dir = ruta.en(d + 24).sub(ruta.en(d - 22)); dir.y = 0; dir.normalize();
    var yaw = Math.atan2(dir.x, -dir.z) * .55 * k2;
    var back = lerp(13, 30, k2), alto = lerp(64, 17, k2);
    camC.position.set(f.x - Math.sin(yaw) * back, alto, f.z + Math.cos(yaw) * back);
    camC.lookAt(f.x + Math.sin(yaw) * lerp(1, 12, k2), lerp(0, 3.5, k2), f.z - Math.cos(yaw) * lerp(5, 12, k2));
    camC.updateMatrixWorld();
    cieloC.position.copy(camC.position);
    var hz = mix('#3d5a86', '#a88f9e', sm(2, 7, t)); cieloC.material.uniforms.horiz.value.copy(hz); ciudad.fog.color.copy(hz);
    cieloC.material.uniforms.medio.value.copy(mix('#14264a', '#34518a', sm(2, 7, t)));
    cieloC.material.uniforms.t.value = t;
    for (var i = 0; i < N; i++) {
      var F = faroles[i], on = 1, chasq = 0;
      if (F.d < 6.5) { var q = d - F.a; on = 1 - sm(-.2, .5, q); chasq = Math.max(0, 1 - Math.abs(q + .4) / .9); }
      var lv = on * (1 + chasq * .9);
      lamp.setColorAt(i, mix('#1b2647', '#ffd89a', cl(lv)));
      charco.setColorAt(i, mix('#05091a', '#c9782c', cl(on)).multiplyScalar(.85 + chasq * .6));
      hc[i * 3] = .85 * lv; hc[i * 3 + 1] = .46 * lv; hc[i * 3 + 2] = .17 * lv;
    }
    lamp.instanceColor.needsUpdate = charco.instanceColor.needsUpdate = true; haloG.attributes.color.needsUpdate = true;
    lineaC.userData.corta(d / ruta.L); brilloC.userData.corta(d / ruta.L);
    p = ruta.en(d); puntaC.position.copy(p).y += .2; punta2.position.copy(puntaC.position); luzPunta.position.copy(p).y = 1.4;
    luna.position.set(f.x - 40, 60, f.z + 30); luna.target.position.copy(f);
    return [ciudad, camC];
  }

  /* =============== MURALLA =============== */
  var mundo = new T.Scene(); mundo.fog = new T.FogExp2(col('#3a4a6c'), .0046);
  var cieloM = cielo(); mundo.add(cieloM);
  var monte = new T.Group(); mundo.add(monte);

  var curva = new T.CatmullRomCurve3([[0, 40], [-12, 20], [-4, 2], [14, -12], [10, -32], [-10, -46], [-14, -66], [2, -80], [20, -94], [16, -116], [-2, -132], [-6, -156], [10, -174], [24, -192], [10, -210], [-16, -218], [-22, -238], [-2, -254], [8, -276]].map(function (p) { return V(p[0], 0, p[1]); }));
  var NS = 1550, muro = curva.getSpacedPoints(NS);
  var F = new T.CatmullRomCurve3(curva.points.slice(0, 12)).getLength() / curva.getLength(); // el tramo original, en fracción del total
  var cresta = function (s) { return 15 + 4.6 * Math.sin(s * 21 + .6) + 2.4 * Math.sin(s * 47 + 2) + 7 * s; };
  muro.forEach(function (p, i) { var q = i / NS / F; p.y = cresta(Math.min(q, 1)) + Math.max(0, q - 1) * 5 + (q > 1 ? 3.5 * Math.sin((q - 1) * 19) : 0); });
  var largo = curva.getLength();
  var QTORRE = [.035, .2, .37, .53, .68, .83, .975, 1.13, 1.33, 1.52], ITORRE = QTORRE.map(function (q) { return Math.round(q * F * NS); });
  var enTorre = function (i, r) { return ITORRE.some(function (c) { return Math.abs(i - c) * largo / NS < r; }); };
  (function () { var y0 = muro.map(function (p) { return p.y; }); ITORRE.forEach(function (c) { muro.forEach(function (p, i) { var d = Math.abs(i - c) * largo / NS; if (d < 17) p.y = lerp(y0[c], p.y, sm(3.6, 17, d)); }); }); })();

  function ruido(x, z) { var i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; var h = function (a, b) { var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz); return lerp(lerp(h(i, j), h(i + 1, j), fx), lerp(h(i, j + 1), h(i + 1, j + 1), fx), fz); }
  function fbm(x, z) { var s = 0, a = .5; for (var k = 0; k < 5; k++) { s += a * ruido(x, z); x *= 2.07; z *= 2.07; a *= .5; } return s; }
  function cerca(x, z) { var m = 1e9, k = 0; for (var i = 0; i <= NS; i += 3) { var dx = muro[i].x - x, dz = muro[i].z - z, d = dx * dx + dz * dz; if (d < m) { m = d; k = i; } } return [Math.sqrt(m), k]; }
  function altura(x, z) {
    var q = cerca(x, z), d = q[0], c = muro[q[1]].y;
    var lejos = 2 + fbm(x * .028 + 7, z * .028) * 30 - 6;
    var k = Math.exp(-Math.pow(d / 21, 1.45));
    var rug = (fbm(x * .12, z * .12) - .5) * 9 * sm(2, 12, d);
    return lerp(lejos, c - .6 - Math.min(d, 2) * .2, k) + rug;
  }

  (function () {
    var g = new T.PlaneGeometry(440, 520, 300, 360); g.rotateX(-Math.PI / 2); g.translate(0, 0, -140);
    var p = g.attributes.position, r = azar(31);
    for (var i = 0; i < p.count; i++) { var fuera = sm(225, 275, Math.hypot(p.getX(i), p.getZ(i) + 140)); p.setY(i, lerp(altura(p.getX(i), p.getZ(i)), -45, fuera)); }
    g.computeVertexNormals();
    var n = g.attributes.normal, c = [];
    for (var j = 0; j < p.count; j++) {
      var roca = sm(.28, .5, 1 - n.getY(j)) * sm(.45, .6, fbm(p.getX(j) * .09, p.getZ(j) * .09));
      var q = mix('#232c1c', '#4a4024', ruido(p.getX(j) * .2, p.getZ(j) * .2)).lerp(col('#54483a'), roca).multiplyScalar(.85 + r() * .3);
      c.push(q.r, q.g, q.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    var m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = m.castShadow = true; monte.add(m);
    // bosque
    var NT = 36000, rr = azar(5);
    var hoja = (function () { // copa = cuatro masas redondas fundidas, normales suaves
      var v = [], nn = [], uv = [];
      [[0, 0, 0, .86], [.45, .22, .2, .55], [-.42, .1, -.25, .6], [.02, .5, -.08, .58]].forEach(function (m) {
        var g = new T.IcosahedronGeometry(m[3], 2), p = g.attributes.position;
        for (var i = 0; i < p.count; i++) { var x = p.getX(i) + m[0], y = p.getY(i) + m[1], z = p.getZ(i) + m[2]; v.push(x, y, z);
          var n = V(p.getX(i), p.getY(i), p.getZ(i)).normalize().multiplyScalar(.55).add(V(x, y, z).normalize().multiplyScalar(.45)).normalize(); nn.push(n.x, n.y, n.z); }
      });
      var G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(v, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); return G;
    })();
    var mh = new T.MeshLambertMaterial({ color: 0xffffff });
    mh.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvh=(instanceMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vh; float hh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);} float nh(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.72+.56*nh(vh*5.5);');
    };
    var b = new T.InstancedMesh(hoja, mh, NT), o = new T.Object3D(), puestos = 0;
    while (puestos < NT) {
      var x = (rr() - .5) * 190, z = 60 - rr() * 340, q2 = cerca(x, z);
      if (q2[0] < 3.6) continue;
      var esc = .32 + rr() * .6;
      o.position.set(x, altura(x, z) + esc * .5, z); o.scale.set(esc, esc * (1 + rr() * .7), esc); o.rotation.y = rr() * 6; o.updateMatrix();
      b.setMatrixAt(puestos, o.matrix); b.setColorAt(puestos, mix('#223022', '#4e4028', rr() * rr())); puestos++;
    }
    b.castShadow = true; b.receiveShadow = false; b.frustumCulled = false; monte.add(b);
  })();

  var piedra = lienzo2d(512, 256, function (g, w, h) {
    var r = azar(41); g.fillStyle = '#6d6356'; g.fillRect(0, 0, w, h);
    for (var y = 0, f = 0; y < h; y += 32, f++) for (var x = -(f % 2) * 32; x < w; x += 64) { var v = 128 + r() * 62; g.fillStyle = 'rgb(' + (v + 8 | 0) + ',' + (v | 0) + ',' + (v - 14 | 0) + ')'; g.fillRect(x + 2, y + 2, 60, 28); g.fillStyle = 'rgba(255,240,214,.18)'; g.fillRect(x + 2, y + 2, 60, 3); }
    for (var i = 0; i < 5000; i++) { g.fillStyle = 'rgba(40,30,20,' + r() * .28 + ')'; g.fillRect(r() * w, r() * h, 3, 3); }
  });
  piedra.wrapS = piedra.wrapT = T.RepeatWrapping;
  var matMuro = new T.MeshLambertMaterial({ map: piedra, color: 0xd2c4ae, side: T.DoubleSide });
  var matPiso = new T.MeshLambertMaterial({ map: piedra, color: 0x95877a, side: T.DoubleSide });
  var ANCHO = 3.6, ALTO = 3.0;
  var lado = [], escalon = [];
  for (var i = 0; i <= NS; i++) { var a = muro[Math.max(0, i - 1)], b = muro[Math.min(NS, i + 1)]; lado.push(V(-(b.z - a.z), 0, b.x - a.x).normalize()); escalon.push(Math.round((muro[i].y + ALTO) / .42) * .42); }
  var muros = [];
  function cinta(fa, fb, uvk, mat) {
    var v = [], uv = [], idx = [];
    for (var i = 0; i < NS; i++) {
      var u0 = i / NS * largo / uvk, u1 = (i + 1) / NS * largo / uvk, n = v.length / 3;
      var A = fa(i, escalon[i]), B = fb(i, escalon[i]), C = fa(i + 1, escalon[i]), D = fb(i + 1, escalon[i]);
      [A, B, C, D].forEach(function (p) { v.push(p.x, p.y, p.z); });
      uv.push(u0, 0, u0, 1, u1, 0, u1, 1); idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    var m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; monte.add(m); muros.push(m); return m;
  }
  var borde = function (i, s, y) { return muro[i].clone().addScaledVector(lado[i], s * ANCHO / 2).setY(y); };
  [-1, 1].forEach(function (s) { cinta(function (i) { return borde(i, s * 1.18, muro[i].y - 4); }, function (i, y) { return borde(i, s, y); }, 7, matMuro); });
  cinta(function (i, y) { return borde(i, -1, y); }, function (i, y) { return borde(i, 1, y); }, 4, matPiso);
  // contrahuellas de los escalones
  (function () { var v = [], uv = []; for (var i = 1; i <= NS; i++) if (escalon[i] !== escalon[i - 1]) { var a = borde(i, -1, escalon[i - 1]), b = borde(i, 1, escalon[i - 1]), c = borde(i, -1, escalon[i]), d = borde(i, 1, escalon[i]); [a, b, c, b, d, c].forEach(function (p) { v.push(p.x, p.y, p.z); }); uv.push(0, 0, 1, 0, 0, .12, 1, 0, 1, .12, 0, .12); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); monte.add(new T.Mesh(g, new T.MeshLambertMaterial({ map: piedra, color: 0x6e6458, side: T.DoubleSide }))); })();
  var almena = new T.BoxGeometry(.42, .85, .68); almena.translate(0, .42, 0);
  var matAlm = new T.MeshLambertMaterial({ map: piedra, color: 0xddd0ba });
  (function () {
    var cada = Math.max(1, Math.round(1.2 / (largo / NS))), n = Math.floor(NS / cada), m = new T.InstancedMesh(almena, matAlm, n * 2), o = new T.Object3D(), k = 0;
    for (var i = 0; i < n * cada; i += cada) [-1, 1].forEach(function (s) { o.position.copy(borde(i, s * .95, escalon[i])); o.rotation.y = Math.atan2(muro[i + 1].x - muro[i].x, muro[i + 1].z - muro[i].z); if (enTorre(i, 3.4)) o.scale.set(0, 0, 0); else o.scale.set(1, 1, 1); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; monte.add(m); muros.push(m);
  })();

  // Torres de vigía. La línea pasa por el adarve, atravesando el arco, y la torre se enciende.
  var torres = [], solidos = [], STORRE = QTORRE.map(function (q) { return q * F; });
  var vano = lienzo2d(64, 96, function (g) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(8, 96); g.lineTo(8, 34); g.arc(32, 34, 24, Math.PI, 0); g.lineTo(56, 96); g.fill(); });
  STORRE.forEach(function (s) {
    var i = Math.round(s * NS), g = new T.Group(), y = escalon[i];
    g.position.set(muro[i].x, 0, muro[i].z); g.rotation.y = Math.atan2(muro[i + 1].x - muro[i - 1].x, muro[i + 1].z - muro[i - 1].z);
    var tex = piedra.clone(); tex.needsUpdate = true; tex.repeat.set(1, 1.4);
    var mt = new T.MeshLambertMaterial({ map: tex, color: 0xd8c9b0 });
    var caja = function (sx, sy, sz, x, yy, z, m) { var q = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m || mt); q.position.set(x, yy, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    caja(6.2, 7, 6.2, 0, y - 3.53, 0);                // basamento
    var sh = new T.Shape(); sh.moveTo(-2.85, 0); sh.lineTo(-1.62, 0); sh.lineTo(-1.62, 1.55); sh.absarc(0, 1.55, 1.62, Math.PI, 0, true); sh.lineTo(1.62, 0); sh.lineTo(2.85, 0); sh.lineTo(2.85, 4.2); sh.lineTo(-2.85, 4.2); sh.lineTo(-2.85, 0);
    var tc = piedra.clone(); tc.needsUpdate = true; tc.repeat.set(1 / 5.7, 1.4 / 4.2);
    var cuerpo = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 5.7, bevelEnabled: false, curveSegments: 20 }), new T.MeshLambertMaterial({ map: tc, color: 0xd8c9b0 }));
    cuerpo.position.set(0, y, -2.85); cuerpo.castShadow = cuerpo.receiveShadow = true; g.add(cuerpo);
    // dovelas del arco en las dos puertas
    [-2.88, 2.88].forEach(function (z) { var a = new T.Mesh(new T.TorusGeometry(1.74, .15, 6, 24, Math.PI), mt); a.position.set(0, y + 1.55, z); g.add(a); [-1.74, 1.74].forEach(function (x) { caja(.3, 1.55, .2, x, y + .775, z); }); });
    caja(6.3, .5, 6.3, 0, y + 4.4, 0);                // cornisa
    for (var k = -2; k <= 2; k++) [-1, 1].forEach(function (e) { caja(.75, .95, .5, k * 1.35, y + 5.1, e * 2.9); caja(.5, .95, .75, e * 2.9, y + 5.1, k * 1.35); });
    caja(3.2, 1.7, 3.2, 0, y + 5.5, 0);
    var techo = new T.Mesh(new T.ConeGeometry(3, 1.3, 4), new T.MeshLambertMaterial({ color: 0x3b332c })); techo.position.y = y + 7; techo.rotation.y = Math.PI / 4; techo.castShadow = true; g.add(techo);
    var mv = new T.MeshBasicMaterial({ map: vano, transparent: true, color: 0x0d0a08 });
    var ventana = function (x, yy, z, ry, w, h) { var q = new T.Mesh(new T.PlaneGeometry(w, h), mv); q.position.set(x, yy, z); q.rotation.y = ry; g.add(q); };
    [-1.6, 0, 1.6].forEach(function (v) { ventana(v, y + 3.75, 2.87, 0, .5, .72); ventana(v, y + 3.75, -2.87, Math.PI, .5, .72); ventana(2.87, y + 2.6, v, Math.PI / 2, .8, 1.3); ventana(-2.87, y + 2.6, v, -Math.PI / 2, .8, 1.3); });
    var brillo = sprite(0xff6a2a, 11, 0); brillo.position.set(0, y + 3.2, 0); g.add(brillo);
    monte.add(g); g.children.forEach(function (q) { if (q.isMesh && q.material !== mv) solidos.push(q); }); torres.push({ s: s, mv: mv, brillo: brillo });
  });

  // Línea roja: tramo de ciudad (llega desde abajo de cuadro) + lomo de la muralla.
  var previo = camino([V(10, 1, 118), V(3, 4, 92), V(9, 9, 70), V(2, muro[0].y * .72, 52), V(0, escalon[0] + .2, 40)], 1);
  var alto = muro.map(function (p, i) { return V(p.x, escalon[i] + .55, p.z); });
  var suave = alto.map(function (p, i) { var s = 0, n = 0; for (var k = -4; k <= 4; k++) { var q = alto[i + k]; if (q) { s += q.y; n++; } } return V(p.x, Math.max(p.y, s / n), p.z); });
  var via = camino(suave, .7);
  var lineaP = tubo(previo.p, .34, 0xff3b1f, 1), brilloP = tubo(previo.p, 1.1, 0xff3b1f, .2, true);
  // Sobre la muralla la línea es una cinta plana, de ancho constante, a 5 cm del piso (con sus contrahuellas).
  // rampa continua que apoya sobre los escalones: sin quiebres ni huecos entre peldaños
  var yPiso = escalon.map(function (y, i) { var s = 0, n = 0; for (var k = -6; k <= 6; k++) { var q = escalon[i + k]; if (q !== undefined) { s += q; n++; } } return Math.max(s / n + .2, y + .06, (i ? escalon[i - 1] : y) + .06); });
  function franja(i0, medio, sube, mat) {
    var v = [], uv = [], idx = [];
    for (var i = i0; i <= NS; i++) [-1, 1].forEach(function (s) { var p = muro[i].clone().addScaledVector(lado[i], s * medio); v.push(p.x, yPiso[i] + sube, p.z); uv.push(0, (s + 1) / 2); });
    for (var j = 0; j < NS - i0; j++) { var n = j * 2; idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    var m = new T.Mesh(g, mat); m.frustumCulled = false;
    m.userData.hasta = function (n) { g.setDrawRange(0, Math.max(0, Math.min(NS, n) - i0) * 6); };
    return m;
  }
  var matNucleo = new T.MeshBasicMaterial({ color: 0xff3b1f, side: T.DoubleSide, fog: false });
  var matHalo = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u; void main(){ float k=1.-abs(u.y*2.-1.); gl_FragColor=vec4(vec3(1.,.231,.122)*.5*k*k,1.); }' });
  var lineaM = franja(0, .34, 0, matNucleo), brilloM = franja(0, 1.1, -.015, matHalo);
  var puntaM = sprite(0xff5a35, 6.5), puntaM2 = sprite(0xffe6dc, 2);
  // la punta va sin prueba de profundidad (así no la corta el piso) y se oculta si una torre la tapa
  puntaM.material.depthTest = puntaM2.material.depthTest = false;
  mundo.add(lineaP, brilloP, lineaM, brilloM, puntaM, puntaM2);
  var rayo = new T.Raycaster();
  // ¿se ve el piso del adarve en el índice i? (ni torre, ni muro, ni almena en el medio)
  function seVe(i, cam, oclusores) {
    var p = muro[Math.max(0, i)].clone(); p.y = yPiso[Math.max(0, i)] + .12;
    var d = p.sub(cam.position), L = d.length(); rayo.set(cam.position, d.normalize()); rayo.far = L - .4;
    return !rayo.intersectObjects(oclusores, false).length;
  }
  var I0 = Math.floor(NS * F * .975), sigue = franja(I0, .34, .005, matNucleo); mundo.add(sigue);

  // Crestas lejanas en capas de bruma.
  var capas = [];
  [[285, 0, 26, 1], [325, 6, 34, 2], [375, 14, 44, 3], [435, 22, 56, 4]].forEach(function (c) {
    var R_ = c[0], N_ = 900, v = [], col_ = [], idx = [];
    for (var i = 0; i <= N_; i++) {
      var a = (i % N_) / N_ * Math.PI * 2, x = Math.sin(a) * R_, z = Math.cos(a) * R_;
      var alto_ = c[1] + (fbm(x * .017 + c[3] * 13, z * .017 + c[3] * 7) - .5) * c[2] * 1.5;
      [alto_, alto_ - 34, -260].forEach(function (y, j) { v.push(x, y, z - 140); var k = [.55, 1, 1][j]; col_.push(k, k, k); });
      if (i < N_) for (var j = 0; j < 2; j++) { var n = i * 3 + j; idx.push(n, n + 1, n + 3, n + 3, n + 1, n + 4); }
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col_, 3)); g.setIndex(idx);
    var m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: true })); m.frustumCulled = false; monte.add(m); capas.push(m);
  });
  // Ciudad que se deshace (11–12,45 s): fachadas con relieve, luz de borde del amanecer y ventanas encendidas variadas.
  var matEdif = new T.ShaderMaterial({ uniforms: { luz: { value: 1 }, k: { value: 1 } }, vertexShader: [
    'varying vec3 p; varying vec3 nl; varying vec3 es; varying float id;',
    'void main(){ p=position; nl=normal; es=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));',
    ' id=fract(sin(dot(modelMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453); vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; }'].join('\n'),
    fragmentShader: [
    'varying vec3 p; varying vec3 nl; varying vec3 es; varying float id; uniform float luz,k;',
    'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}',
    'void main(){ float lat=step(.5,abs(nl.x)); float an=mix(es.x,es.z,lat); float u=(mix(p.x,p.z,lat)+.5)*an; float y=p.y*es.y; float top=(1.-p.y)*es.y;',
    ' vec3 base=mix(vec3(.085,.095,.17),vec3(.17,.12,.17),id); base=mix(base,vec3(.10,.15,.24),step(.66,id));',
    ' base*=.72+.55*p.y; base+=(h(floor(vec2(u,y)*9.))-.5)*.025;',
    ' float lado=lat*step(0.,-nl.x*sign(es.x))+0.; float alsol=lat; base+=alsol*vec3(.20,.075,.035)*(.35+p.y);',
    ' vec2 cel=vec2(.62,.86); vec2 g=vec2(u,y)/cel; vec2 c=floor(g), f=fract(g);',
    ' float v=step(.2,f.x)*step(f.x,.8)*step(.24,f.y)*step(f.y,.8)*step(.35,u)*step(u,an-.35)*step(.45,top);',
    ' float q=h(c+id*97.); vec3 vid=mix(vec3(.035,.05,.10),vec3(.20,.16,.24),f.y);',
    ' if(q>.80) vid=vec3(1.,.70,.36)*(.55+.45*h(c.yx+id)); else if(q>.74) vid=vec3(.56,.68,1.)*(.45+.35*h(c.yx)); else if(q>.68) vid=vec3(.62,.30,.16);',
    ' vec3 col=mix(base,vid,v);',
    ' col+=vec3(.05,.045,.06)*step(.92,f.y)*(1.-v);',
    ' col+=vec3(.03)*step(.9,fract(u/(cel.x*3.)));',
    ' float rim=smoothstep(.34,.0,top); col+=vec3(1.,.48,.24)*rim*luz*.95;',
    ' float ar=smoothstep(.13,.0,min(u,an-u)); col+=vec3(.85,.34,.20)*ar*(.25+.6*p.y*p.y)*luz;',
    ' if(nl.y>.5) col=vec3(.34,.17,.15)*(.7+.3*id);',
    ' gl_FragColor=vec4(min(col,vec3(1.))*k,1.); }'].join('\n') });
  var siluetas = new T.Group(); mundo.add(siluetas);
  (function () {
    var r = azar(71), oscuro = new T.MeshBasicMaterial({ color: 0x0b1020, fog: false });
    for (var f = 0; f < 3; f++) for (var x = -64; x < 66; x += 4 + r() * 2.5) {
      var h = 8 + r() * r() * 24 + f * 3, z = 44 - f * 13 + r() * 6, w = 3 + r() * 3.2;
      // hueco en el centro para que el sol quede entero sobre las azoteas
      var centro = sm(9, 19, Math.abs(x) - w / 2); h = lerp(Math.min(h, 9 + r() * 4 + f), h, centro);
      var rr = r();
      var q = new T.Mesh(cubo, matEdif); q.position.set(x, -4, z); q.userData = { h: h, w: w, r: rr, base: 0 }; siluetas.add(q);
      if (rr > .42) { var c = new T.Mesh(cubo, matEdif); c.position.set(x + (r() - .5) * w * .3, -4, z); c.userData = { h: 1.2 + r() * 2, w: w * (.4 + r() * .25), r: rr, base: h }; siluetas.add(c); }
      if (rr > .7) { var an = new T.Mesh(cubo, matEdif); an.position.set(x, -4, z); an.userData = { h: 3 + r() * 3, w: .18, r: rr, base: h }; siluetas.add(an); }
    }
    var piso = new T.Mesh(new T.PlaneGeometry(400, 120), oscuro); piso.rotation.x = -Math.PI / 2; piso.position.set(0, -3.6, 80); siluetas.add(piso); siluetas.userData.piso = piso;
  })();

  var hemi = new T.HemisphereLight(0x8ea6da, 0x4a3a26, .7); mundo.add(hemi);
  var sol = new T.DirectionalLight(0xffb45a, 1.5); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
  var s2 = sol.shadow.camera; s2.left = s2.bottom = -75; s2.right = s2.top = 75; s2.far = 420; sol.shadow.bias = -.0006; sol.shadow.normalBias = .25; mundo.add(sol, sol.target);
  var disco = new T.Sprite(new T.SpriteMaterial({ map: lienzo2d(256, 256, function (g) { var r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,150,80,.3)'); r.addColorStop(.42, 'rgba(255,130,60,.2)'); r.addColorStop(1, 'rgba(255,90,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false, fog: false })); mundo.add(disco);
  var luzP = new T.PointLight(0xff3b1f, 1.3, 18, 2); mundo.add(luzP);
  var polvo = (function () { var r = azar(81), n = 700, p = new Float32Array(n * 3), g = new T.BufferGeometry(); for (var i = 0; i < n; i++) p.set([(r() - .5) * 90, r() * 45, (r() - .5) * 90], i * 3); g.setAttribute('position', new T.BufferAttribute(p, 3)); var o = new T.Points(g, new T.PointsMaterial({ map: halo, size: .55, color: 0xffc47a, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })); mundo.add(o); return o; })();

  var camM = new T.PerspectiveCamera(46, W / H, .5, 2000);
  // avance de la línea sobre la muralla (0..1): tranquilo, llega a la última torre a los 24,4 s
  function avance(t) { var u = cl((t - 13.4) / 11); return F * .975 * (u * .85 + .15 * u * u * (3 - 2 * u)); }
  function enS(s) { return via.en(cl(s) * via.L); }
  // La cámara apunta siempre a la punta (suavizada): queda centrada, a 2/3 de alto, y nunca sale de cuadro.
  function ancla(t) { var s = avance(t), a = V(0, 0, 0), n = 0; for (var k = -.024; k <= .03; k += .006) { a.add(enS(s + k * F)); n++; } return a.divideScalar(n); }
  // [t, atrás, costado, altura, y en pantalla de la punta]
  var VUELO = [[13.4, 46, 26, 14, 1430], [14.4, 43, 23, 18, 1420], [15.4, 30, 13, 43, 1390], [16.2, 25, 8, 25, 1360], [18.1, 9, -9, 27, 1180], [20.3, 25, -34, 11, 1370], [22.2, 42, -20, 23, 1450], [24.6, 84, 8, 40, 1500], [25.6, 88, 10, 42, 1500]];
  function vuelo(t) {
    var n = VUELO.length, i = 0; while (i < n - 2 && t > VUELO[i + 1][0]) i++;
    var a = VUELO[Math.max(0, i - 1)], b = VUELO[i], c = VUELO[i + 1], d = VUELO[Math.min(n - 1, i + 2)], u = cl((t - b[0]) / (c[0] - b[0]));
    return [1, 2, 3, 4].map(function (j) {
      var m1 = (c[j] - a[j]) / (c[0] - a[0]) * (c[0] - b[0]), m2 = (d[j] - b[j]) / (d[0] - b[0]) * (c[0] - b[0]), u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c[j] + (u3 - u2) * m2;
    });
  }
  function camSeg(t) {
    var s = avance(t), a = ancla(t), v = vuelo(t);
    var dir = enS(s + .13 * F).sub(enS(s - .11 * F)); dir.y = 0; dir.normalize();
    dir.lerp(V(0, 0, -1), lerp(.55, .85, sm(21, 25, t))).normalize();
    var der = V(-dir.z, 0, dir.x);
    var pos = a.clone().addScaledVector(dir, -v[0]).addScaledVector(der, v[1]); pos.y = a.y + v[2];
    var d = a.clone().sub(pos), hor = Math.hypot(d.x, d.z);
    var pitch = Math.atan2(d.y, hor) + Math.atan((v[3] - 960) / 2262), yaw = Math.atan2(d.x, d.z);
    var mira = pos.clone().add(V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(Math.max(20, hor)));
    return [pos, mira];
  }
  function murallaFrame(t) {
    var m = sm(11.55, 13.35, t), s = avance(t);
    var k = sm(12.3, 14.8, t);
    var seg = camSeg(t);
    var pos0 = V(2, 17 + (t - 11) * 1.4, 122 - (t - 11) * 3), mira0 = V(0, 24, 0);
    camM.position.copy(pos0).lerp(seg[0], k);
    camM.position.y += Math.sin(k * Math.PI) * 8;
    camM.lookAt(mira0.clone().lerp(seg[1], k)); camM.updateMatrixWorld();
    monte.scale.y = lerp(.06, 1, m); monte.position.y = lerp(-5, 0, m);
    siluetas.visible = t < 12.45;
    siluetas.children.forEach(function (q) { if (q === siluetas.userData.piso) { q.visible = t < 12.9; return; } var mm = sm(11.5 + q.userData.r * .7, 12.5 + q.userData.r * .9, t); q.scale.set(q.userData.w * (1 - mm * .5), Math.max(.01, q.userData.h * (1 - mm)), q.userData.w); q.position.y = -4 - mm * 5 + q.userData.base * (1 - mm); });
    // amanecer
    var am = sm(11.6, 14.5, t), oro = sm(11.9, 15.5, t);
    var u = cieloM.material.uniforms;
    u.horiz.value.copy(mix('#5a4f72', '#c9784e', am)); u.medio.value.copy(mix('#182a52', '#4c4f7a', am)); u.arriba.value.copy(mix('#060a1a', '#0e1530', am));
    u.t.value = t; u.solK.value = .2 + .5 * sm(11.1, 12.4, t) - .34 * sm(14, 19, t);
    // el sol se ubica en pantalla: asoma, despega a los 11,9 s y queda sobre las crestas
    var sx = t < 14.5 ? 540 : lerp(540, 690, sm(14.5, 18, t));
    var sy = t < 12.45 ? lerp(1070, 940, sm(11, 12.45, t)) : lerp(940, 735, sm(12.45, 14.4, t));
    if (t > 23.5) { sx = lerp(sx, 540, sm(23.5, 25, t)); sy = lerp(sy, 690, sm(23.5, 25, t)); }
    var dsol = V(sx / W * 2 - 1, 1 - sy / H * 2, .5).unproject(camM).sub(camM.position).normalize();
    u.sol.value.copy(dsol); u.discoR.value = .058 - .016 * sm(12.45, 14.4, t) + .014 * sm(23.5, 25.2, t);
    cieloM.position.copy(camM.position);
    disco.position.copy(camM.position).addScaledVector(dsol, 800); var dk = sm(17.5, 20, t); disco.material.opacity = dk; disco.visible = dk > 0; var ds = lerp(30, 40, sm(23.5, 25.2, t)) * 800 / 190; disco.scale.set(ds, ds, 1);
    mundo.fog.color.copy(mix('#2c3a60', '#8a6660', am));
    mundo.fog.density = lerp(.0032, .0048, am) * lerp(1, .72, sm(20, 25, t));
    var tonos = ['#120e16', '#2a1c28', '#553444', '#8a5650'], frios = ['#090f24', '#0f1834', '#182448', '#24325c'];
    capas.forEach(function (c, i) { c.material.color.copy(mix(frios[i], tonos[i], am)); });
    var foco = k > .5 ? seg[1] : V(0, 10, 0);
    sol.intensity = .35 + 1.3 * oro; sol.color.copy(mix('#ff6a3a', '#ffbd70', oro));
    sol.position.set(foco.x + 70, foco.y + 14 + 26 * oro, foco.z + 6); sol.target.position.copy(foco);
    hemi.intensity = .65 + .2 * am; hemi.color.copy(mix('#8ea6da', '#b9b4d8', am));
    // líneas
    var kp = cl((t - 10.9) / 2.5); kp = .38 + .62 * kp;
    lineaP.userData.corta(kp); brilloP.userData.corta(kp);
    var fade = 1 - sm(13.2, 13.9, t); lineaP.visible = brilloP.visible = fade > 0; lineaP.material.opacity = fade; lineaP.material.transparent = true; brilloP.material.opacity = .2 * fade;
    var sv = t < 13.4 ? 0 : s;
    var nL = Math.floor(cl(sv) * NS); lineaM.userData.hasta(nL); brilloM.userData.hasta(nL);
    var p = t < 13.4 ? previo.en(kp * previo.L) : muro[nL].clone().setY(yPiso[nL] + .12);
    if (t < 13.4) p.y += .2;
    puntaM.position.copy(p); puntaM2.position.copy(p); luzP.position.copy(p).y += 1.2;
    var lat = t > 24.4 ? 1 + .35 * Math.max(0, Math.sin((t - 24.4) * 7)) * (1 - sm(24.4, 25.6, t)) : 1; puntaM.scale.set(3.8 * lat, 3.8 * lat, 1);
    // la punta va pegada a un extremo visible: si una torre o un parapeto tapa el final de la línea,
    // línea y punta se cortan juntas en el último tramo que se ve entero
    mundo.updateMatrixWorld(true);
    var ve = 1;
    if (t >= 13.4) {
      var ocl = solidos.concat(muros), cache = {}, v = function (i) { i = Math.max(0, i); return i in cache ? cache[i] : (cache[i] = seVe(i, camM, ocl)); };
      var j_ = nL; while (j_ > 0 && nL - j_ < 260 && !(v(j_) && v(j_ - 3) && v(j_ - 7) && v(j_ - 12))) j_--;
      if (v(j_)) { p = muro[j_].clone().setY(yPiso[j_] + .12); puntaM.position.copy(p); puntaM2.position.copy(p); lineaM.userData.hasta(j_); brilloM.userData.hasta(j_); }
      else if (t > 14) ve = 0;
    }
    puntaM.material.opacity = puntaM2.material.opacity = ve;
    torres.forEach(function (T_) { var on = t < 13.4 ? 0 : sm(T_.s - .012, T_.s + .012, s); T_.mv.color.copy(mix('#0d0a08', '#ffb256', on)); T_.brillo.material.opacity = 0 * on * (.04 + .1 * Math.max(0, 1 - Math.abs(s - T_.s) / .05)); });
    polvo.position.set(camM.position.x, camM.position.y - 30, camM.position.z - 55 + Math.sin(t * .2) * 3); polvo.rotation.y = t * .012; polvo.material.opacity = .5 * oro;
    sigue.visible = t > 19.5; sigue.userData.hasta(I0 + Math.floor((NS - I0) * sm(20.5, 24.6, t)));
    return [mundo, camM];
  }

  /* =============== EL ÚLTIMO FAROL (33,25–38) =============== */
  var calle = new T.Scene(), obj = new T.Scene(); // obj = lo que se refleja en el piso
  var camF = new T.PerspectiveCamera(30, W / H, .5, 400); camF.position.set(0, 6, 28); camF.lookAt(0, 6, 0); camF.setViewOffset(W, H, 0, 278, W, H);
  var rtR = new T.WebGLRenderTarget(W, H, { samples: 4 });
  var farol = new T.Group(); obj.add(farol);
  var hierro = new T.MeshStandardMaterial({ color: 0x262c3a, metalness: .55, roughness: .38, transparent: true, side: T.DoubleSide });
  function torno(perfil, seg, estrias) {
    var g = new T.LatheGeometry(perfil.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 48);
    if (estrias) { var p = g.attributes.position; for (var i = 0; i < p.count; i++) { var y = p.getY(i); if (y > .75 && y < 1.62) { var a = Math.atan2(p.getX(i), p.getZ(i)), f = 1 - .11 * Math.pow(Math.abs(Math.sin(a * 6)), .5); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } } g.computeVertexNormals(); }
    var m = new T.Mesh(g, hierro); farol.add(m); return m;
  }
  torno([[0, 0], [.78, 0], [.8, .2], [.66, .28], [.68, .44], [.5, .56], [.47, .7], [.46, .76], [.34, 1.6], [.43, 1.68], [.43, 1.78], [.27, 1.9], [.32, 2.05], [.3, 2.14], [.16, 2.3], [.14, 2.5], [.105, 5.9], [.2, 5.98], [.2, 6.08], [.12, 6.16], [.3, 6.34], [.3, 6.42], [.11, 6.52], [.14, 6.78], [.42, 6.9], [.6, 6.96], [0, 6.98]], 72, true);
  torno([[.98, 8.44], [1.0, 8.52], [.72, 8.62], [.5, 8.86], [.34, 9.0], [0, 9.0]], 6);
  torno([[0, 9.0], [.36, 9.0], [.36, 9.07], [.18, 9.12], [.22, 9.18], [.08, 9.24], [.14, 9.34], [.1, 9.42], [0, 9.6]], 32);
  torno([[0, 8.38], [.86, 8.38], [.86, 8.46], [0, 8.46]], 6);
  var vidrio = new T.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false });
  var cristal = new T.Mesh(new T.CylinderGeometry(.76, .55, 1.42, 6, 1, true), vidrio); cristal.position.y = 7.67; farol.add(cristal);
  for (var i6 = 0; i6 < 6; i6++) {
    var an = i6 / 6 * Math.PI * 2, A = V(Math.sin(an) * .56, 6.96, Math.cos(an) * .56), B = V(Math.sin(an) * .78, 8.4, Math.cos(an) * .78);
    var bar = new T.Mesh(new T.CylinderGeometry(.045, .045, A.distanceTo(B), 8), hierro); bar.position.copy(A).add(B).multiplyScalar(.5); bar.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); farol.add(bar);
  }
  [[.57, 6.98], [.79, 8.38]].forEach(function (q) { var a = new T.Mesh(new T.TorusGeometry(q[0], .055, 8, 6), hierro); a.rotation.x = Math.PI / 2; a.rotation.z = Math.PI / 2; a.position.y = q[1]; farol.add(a); });
  var vela = new T.Mesh(new T.CylinderGeometry(.1, .15, .48, 16), hierro); vela.position.y = 7.25; farol.add(vela);
  var llamaM = new T.MeshBasicMaterial({ color: 0xfff1cc, transparent: true });
  var llama = new T.Mesh(new T.LatheGeometry([[0, 0], [.12, .06], [.17, .2], [.13, .36], [.05, .54], [0, .72]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 32), llamaM); llama.position.y = 7.48; farol.add(llama);
  var gl1 = sprite(0xffb050, 3.2, 1), gl2 = sprite(0xff8a30, 7.5, .38); gl1.position.set(0, 7.8, .3); gl2.position.set(0, 7.75, 0); farol.add(gl1, gl2);
  var cono = new T.Mesh(new T.CylinderGeometry(.55, 3.9, 6.95, 64, 1, true), new T.ShaderMaterial({ uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying float y; varying vec3 n; varying vec3 e; void main(){ y=position.y/6.95+.5; n=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); e=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying float y; varying vec3 n; varying vec3 e; uniform float k; void main(){ float c=pow(abs(dot(normalize(n),normalize(e))),2.2); gl_FragColor=vec4(vec3(1.,.62,.28)*c*k*(.04+.24*y*y)*smoothstep(0.,.18,y),1.); }' }));
  cono.position.y = 3.48; farol.add(cono);
  var lF = new T.PointLight(0xffa850, 2.2, 14, 1.6); lF.position.set(0, 7.75, 1.1);
  var hF = new T.HemisphereLight(0x7f9ae0, 0x1a1420, .8), rimF = new T.DirectionalLight(0x8fb0ff, 1.1); rimF.position.set(-6, 8, -5);
  var rimW = new T.DirectionalLight(0xff9a66, .7); rimW.position.set(7, 4, 3); obj.add(lF, hF, rimF, rimW);
  // la línea roja sobre los adoquines, hasta el pie del farol
  var zL = function (x) { return 1.15 + 1.9 * Math.pow(Math.sin(cl(-x / 12) * Math.PI), 2) + (x < -12 ? (-12 - x) * .2 : 0); };
  var ptsF = []; for (var xf = -16; xf <= .01; xf += .4) ptsF.push(V(xf, .1, zL(xf)));
  var lineaF = tubo(ptsF, .06, 0xff3b1f, 1), brilloF = tubo(ptsF, .17, 0xff3b1f, .24, true), puntaF = sprite(0xff5a35, 2.2), punta3 = sprite(0xffe2d8, .7);
  puntaF.material.depthTest = punta3.material.depthTest = false;
  obj.add(lineaF, brilloF, puntaF, punta3);
  // fondo: cielo de alba y la calle de casas con ventanas
  var matLejos = matEdif.clone(); matLejos.uniforms.luz.value = .5;
  var fondoF = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthWrite: false, depthTest: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'void main(){ float y=1.-gl_FragCoord.y/1920.; float h=682./1920.; float k=clamp(y/h,0.,1.); vec3 c=mix(vec3(.028,.04,.095),vec3(.10,.13,.27),smoothstep(0.,.65,k)); c=mix(c,vec3(.52,.25,.22),pow(k,4.)); gl_FragColor=vec4(c,1.);}' }));
  fondoF.frustumCulled = false; fondoF.renderOrder = -2; calle.add(fondoF);
  var matMold = new T.MeshBasicMaterial({ color: 0x3a2a3a }), matSombra = new T.MeshBasicMaterial({ color: 0x0d0e1a }), matFilo = new T.MeshBasicMaterial({ color: 0x8a5348 });
  (function () {
    var r = azar(91), r2 = azar(92);
    var pieza = function (m, x, y, z, sx, sy, sz) { var q = new T.Mesh(cubo, m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); calle.add(q); return q; };
    for (var f = 0; f < 2; f++) for (var x = -34; x < 34; x += 3.4 + r() * 2) {
      var w = 3 + r() * 2.6, h = 2.6 + r() * 4.5 + f * 1.5 + Math.abs(x) * .16, z = -44 - f * -12 - r() * 3;
      var H_ = h * (f ? .7 : 1.15) * (.68 + r2() * .66), fz = z + 1;
      pieza(matLejos, x, 0, z, w, H_, 2);
      // cornisa de coronación con filo de luz
      pieza(matMold, x, H_, z, w + .42, .24, 2.4); pieza(matFilo, x, H_ + .24, z, w + .5, .07, 2.46);
      pieza(matMold, x, H_ - .5, z, w + .16, .08, 2.16);
      pieza(matMold, x, 1.72, z, w + .24, .14, 2.2);
      // balcones alineados con las ventanas
      var cols = Math.floor((w - .7) / .62), modo = Math.floor(r2() * 3);
      for (var y = 3; y * .86 < H_ - 1.4; y += 1 + (modo === 2 ? 1 : 0)) for (var c = 1; c < cols; c += 1) {
        if (modo === 0 ? (c % 3 !== 1) : modo === 1 ? (c !== Math.floor(cols / 2)) : (c !== 1 && c !== cols - 1)) continue;
        var bx = x - w / 2 + (c + .5) * .62, by = y * .86 + .08, bw = modo === 1 ? 1.75 : .72;
        pieza(matSombra, bx, by - .12, fz + .12, bw * .9, .12, .2);
        pieza(matFilo, bx, by, fz + .22, bw, .07, .46);
        pieza(matSombra, bx, by + .34, fz + .43, bw, .045, .05);
        for (var b = 0; b <= Math.round(bw / .18); b++) pieza(matSombra, bx - bw / 2 + b * bw / Math.round(bw / .18), by + .07, fz + .43, .03, .28, .03);
      }
      // remates: ático retirado, tanque o antena
      var q = r2();
      if (q < .34) { var aw = w * .55, ah = .9 + r2() * 1.3; pieza(matLejos, x + (r2() - .5) * w * .25, H_ + .3, z, aw, ah, 1.6); }
      else if (q < .62) { var tx = x + (r2() - .5) * w * .4; [-.35, .35].forEach(function (d) { pieza(matSombra, tx + d, H_ + .3, fz - .3, .08, .6, .08); }); var tq = new T.Mesh(tanque, matMold); tq.position.set(tx, H_ + .9, fz - .3); tq.scale.set(1, .85, 1); calle.add(tq); var ct = new T.Mesh(new T.ConeGeometry(.6, .35, 12), matSombra); ct.position.set(tx, H_ + 1.92, fz - .3); calle.add(ct); }
      else if (q < .82) { var ax = x + (r2() - .5) * w * .6; pieza(matSombra, ax, H_ + .3, fz - .4, .05, 1.6, .05); pieza(matSombra, ax, H_ + 1.5, fz - .4, .55, .04, .04); }
    }
  })();
  var piso = new T.ShaderMaterial({ uniforms: { ref: { value: rtR.texture }, on: { value: 1 }, lin: { value: 1 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: [
      'varying vec3 w; uniform sampler2D ref; uniform float on,lin;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
      'void main(){ vec2 p=w.xz; vec2 g=p/vec2(.92,.66); float fila=floor(g.y); g.x+=mod(fila,2.)*.5+h(vec2(fila,3.))*.3; vec2 id=floor(g), f=fract(g)-.5;',
      ' vec2 a=abs(f)*2.; float d=pow(pow(a.x,5.)+pow(a.y,5.),.2); float piedra=1.-smoothstep(.82,.98,d);',
      ' vec3 N=normalize(vec3(f.x*pow(a.x,3.)*1.6+(n(p*7.)-.5)*.35,1.,f.y*pow(a.y,3.)*1.6+(n(p*7.+9.)-.5)*.35));',
      ' float charco=smoothstep(.50,.62,n(p*.33+vec2(4.2,1.3))*.75+n(p*1.1)*.25); charco=max(charco,1.-smoothstep(1.2,2.6,length((p-vec2(-.6,3.4))*vec2(.42,.8))));',
      ' vec3 alb=mix(vec3(.018,.02,.03),vec3(.115,.12,.165)*(.6+.8*h(id))+n(p*14.)*.035,piedra);',
      ' N=normalize(mix(N,vec3(0.,1.,0.),charco));',
      ' vec3 L=vec3(0.,7.75,0.)-w; float dl=length(L); L/=dl; vec3 E=normalize(cameraPosition-w); float dp=length(p); float pozo=exp(-dp*dp/22.);',
      ' vec3 c=alb*(vec3(.55,.66,1.)*.85+vec3(1.,.62,.28)*on*(max(dot(N,L),0.)*7.*pozo+.15));',
      ' float sp=pow(max(dot(N,normalize(L+E)),0.),40.); c+=vec3(1.,.66,.32)*sp*on*(.5*piedra*(1.-charco))*exp(-dp*.09);',
      ' c+=vec3(.20,.26,.46)*pow(max(dot(N,normalize(normalize(vec3(-.2,.25,-1.))+E)),0.),18.)*piedra*.45;',
      ' float x=min(p.x,0.); float zl=1.15+1.9*pow(sin(clamp(-x/12.,0.,1.)*3.14159),2.)+max(0.,-12.-x)*.2; float dr=length(vec2(p.x-x,p.y-zl));',
      ' c+=vec3(1.,.20,.10)*lin*(exp(-dr*2.4)*(.10+alb*3.+sp*.5));',
      ' vec2 uv=gl_FragCoord.xy/vec2(1080.,1920.); vec2 dis=N.xz*.022*(1.-charco)+vec2(n(p*2.3)-.5,n(p*2.3+5.)-.5)*.004;',
      ' vec3 r=texture2D(ref,uv+dis).rgb; r+=texture2D(ref,uv+dis+vec2(0.,.006)).rgb+texture2D(ref,uv+dis-vec2(0.,.006)).rgb; r=mix(r/3.,texture2D(ref,uv+dis).rgb,charco);',
      ' vec3 cielo=mix(vec3(.07,.09,.19),vec3(.36,.19,.19),smoothstep(6.,40.,-p.y+10.));',
      ' c=mix(c,c*.3+cielo*.5,charco); c+=r*mix(.16*piedra,.72,charco);',
      ' c=mix(c,vec3(.34,.18,.19),smoothstep(12.,44.,-p.y));',
      ' gl_FragColor=vec4(c,1.); }'].join('\n') });
  var suelo3 = new T.Mesh(new T.PlaneGeometry(120, 66), piso); suelo3.rotation.x = -Math.PI / 2; suelo3.position.z = -11; calle.add(suelo3);
  function farolFrame(t) {
    var on = 1 - sm(34.95, 35.03, t), va = 1 - sm(35.15, 35.7, t), pulso = 1 + .03 * Math.sin(t * 23) * Math.sin(t * 7.3);
    lF.intensity = 2.2 * on * pulso; llamaM.opacity = on; llama.scale.set(1, pulso * pulso, 1);
    gl1.material.opacity = on * va; gl2.material.opacity = .38 * on * va * pulso; vidrio.opacity = (.04 + .3 * on) * va; cono.material.uniforms.k.value = on * va;
    hierro.opacity = va; farol.visible = va > .001;
    var k = .62 + .38 * sm(33.25, 34.1, t), fin = sm(35, 35.9, t);
    lineaF.userData.corta(k); brilloF.userData.corta(k);
    var p = ptsF[Math.min(ptsF.length - 1, Math.floor(k * (ptsF.length - 1)))]; puntaF.position.copy(p); punta3.position.copy(p); puntaF.material.opacity = 1 - .45 * fin; punta3.material.opacity = 1 - .25 * fin;
    piso.uniforms.on.value = on; piso.uniforms.lin.value = 1; matLejos.uniforms.k.value = 1 - .68 * fin; matMold.color.set(0x3a2a3a).multiplyScalar(1 - .68 * fin); matFilo.color.set(0x8a5348).multiplyScalar(1 - .68 * fin); matSombra.color.set(0x0d0e1a).multiplyScalar(1 - .5 * fin);
    camF.zoom = 1 + .012 * sm(33.25, 35, t) - .012 * sm(35, 35.4, t); camF.updateProjectionMatrix();
    // reflejo: la misma escena dada vuelta sobre el piso
    obj.scale.y = -1; obj.updateMatrixWorld(true);
    R.setRenderTarget(rtR); R.setClearColor(0x000000, 1); R.clear(); R.render(obj, camF);
    obj.scale.y = 1; obj.updateMatrixWorld(true);
    R.setClearColor(0x0a0a0b, 1);
    return [calle, camF, obj];
  }

  /* =============== resplandor y color =============== */
  var rt = new T.WebGLRenderTarget(W, H, { samples: 4 });
  var chicos = [[270, 480], [135, 240]].map(function (d) { return [new T.WebGLRenderTarget(d[0], d[1]), new T.WebGLRenderTarget(d[0], d[1])]; });
  var cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), esc2 = new T.Scene(); esc2.add(quad);
  var VS = 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}';
  var brillo = new T.ShaderMaterial({ uniforms: { a: { value: null } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D a; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i+=2) for(int j=-1;j<=1;j+=2) c+=texture2D(a,v+vec2(float(i)/1080.,float(j)/1920.)).rgb; c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.72,1.05,l),1.); }' });
  var borr = new T.ShaderMaterial({ uniforms: { a: { value: null }, d: { value: new T.Vector2() } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D a; uniform vec2 d; void main(){ vec3 c=texture2D(a,v).rgb*.227; c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316; c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.07; gl_FragColor=vec4(c,1.); }' });
  var junta = new T.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, c: { value: null }, oscuro: { value: 1 }, mur: { value: 0 } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D a,b,c; uniform float oscuro,mur; void main(){ vec2 q=v-.5; vec3 k; float ab=dot(q,q)*.0035*(1.-mur); k.r=texture2D(a,v+q*ab).r; k.g=texture2D(a,v).g; k.b=texture2D(a,v-q*ab).b; float bk=mix(.45,.2,mur); k+=texture2D(b,v).rgb*bk+texture2D(c,v).rgb*bk; k=mix(k,mix(k,.74+.19*(1.-exp(-(k-.74)/.19)),step(.74,k)),mur); k=min(k,vec3(1.)); k=mix(k,k*k*(3.-2.*k),.22); k*=oscuro; if(mur>.5 && k.b>k.r-.03) k.g=min(k.g,max(k.r+.4*(k.b-k.r)-.028,0.)); gl_FragColor=vec4(k,1.); }' });
  function pasada(mat, dest) { quad.material = mat; R.setRenderTarget(dest); R.render(esc2, cam2); }

  window.lienzoRender = function (t) {
    var q;
    if (t < 7.05) q = ciudadFrame(t);
    else if (t >= 10.9 && t < 29.6) q = murallaFrame(t);
    else if (t >= 33.2) q = farolFrame(t);
    else { R.setRenderTarget(null); R.setClearColor(0x0a0a0b, 1); R.clear(); return; }
    R.setRenderTarget(rt); R.clear(); R.render(q[0], q[1]);
    if (q[2]) { R.autoClear = false; R.render(q[2], q[1]); R.autoClear = true; }
    brillo.uniforms.a.value = rt.texture; pasada(brillo, chicos[0][0]);
    chicos.forEach(function (par, n) {
      var w = par[0].width, h = par[0].height;
      if (n) { borr.uniforms.a.value = chicos[n - 1][0].texture; borr.uniforms.d.value.set(0, 0); pasada(borr, par[0]); }
      for (var i = 0; i < 2; i++) { borr.uniforms.a.value = par[0].texture; borr.uniforms.d.value.set(1 / w, 0); pasada(borr, par[1]); borr.uniforms.a.value = par[1].texture; borr.uniforms.d.value.set(0, 1 / h); pasada(borr, par[0]); }
    });
    junta.uniforms.a.value = rt.texture; junta.uniforms.b.value = chicos[0][0].texture; junta.uniforms.c.value = chicos[1][0].texture;
    junta.uniforms.mur.value = t >= 10.9 && t < 29.6 ? 1 : 0;
    junta.uniforms.oscuro.value = t > 33 ? 1 : 1 - .7 * sm(25.2, 26.6, t);
    pasada(junta, null);
  };
})();
