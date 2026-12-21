p='compositions/lienzo.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
def bloque(ini,fin,nuevo):
    global s
    i=s.index(ini); j=s.index(fin); s=s[:i]+nuevo+s[j:]

# rellanos planos bajo cada torre (el pasillo cruza la puerta a nivel)
rep("  var largo = curva.getLength();\n", """  var largo = curva.getLength();
  var QTORRE = [.035, .2, .37, .53, .68, .83, .975, 1.13, 1.33, 1.52], ITORRE = QTORRE.map(function (q) { return Math.round(q * F * NS); });
  var enTorre = function (i, r) { return ITORRE.some(function (c) { return Math.abs(i - c) * largo / NS < r; }); };
  (function () { var y0 = muro.map(function (p) { return p.y; }); ITORRE.forEach(function (c) { muro.forEach(function (p, i) { var d = Math.abs(i - c) * largo / NS; if (d < 10) p.y = lerp(y0[c], p.y, sm(4, 10, d)); }); }); })();
""")
# el terreno termina en un círculo: sus bordes caen antes de las sierras lejanas
rep("p.setY(i, altura(p.getX(i), p.getZ(i)));", "{ var fuera = sm(225, 275, Math.hypot(p.getX(i), p.getZ(i) + 140)); p.setY(i, lerp(altura(p.getX(i), p.getZ(i)), -45, fuera)); }")
# sin almenas dentro de las torres
rep("o.updateMatrix(); m.setMatrixAt(k++, o.matrix); });", "if (enTorre(i, 3.4)) o.scale.set(0, 0, 0); else o.scale.set(1, 1, 1); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); });")

# torres con pasaje abovedado
rep("var torres = [], STORRE = [.035, .2, .37, .53, .68, .83, .975, 1.13, 1.33, 1.52].map(function (q) { return q * F; });",
    "var torres = [], solidos = [], STORRE = QTORRE.map(function (q) { return q * F; });")
rep("    caja(6.2, 7, 6.2, 0, y - 3.5, 0);                 // basamento\n    caja(5.7, 4.2, 5.7, 0, y + 2.1, 0);               // cuerpo\n",
"""    caja(6.2, 7, 6.2, 0, y - 3.53, 0);                // basamento
    var sh = new T.Shape(); sh.moveTo(-2.85, 0); sh.lineTo(-1.62, 0); sh.lineTo(-1.62, 1.55); sh.absarc(0, 1.55, 1.62, Math.PI, 0, true); sh.lineTo(1.62, 0); sh.lineTo(2.85, 0); sh.lineTo(2.85, 4.2); sh.lineTo(-2.85, 4.2); sh.lineTo(-2.85, 0);
    var tc = piedra.clone(); tc.needsUpdate = true; tc.repeat.set(1 / 5.7, 1.4 / 4.2);
    var cuerpo = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 5.7, bevelEnabled: false, curveSegments: 20 }), new T.MeshLambertMaterial({ map: tc, color: 0xd8c9b0 }));
    cuerpo.position.set(0, y, -2.85); cuerpo.castShadow = cuerpo.receiveShadow = true; g.add(cuerpo);
    // dovelas del arco en las dos puertas
    [-2.88, 2.88].forEach(function (z) { var a = new T.Mesh(new T.TorusGeometry(1.74, .15, 6, 24, Math.PI), mt); a.position.set(0, y + 1.55, z); g.add(a); [-1.74, 1.74].forEach(function (x) { caja(.3, 1.55, .2, x, y + .775, z); }); });
""")
rep("[-1.6, 0, 1.6].forEach(function (v) { ventana(v, y + 2.6, 2.87, 0, .8, 1.3); ventana(v, y + 2.6, -2.87, Math.PI, .8, 1.3); ventana(2.87,",
    "[-1.6, 0, 1.6].forEach(function (v) { ventana(v, y + 3.75, 2.87, 0, .5, .72); ventana(v, y + 3.75, -2.87, Math.PI, .5, .72); ventana(2.87,")
rep("monte.add(g); torres.push({ s: s, mv: mv, brillo: brillo });", "monte.add(g); g.children.forEach(function (q) { if (q.isMesh && q.material !== mv) solidos.push(q); }); torres.push({ s: s, mv: mv, brillo: brillo });")

# línea: cinta apoyada en el piso del pasillo
bloque("  var lineaM = tubo(via.p, .34,", "  // Crestas lejanas", """  // Sobre la muralla la línea es una cinta plana, de ancho constante, a 5 cm del piso (con sus contrahuellas).
  function franja(i0, medio, sube, mat) {
    var v = [], uv = [], fin = [];
    var cara = function (a, b, c, d) { [a, b, c, b, d, c].forEach(function (p, k) { v.push(p.x, p.y, p.z); uv.push(0, [0, 1, 0, 1, 1, 0][k]); }); };
    var pt = function (i, s, y) { return muro[i].clone().addScaledVector(lado[i], s * medio).setY(y + sube); };
    for (var i = i0; i < NS; i++) {
      if (i > i0 && escalon[i] !== escalon[i - 1]) {
        var d = muro[i + 1].clone().sub(muro[i - 1]).setY(0).normalize().multiplyScalar(escalon[i] > escalon[i - 1] ? -.04 : .04);
        cara(pt(i, -1, escalon[i - 1]).add(d), pt(i, 1, escalon[i - 1]).add(d), pt(i, -1, escalon[i]).add(d), pt(i, 1, escalon[i]).add(d));
      }
      cara(pt(i, -1, escalon[i]), pt(i, 1, escalon[i]), pt(i + 1, -1, escalon[i]), pt(i + 1, 1, escalon[i]));
      fin.push(v.length / 3);
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    var m = new T.Mesh(g, mat); m.frustumCulled = false;
    m.userData.hasta = function (n) { var k = Math.min(fin.length, n - i0); g.setDrawRange(0, k > 0 ? fin[k - 1] : 0); };
    return m;
  }
  var matNucleo = new T.MeshBasicMaterial({ color: 0xff3b1f, side: T.DoubleSide, fog: false });
  var matHalo = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u; void main(){ float k=1.-abs(u.y*2.-1.); gl_FragColor=vec4(vec3(1.,.231,.122)*.5*k*k,1.); }' });
  var lineaM = franja(0, .34, .06, matNucleo), brilloM = franja(0, 1.15, .045, matHalo);
  var puntaM = sprite(0xff5a35, 6.5), puntaM2 = sprite(0xffe6dc, 2);
  // la punta va sin prueba de profundidad (así no la corta el piso) y se oculta si una torre la tapa
  puntaM.material.depthTest = puntaM2.material.depthTest = false;
  mundo.add(lineaP, brilloP, lineaM, brilloM, puntaM, puntaM2);
  var rayo = new T.Raycaster();
  function aLaVista(p, cam) {
    var v = 0, m = [[0, 0], [-.5, 0], [.5, 0], [0, .5], [0, 1]];
    m.forEach(function (o) { var d = p.clone(); d.x += o[0]; d.y += o[1]; d.sub(cam.position); var L = d.length(); rayo.set(cam.position, d.normalize()); rayo.far = L - .4; if (!rayo.intersectObjects(solidos, false).length) v++; });
    return v / m.length;
  }

  var I0 = Math.floor(NS * F * .975), sigue = franja(I0, .34, .065, matNucleo); mundo.add(sigue);

""")

# sierras lejanas: anillos cerrados y opacos, la distancia la da la niebla
bloque("  var capas = [];\n  [[-305", "  // bruma en los valles", """  var capas = [];
  [[300, 14, 30, 1], [370, 24, 40, 2], [450, 38, 52, 3], [540, 56, 66, 4]].forEach(function (c) {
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
""")
# fuera las brumas translúcidas
bloque("  // bruma en los valles", "  // Ciudad que se deshace", "")
rep("    var tonos = ['#6e5f6c', '#93747a', '#b88a80', '#d69c7e'], frios = ['#182240', '#22305a', '#31416c', '#45527c'];\n    capas.forEach(function (c, i) { c.material.uniforms.c.value.copy(mix(frios[i], tonos[i], am)); c.material.uniforms.n.value.copy(mix('#3a4a72', '#b98672', am)); });\n    brumas.forEach(function (b, i) { b.material.color.copy(mix('#4a5a8a', '#c49482', am)); b.material.opacity = lerp(.75, .48, am) * m; b.position.x = b.userData.x + (t - 13) * (i % 2 ? .5 : -.35); });\n",
"""    var tonos = ['#251d2a', '#2c2233', '#34283c', '#3c2e44'], frios = ['#0d1430', '#111a3a', '#172246', '#1f2b52'];
    capas.forEach(function (c, i) { c.material.color.copy(mix(frios[i], tonos[i], am)); });
""")
rep("addScaledVector(dsol, 190); var dk", "addScaledVector(dsol, 800); var dk")
rep("var ds = lerp(30, 40, sm(23.5, 25.2, t));", "var ds = lerp(30, 40, sm(23.5, 25.2, t)) * 800 / 190;")

# cuadro a cuadro
rep("""    var fade = 1 - sm(15, 16, t); lineaP.visible = brilloP.visible = fade > 0;""",
"""    var fade = 1 - sm(13.2, 13.9, t); lineaP.visible = brilloP.visible = fade > 0; lineaP.material.opacity = fade; lineaP.material.transparent = true; brilloP.material.opacity = .2 * fade;""")
rep("""    lineaM.userData.corta(sv); brilloM.userData.corta(sv); velo.userData.corta(sv);
    var p = t < 13.4 ? previo.en(kp * previo.L) : enS(s);
    if (t < 13.4) p.y += .2;""", """    var nL = Math.floor(cl(sv) * NS); lineaM.userData.hasta(nL); brilloM.userData.hasta(nL);
    var p = t < 13.4 ? previo.en(kp * previo.L) : muro[nL].clone().setY(escalon[Math.max(0, nL - 1)] + .15);
    if (t < 13.4) p.y += .2;""")
rep("puntaM.scale.set(4.4 * lat, 4.4 * lat, 1);", "puntaM.scale.set(3.8 * lat, 3.8 * lat, 1);\n    mundo.updateMatrixWorld(true); var ve = t < 13.4 ? 1 : aLaVista(p, camM); puntaM.material.opacity = puntaM2.material.opacity = ve;")
rep("sigue.visible = t > 19.5; sigue.userData.corta(sm(20.5, 24.6, t));", "sigue.visible = t > 19.5; sigue.userData.hasta(I0 + Math.floor((NS - I0) * sm(20.5, 24.6, t)));")
rep("V(0, muro[0].y + ALTO + .5, 40)], 1);", "V(0, escalon[0] + .2, 40)], 1);")

# fondo del farol: alturas variadas, cornisas, balcones y remates
i=s.index("  (function () { var r = azar(91);"); j=s.index("  var piso = new T.ShaderMaterial({ uniforms: { ref:")
s=s[:i]+"""  var matMold = new T.MeshBasicMaterial({ color: 0x3a2a3a }), matSombra = new T.MeshBasicMaterial({ color: 0x0d0e1a }), matFilo = new T.MeshBasicMaterial({ color: 0x8a5348 });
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
"""+s[j:]
rep("matLejos.uniforms.k.value = 1 - .68 * fin;", "matLejos.uniforms.k.value = 1 - .68 * fin; matMold.color.set(0x3a2a3a).multiplyScalar(1 - .68 * fin); matFilo.color.set(0x8a5348).multiplyScalar(1 - .68 * fin); matSombra.color.set(0x0d0e1a).multiplyScalar(1 - .5 * fin);")
open(p,'w',encoding='utf-8').write(s)
