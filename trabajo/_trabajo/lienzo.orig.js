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
        ' c+=solK*(vec3(1.,.36,.10)*exp(-a*3.6)*.55+vec3(1.,.66,.28)*exp(-a*11.)*.6);',
        ' float nb=smoothstep(.48,.82,fbm(vec2(atan(v.x,-v.z)*3.2+t*.006,y*26.)));',
        ' float banda=smoothstep(.01,.06,y)*(1.-smoothstep(.16,.34,y));',
        ' c=mix(c,mix(vec3(.10,.13,.24),vec3(1.,.50,.24),solK*exp(-a*2.2)),nb*banda*.6);',
        ' float disco=smoothstep(discoR+.0016,discoR-.0016,a);',
        ' vec3 dc=mix(vec3(1.,.23,.12),vec3(1.,.86,.55),smoothstep(.05,.14,normalize(sol).y));',
        ' c=mix(c,dc*1.25,disco*step(.001,solK));',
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

  var curva = new T.CatmullRomCurve3([[0, 40], [-12, 20], [-4, 2], [14, -12], [10, -32], [-10, -46], [-14, -66], [2, -80], [20, -94], [16, -116], [-2, -132], [-6, -156]].map(function (p) { return V(p[0], 0, p[1]); }));
  var NS = 900, muro = curva.getSpacedPoints(NS);
  var cresta = function (s) { return 15 + 4.6 * Math.sin(s * 21 + .6) + 2.4 * Math.sin(s * 47 + 2) + 7 * s; };
  muro.forEach(function (p, i) { p.y = cresta(i / NS); });
  var largo = curva.getLength();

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
    var g = new T.PlaneGeometry(420, 420, 300, 300); g.rotateX(-Math.PI / 2); g.translate(0, 0, -90);
    var p = g.attributes.position, r = azar(31);
    for (var i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    var n = g.attributes.normal, c = [];
    for (var j = 0; j < p.count; j++) {
      var roca = sm(.28, .5, 1 - n.getY(j)) * sm(.45, .6, fbm(p.getX(j) * .09, p.getZ(j) * .09));
      var q = mix('#232c1c', '#4a4024', ruido(p.getX(j) * .2, p.getZ(j) * .2)).lerp(col('#7d6a54'), roca).multiplyScalar(.85 + r() * .3);
      c.push(q.r, q.g, q.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    var m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = m.castShadow = true; monte.add(m);
    // bosque
    var NT = 30000, hoja = new T.IcosahedronGeometry(1, 1), pos = hoja.attributes.position, rr = azar(5);
    for (var a = 0; a < pos.count; a++) { var f = .72 + .56 * ruido(pos.getX(a) * 3.1 + pos.getY(a) * 2, pos.getZ(a) * 3.3); pos.setXYZ(a, pos.getX(a) * f, pos.getY(a) * f, pos.getZ(a) * f); }
    var nn = hoja.attributes.normal; for (var a2 = 0; a2 < pos.count; a2++) { var vn = V(pos.getX(a2), pos.getY(a2), pos.getZ(a2)).normalize(); nn.setXYZ(a2, vn.x, vn.y, vn.z); }
    var b = new T.InstancedMesh(hoja, new T.MeshLambertMaterial({ color: 0xffffff }), NT), o = new T.Object3D(), puestos = 0;
    while (puestos < NT) {
      var x = (rr() - .5) * 190, z = 60 - rr() * 260, q2 = cerca(x, z);
      if (q2[0] < 3.6) continue;
      var esc = .32 + rr() * .6;
      o.position.set(x, altura(x, z) + esc * .5, z); o.scale.set(esc, esc * (1 + rr() * .7), esc); o.rotation.y = rr() * 6; o.updateMatrix();
      b.setMatrixAt(puestos, o.matrix); b.setColorAt(puestos, mix('#1c2e1c', '#6a5222', rr() * rr())); puestos++;
    }
    b.castShadow = b.receiveShadow = true; b.frustumCulled = false; monte.add(b);
  })();

  var piedra = lienzo2d(512, 256, function (g, w, h) {
    var r = azar(41); g.fillStyle = '#6d6356'; g.fillRect(0, 0, w, h);
    for (var y = 0, f = 0; y < h; y += 32, f++) for (var x = -(f % 2) * 32; x < w; x += 64) { var v = 128 + r() * 62; g.fillStyle = 'rgb(' + (v + 8 | 0) + ',' + (v | 0) + ',' + (v - 14 | 0) + ')'; g.fillRect(x + 2, y + 2, 60, 28); g.fillStyle = 'rgba(255,240,214,.18)'; g.fillRect(x + 2, y + 2, 60, 3); }
    for (var i = 0; i < 5000; i++) { g.fillStyle = 'rgba(40,30,20,' + r() * .28 + ')'; g.fillRect(r() * w, r() * h, 3, 3); }
  });
  piedra.wrapS = piedra.wrapT = T.RepeatWrapping;
  var matMuro = new T.MeshLambertMaterial({ map: piedra, color: 0xe8d9c2, side: T.DoubleSide });
  var matPiso = new T.MeshLambertMaterial({ map: piedra, color: 0x8d7f6d, side: T.DoubleSide });
  var ANCHO = 3.6, ALTO = 3.0;
  var lado = [], escalon = [];
  for (var i = 0; i <= NS; i++) { var a = muro[Math.max(0, i - 1)], b = muro[Math.min(NS, i + 1)]; lado.push(V(-(b.z - a.z), 0, b.x - a.x).normalize()); escalon.push(Math.round((muro[i].y + ALTO) / .42) * .42); }
  function cinta(fa, fb, uvk, mat) {
    var v = [], uv = [], idx = [];
    for (var i = 0; i < NS; i++) {
      var u0 = i / NS * largo / uvk, u1 = (i + 1) / NS * largo / uvk, n = v.length / 3;
      var A = fa(i, escalon[i]), B = fb(i, escalon[i]), C = fa(i + 1, escalon[i]), D = fb(i + 1, escalon[i]);
      [A, B, C, D].forEach(function (p) { v.push(p.x, p.y, p.z); });
      uv.push(u0, 0, u0, 1, u1, 0, u1, 1); idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    var m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; monte.add(m); return m;
  }
  var borde = function (i, s, y) { return muro[i].clone().addScaledVector(lado[i], s * ANCHO / 2).setY(y); };
  [-1, 1].forEach(function (s) { cinta(function (i) { return borde(i, s * 1.18, muro[i].y - 4); }, function (i, y) { return borde(i, s, y); }, 7, matMuro); });
  cinta(function (i, y) { return borde(i, -1, y); }, function (i, y) { return borde(i, 1, y); }, 4, matPiso);
  // contrahuellas de los escalones
  (function () { var v = [], uv = []; for (var i = 1; i <= NS; i++) if (escalon[i] !== escalon[i - 1]) { var a = borde(i, -1, escalon[i - 1]), b = borde(i, 1, escalon[i - 1]), c = borde(i, -1, escalon[i]), d = borde(i, 1, escalon[i]); [a, b, c, b, d, c].forEach(function (p) { v.push(p.x, p.y, p.z); }); uv.push(0, 0, 1, 0, 0, .12, 1, 0, 1, .12, 0, .12); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); monte.add(new T.Mesh(g, new T.MeshLambertMaterial({ map: piedra, color: 0x6e6458, side: T.DoubleSide }))); })();
  var almena = new T.BoxGeometry(.42, .85, .68); almena.translate(0, .42, 0);
  var matAlm = new T.MeshLambertMaterial({ map: piedra, color: 0xfff4e0 });
  (function () {
    var cada = Math.max(1, Math.round(1.2 / (largo / NS))), n = Math.floor(NS / cada), m = new T.InstancedMesh(almena, matAlm, n * 2), o = new T.Object3D(), k = 0;
    for (var i = 0; i < n * cada; i += cada) [-1, 1].forEach(function (s) { o.position.copy(borde(i, s * .95, escalon[i])); o.rotation.y = Math.atan2(muro[i + 1].x - muro[i].x, muro[i + 1].z - muro[i].z); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; monte.add(m);
  })();

  // Torres de vigía. La línea pasa por el adarve, atravesando el arco, y la torre se enciende.
  var torres = [], STORRE = [.035, .2, .37, .53, .68, .83, .975];
  var vano = lienzo2d(64, 96, function (g) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(8, 96); g.lineTo(8, 34); g.arc(32, 34, 24, Math.PI, 0); g.lineTo(56, 96); g.fill(); });
  STORRE.forEach(function (s) {
    var i = Math.round(s * NS), g = new T.Group(), y = escalon[i];
    g.position.set(muro[i].x, 0, muro[i].z); g.rotation.y = Math.atan2(muro[i + 1].x - muro[i - 1].x, muro[i + 1].z - muro[i - 1].z);
    var tex = piedra.clone(); tex.needsUpdate = true; tex.repeat.set(1, 1.4);
    var mt = new T.MeshLambertMaterial({ map: tex, color: 0xfff0d8 });
    var caja = function (sx, sy, sz, x, yy, z, m) { var q = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m || mt); q.position.set(x, yy, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    caja(6.2, 7, 6.2, 0, y - 3.5, 0);                 // basamento
    caja(5.7, 4.2, 5.7, 0, y + 2.1, 0);               // cuerpo
    caja(6.3, .5, 6.3, 0, y + 4.4, 0);                // cornisa
    for (var k = -2; k <= 2; k++) [-1, 1].forEach(function (e) { caja(.75, .95, .5, k * 1.35, y + 5.1, e * 2.9); caja(.5, .95, .75, e * 2.9, y + 5.1, k * 1.35); });
    caja(3.2, 1.7, 3.2, 0, y + 5.5, 0);
    var techo = new T.Mesh(new T.ConeGeometry(3, 1.3, 4), new T.MeshLambertMaterial({ color: 0x3b332c })); techo.position.y = y + 7; techo.rotation.y = Math.PI / 4; techo.castShadow = true; g.add(techo);
    var mv = new T.MeshBasicMaterial({ map: vano, transparent: true, color: 0x0d0a08 });
    var ventana = function (x, yy, z, ry, w, h) { var q = new T.Mesh(new T.PlaneGeometry(w, h), mv); q.position.set(x, yy, z); q.rotation.y = ry; g.add(q); };
    [-1.6, 0, 1.6].forEach(function (v) { ventana(v, y + 2.6, 2.87, 0, .8, 1.3); ventana(v, y + 2.6, -2.87, Math.PI, .8, 1.3); ventana(2.87, y + 2.6, v, Math.PI / 2, .8, 1.3); ventana(-2.87, y + 2.6, v, -Math.PI / 2, .8, 1.3); });
    var brillo = sprite(0xff8a3a, 17, 0); brillo.position.set(0, y + 3.2, 0); g.add(brillo);
    monte.add(g); torres.push({ s: s, mv: mv, brillo: brillo });
  });

  // Línea roja: tramo de ciudad (llega desde abajo de cuadro) + lomo de la muralla.
  var previo = camino([V(10, 1, 118), V(3, 4, 92), V(9, 9, 70), V(2, muro[0].y * .72, 52), V(0, muro[0].y + ALTO + .5, 40)], 1);
  var alto = muro.map(function (p, i) { return V(p.x, escalon[i] + .55, p.z); });
  var suave = alto.map(function (p, i) { var s = 0, n = 0; for (var k = -4; k <= 4; k++) { var q = alto[i + k]; if (q) { s += q.y; n++; } } return V(p.x, Math.max(p.y, s / n), p.z); });
  var via = camino(suave, .7);
  var lineaP = tubo(previo.p, .34, 0xff3b1f, 1), brilloP = tubo(previo.p, 1.1, 0xff3b1f, .2, true);
  var lineaM = tubo(via.p, .34, 0xff3b1f, 1), brilloM = tubo(via.p, 1.15, 0xff3b1f, .22, true);
  var puntaM = sprite(0xff5a35, 6.5), puntaM2 = sprite(0xffe6dc, 2);
  // la línea no se corta nunca: su resplandor se ve también a través de las torres
  var velo = tubo(via.p, .3, 0xff3b1f, .42, true); velo.material.depthTest = false; puntaM.material.depthTest = puntaM2.material.depthTest = false; mundo.add(velo);
  mundo.add(lineaP, brilloP, lineaM, brilloM, puntaM, puntaM2);

  // Crestas lejanas en capas de bruma.
  var capas = [];
  [[-215, 24, 30, 1], [-260, 36, 36, 2], [-315, 52, 42, 3], [-385, 74, 48, 4]].forEach(function (c) {
    var s = new T.Shape(); s.moveTo(-420, -120);
    for (var x = -420; x <= 420; x += 6) s.lineTo(x, c[1] - 14 + (fbm(x * .018 + c[3] * 13, c[3]) - .5) * c[2] * 2.2);
    s.lineTo(420, -120);
    var m = new T.Mesh(new T.ShapeGeometry(s), new T.ShaderMaterial({ uniforms: { c: { value: col('#223') }, n: { value: col('#445') }, top: { value: c[1] + 4 } }, vertexShader: 'varying float y; varying float x; void main(){ y=position.y; x=position.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; varying float x; uniform vec3 c,n; uniform float top; void main(){ float k=smoothstep(top-38.,top+6.,y); float v=sin(x*.21+y*.07)*sin(x*.067-y*.19); gl_FragColor=vec4(mix(n,c,k)*(1.+v*.035),1.); }' })); m.position.z = c[0]; monte.add(m); capas.push(m);
  });
  // bruma en los valles
  var nubeTex = lienzo2d(512, 128, function (g) { var r = azar(61); for (var i = 0; i < 90; i++) { var x = 60 + r() * 392, y = 48 + r() * 34, q = 20 + r() * 42, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, 'rgba(255,255,255,.13)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); } });
  var brumas = [];
  (function () { var r = azar(62); for (var i = 0; i < 46; i++) { var z = 30 - r() * 210, x = (r() - .5) * 150; if (cerca(x, z)[0] < 16) continue; var m = new T.Sprite(new T.SpriteMaterial({ map: nubeTex, transparent: true, depthWrite: false, opacity: .8, fog: false })); m.position.set(x, 6 + r() * 6, z); var w = 36 + r() * 44; m.scale.set(w, w * .22, 1); m.userData.x = x; monte.add(m); brumas.push(m); } })();

  // Ciudad en silueta que se deshace (11–13,5 s).
  var siluetas = new T.Group(); mundo.add(siluetas);
  (function () {
    var r = azar(71), mt = fach.map(function (t) { return new T.MeshBasicMaterial({ map: t, color: 0x9aa0b8, fog: false }); }), oscuro = new T.MeshBasicMaterial({ color: 0x0b1020, fog: false });
    for (var f = 0; f < 3; f++) for (var x = -64; x < 66; x += 4 + r() * 2.5) {
      var h = 8 + r() * r() * 24 + f * 3, m = mt[Math.floor(r() * 4)];
      var q = new T.Mesh(cubo, [m, m, oscuro, oscuro, m, m]); q.position.set(x, -4, 44 - f * 13 + r() * 6); q.userData = { h: h, w: 3 + r() * 3.2, r: r() }; siluetas.add(q);
    }
    var piso = new T.Mesh(new T.PlaneGeometry(400, 120), oscuro); piso.rotation.x = -Math.PI / 2; piso.position.set(0, -3.6, 80); siluetas.add(piso); siluetas.userData.piso = piso;
  })();

  var hemi = new T.HemisphereLight(0x8ea6da, 0x4a3a26, .7); mundo.add(hemi);
  var sol = new T.DirectionalLight(0xffb45a, 1.5); sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
  var s2 = sol.shadow.camera; s2.left = s2.bottom = -75; s2.right = s2.top = 75; s2.far = 420; sol.shadow.bias = -.0006; sol.shadow.normalBias = .25; mundo.add(sol, sol.target);
  var disco = new T.Sprite(new T.SpriteMaterial({ map: lienzo2d(256, 256, function (g) { var r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, '#fff7dc'); r.addColorStop(.3, '#ffdf98'); r.addColorStop(.42, '#ffab48'); r.addColorStop(.46, 'rgba(255,140,60,.55)'); r.addColorStop(1, 'rgba(255,120,50,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false, fog: false })); mundo.add(disco);
  var luzP = new T.PointLight(0xff3b1f, 2.4, 20, 2); mundo.add(luzP);
  var polvo = (function () { var r = azar(81), n = 700, p = new Float32Array(n * 3), g = new T.BufferGeometry(); for (var i = 0; i < n; i++) p.set([(r() - .5) * 90, r() * 45, (r() - .5) * 90], i * 3); g.setAttribute('position', new T.BufferAttribute(p, 3)); var o = new T.Points(g, new T.PointsMaterial({ map: halo, size: .55, color: 0xffc47a, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false })); mundo.add(o); return o; })();

  var camM = new T.PerspectiveCamera(46, W / H, .5, 2000);
  // avance de la línea sobre la muralla (0..1): tranquilo, llega a la última torre a los 24,4 s
  function avance(t) { var u = cl((t - 13.4) / 11); return .975 * (u * .85 + .15 * u * u * (3 - 2 * u)); }
  function enS(s) { return via.en(cl(s) * via.L); }
  // La cámara apunta siempre a la punta (suavizada): queda centrada, a 2/3 de alto, y nunca sale de cuadro.
  function ancla(t) { var s = avance(t), a = V(0, 0, 0), n = 0; for (var k = -.024; k <= .03; k += .006) { a.add(enS(s + k)); n++; } return a.divideScalar(n); }
  function camSeg(t) {
    var s = avance(t), ab = sm(21, 25, t), a = ancla(t);
    var dir = enS(s + .13).sub(enS(s - .11)); dir.y = 0; dir.normalize();
    dir.lerp(V(0, 0, -1), lerp(.55, .9, ab)).normalize();
    var der = V(-dir.z, 0, dir.x);
    var pos = a.clone().addScaledVector(dir, -lerp(38, 58, ab)).addScaledVector(der, lerp(15, 5, ab)); pos.y = a.y + lerp(16, 22, ab);
    var d = a.clone().sub(pos), hor = Math.hypot(d.x, d.z);
    var pitch = Math.atan2(d.y, hor) + .185, yaw = Math.atan2(d.x, d.z);
    var mira = pos.clone().add(V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(hor));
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
    siluetas.visible = t < 13.6;
    siluetas.children.forEach(function (q) { if (q === siluetas.userData.piso) { q.visible = t < 12.9; return; } var mm = sm(11.5 + q.userData.r * .7, 12.5 + q.userData.r * .9, t); q.scale.set(q.userData.w * (1 - mm * .5), Math.max(.01, q.userData.h * (1 - mm)), q.userData.w); q.position.y = -4 - mm * 5; });
    // amanecer
    var am = sm(11.6, 14.5, t), oro = sm(11.9, 15.5, t);
    var u = cieloM.material.uniforms;
    u.horiz.value.copy(mix('#5a4f72', '#f2a066', am)); u.medio.value.copy(mix('#182a52', '#6a6f9c', am)); u.arriba.value.copy(mix('#060a1a', '#141f42', am));
    u.t.value = t; u.solK.value = .2 + .6 * sm(11.1, 12.4, t);
    // el sol se ubica en pantalla: asoma, despega a los 11,9 s y queda sobre las crestas
    var sx = t < 14.5 ? 540 : lerp(540, 690, sm(14.5, 18, t));
    var sy = t < 11.9 ? lerp(1110, 1030, sm(11, 11.9, t)) : lerp(1030, 660, sm(11.9, 14.2, t));
    if (t > 23.5) { sx = lerp(sx, 540, sm(23.5, 25, t)); sy = lerp(sy, 690, sm(23.5, 25, t)); }
    var dsol = V(sx / W * 2 - 1, 1 - sy / H * 2, .5).unproject(camM).sub(camM.position).normalize();
    u.sol.value.copy(dsol); u.discoR.value = .042 + .014 * sm(23.5, 25.2, t);
    cieloM.position.copy(camM.position);
    disco.position.copy(camM.position).addScaledVector(dsol, 190); var dk = sm(17.5, 20, t); disco.material.opacity = dk; disco.visible = dk > 0; var ds = lerp(30, 40, sm(23.5, 25.2, t)); disco.scale.set(ds, ds, 1);
    mundo.fog.color.copy(mix('#2c3a60', '#b08478', am));
    mundo.fog.density = lerp(.0032, .0048, am) * lerp(1, .72, sm(20, 25, t));
    var tonos = ['#6e5f6c', '#93747a', '#b88a80', '#d69c7e'], frios = ['#182240', '#22305a', '#31416c', '#45527c'];
    capas.forEach(function (c, i) { c.material.uniforms.c.value.copy(mix(frios[i], tonos[i], am)); c.material.uniforms.n.value.copy(mix('#3a4a72', '#e2ab8c', am)); });
    brumas.forEach(function (b, i) { b.material.color.copy(mix('#4a5a8a', '#ffc9a0', am)); b.material.opacity = .75 * m; b.position.x = b.userData.x + (t - 13) * (i % 2 ? .5 : -.35); });
    var foco = k > .5 ? seg[1] : V(0, 10, 0);
    sol.intensity = .3 + 1.15 * oro; sol.color.copy(mix('#ff6a3a', '#ffc574', oro));
    sol.position.set(foco.x + 70, foco.y + 14 + 26 * oro, foco.z + 6); sol.target.position.copy(foco);
    hemi.intensity = .65 + .05 * am; hemi.color.copy(mix('#8ea6da', '#b9b4d8', am));
    // líneas
    var kp = cl((t - 10.9) / 2.5); kp = .38 + .62 * kp;
    lineaP.userData.corta(kp); brilloP.userData.corta(kp);
    var fade = 1 - sm(15, 16, t); lineaP.visible = brilloP.visible = fade > 0;
    var sv = t < 13.4 ? 0 : s;
    lineaM.userData.corta(sv); brilloM.userData.corta(sv); velo.userData.corta(sv);
    var p = t < 13.4 ? previo.en(kp * previo.L) : enS(s);
    if (t < 13.4) p.y += .2;
    puntaM.position.copy(p); puntaM2.position.copy(p); luzP.position.copy(p).y += 1.2;
    var lat = t > 24.4 ? 1 + .35 * Math.max(0, Math.sin((t - 24.4) * 7)) * (1 - sm(24.4, 25.6, t)) : 1; puntaM.scale.set(6.5 * lat, 6.5 * lat, 1);
    torres.forEach(function (T_) { var on = t < 13.4 ? 0 : sm(T_.s - .012, T_.s + .012, s); T_.mv.color.copy(mix('#0d0a08', '#ffb256', on)); T_.brillo.material.opacity = on * (.34 + .4 * Math.max(0, 1 - Math.abs(s - T_.s) / .05)); });
    polvo.position.set(camM.position.x, camM.position.y - 30, camM.position.z - 55 + Math.sin(t * .2) * 3); polvo.rotation.y = t * .012; polvo.material.opacity = .5 * oro;
    return [mundo, camM];
  }

  /* =============== resplandor y color =============== */
  var rt = new T.WebGLRenderTarget(W, H, { samples: 4 });
  var chicos = [[270, 480], [135, 240]].map(function (d) { return [new T.WebGLRenderTarget(d[0], d[1]), new T.WebGLRenderTarget(d[0], d[1])]; });
  var cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), esc2 = new T.Scene(); esc2.add(quad);
  var VS = 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}';
  var brillo = new T.ShaderMaterial({ uniforms: { a: { value: null } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D a; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i+=2) for(int j=-1;j<=1;j+=2) c+=texture2D(a,v+vec2(float(i)/1080.,float(j)/1920.)).rgb; c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.72,1.05,l),1.); }' });
  var borr = new T.ShaderMaterial({ uniforms: { a: { value: null }, d: { value: new T.Vector2() } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D a; uniform vec2 d; void main(){ vec3 c=texture2D(a,v).rgb*.227; c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316; c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.07; gl_FragColor=vec4(c,1.); }' });
  var junta = new T.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, c: { value: null }, oscuro: { value: 1 } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D a,b,c; uniform float oscuro; void main(){ vec2 q=v-.5; vec3 k; float ab=dot(q,q)*.0035; k.r=texture2D(a,v+q*ab).r; k.g=texture2D(a,v).g; k.b=texture2D(a,v-q*ab).b; k+=texture2D(b,v).rgb*.45+texture2D(c,v).rgb*.45; k=min(k,vec3(1.)); k=mix(k,k*k*(3.-2.*k),.22); gl_FragColor=vec4(k*oscuro,1.); }' });
  function pasada(mat, dest) { quad.material = mat; R.setRenderTarget(dest); R.render(esc2, cam2); }

  window.lienzoRender = function (t) {
    var q;
    if (t < 7.05) q = ciudadFrame(t);
    else if (t >= 10.9 && t < 29.6) q = murallaFrame(t);
    else { R.setRenderTarget(null); R.setClearColor(0x0a0a0b, 1); R.clear(); return; }
    R.setRenderTarget(rt); R.clear(); R.render(q[0], q[1]);
    brillo.uniforms.a.value = rt.texture; pasada(brillo, chicos[0][0]);
    chicos.forEach(function (par, n) {
      var w = par[0].width, h = par[0].height;
      if (n) { borr.uniforms.a.value = chicos[n - 1][0].texture; borr.uniforms.d.value.set(0, 0); pasada(borr, par[0]); }
      for (var i = 0; i < 2; i++) { borr.uniforms.a.value = par[0].texture; borr.uniforms.d.value.set(1 / w, 0); pasada(borr, par[1]); borr.uniforms.a.value = par[1].texture; borr.uniforms.d.value.set(0, 1 / h); pasada(borr, par[0]); }
    });
    junta.uniforms.a.value = rt.texture; junta.uniforms.b.value = chicos[0][0].texture; junta.uniforms.c.value = chicos[1][0].texture;
    junta.uniforms.oscuro.value = 1 - .7 * sm(25.2, 26.6, t);
    pasada(junta, null);
  };
})();
