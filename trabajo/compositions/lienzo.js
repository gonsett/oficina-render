// Escena 3D: la plaza y el resorte (0–7,5 y 11,5–14 s), el Camino Inca (14–25 s) y Machu Picchu (25–28 s).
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
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };
  // Interpolación por claves [t, v] con pendiente continua.
  function claves(k, t) {
    var n = k.length; if (t <= k[0][0]) return k[0][1]; if (t >= k[n - 1][0]) return k[n - 1][1];
    var i = 0; while (t > k[i + 1][0]) i++;
    function m(j) { var a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (k[b][1] - k[a][1]) / (k[b][0] - k[a][0]); }
    var h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * k[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * k[i + 1][1] + (u3 - u2) * h * m(i + 1);
  }
  // Ruido de valor.
  function hs(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function ruido(x, y) { var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hs(i, j), hs(i + 1, j), f), lerp(hs(i, j + 1), hs(i + 1, j + 1), f), g); }
  function fbm(x, y) { var a = .5, s = 0; for (var k = 0; k < 5; k++) { s += a * ruido(x, y); x *= 2.03; y *= 2.03; a *= .5; } return s; }

  function lienzo2d(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 8; return t; }
  var halo = lienzo2d(128, 128, function (g) { var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.6)'); r.addColorStop(.5, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  var nubeT = lienzo2d(512, 256, function (g) {
    var r = azar(41);
    for (var i = 0; i < 170; i++) {
      var a = r() * 6.283, d = Math.sqrt(r()), x = 256 + Math.cos(a) * d * 170, y = 140 + Math.sin(a) * d * 46 - r() * 22, s = 26 + r() * 54;
      var q = g.createRadialGradient(x, y - s * .25, 0, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(.6, 'rgba(226,234,240,.1)'); q.addColorStop(1, 'rgba(220,230,240,0)');
      g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, 6.3); g.fill();
    }
  });
  function sprite(color, s, op, adit) { var p = new T.Sprite(new T.SpriteMaterial({ map: halo, color: color, blending: adit === false ? T.NormalBlending : T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op == null ? 1 : op, fog: false })); p.scale.set(s, s, 1); return p; }
  function nube(x, y, z, w, op) { var p = new T.Sprite(new T.SpriteMaterial({ map: nubeT, color: 0xf3f6f8, transparent: true, depthWrite: false, opacity: op })); p.scale.set(w, w * .5, 1); p.position.set(x, y, z); return p; }

  /* ---------- texturas propias: ruido que repite sin costura ---------- */
  function pn(x, y, p) { var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); var a = ((i % p) + p) % p, b = ((j % p) + p) % p, c = (a + 1) % p, d = (b + 1) % p; return lerp(lerp(hs(a, b), hs(c, b), f), lerp(hs(a, d), hs(c, d), f), g); }
  function fp(u, v, base, oct) { var s = 0, a = .5, p = base; for (var k = 0; k < oct; k++) { s += a * pn(u * p, v * p, p); p *= 2; a *= .5; } return s / (1 - Math.pow(.5, oct)); }
  function repetir(t) { t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  // Albedo y normales a partir de un mapa de alturas N×N.
  function material2(N, alto, color, fuerza) {
    var h = new Float32Array(N * N), i, j;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) h[j * N + i] = alto(i / N, j / N);
    var alb = repetir(lienzo2d(N, N, function (g) { var d = g.createImageData(N, N); for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) { var c = color(i / N, j / N, h[j * N + i]), k = (j * N + i) * 4; d.data[k] = c[0]; d.data[k + 1] = c[1]; d.data[k + 2] = c[2]; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); }));
    var nor = repetir(lienzo2d(N, N, function (g) { var d = g.createImageData(N, N); for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) { var dx = (h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N]) * fuerza, dy = (h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i]) * fuerza, l = Math.hypot(dx, dy, 1), k = (j * N + i) * 4; d.data[k] = 127.5 - dx / l * 127; d.data[k + 1] = 127.5 + dy / l * 127; d.data[k + 2] = 127.5 + 127 / l; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); }));
    return { alb: alb, nor: nor };
  }
  var ROCA = material2(512, function (u, v) { var w = fp(u, v, 4, 4) * .35, cr = Math.abs(fp(u + w, v + w, 6, 5) - .5) * 2; return fp(u + w, v, 5, 6) * .75 + Math.min(1, cr * 3) * .25 + fp(u, v, 32, 3) * .18; },
    function (u, v, h) { var k = cl((h - .35) * 1.35), m = fp(u + .3, v + .7, 3, 4); var t = 62 + k * 175; return [t * (1 + (m - .5) * .22), t * .97, t * (.93 - (m - .5) * .2)]; }, 9);
  var PASTO = material2(512, function (u, v) { return fp(u, v, 24, 4) * .7 + fp(u, v, 96, 2) * .45; },
    function (u, v, h) { var m = fp(u, v, 5, 4), k = cl((h - .32) * 1.7); return [95 + k * 130 + (m - .5) * 90, 105 + k * 140, 70 + k * 80 - (m - .5) * 40]; }, 7);
  // Sillería inca: hiladas y piedras de tamaños distintos, juntas cerradas y cantos gastados (almohadillado).
  var SILLAR = (function () {
    var r = azar(17), N = 512, filas = [], y = 0;
    while (y < N - 40) { var h = 46 + r() * 46; if (N - (y + h) < 46) h = N - y; var xs = [], x = 0, off = r() * 90; while (x < N - 40) { var w = 48 + r() * 100; if (N - (x + w) < 46) w = N - x; xs.push([x, w, r(), r()]); x += w; } filas.push([y, h, off, xs]); y += h; }
    function piedra(u, v) {
      var py = v * N, f = filas[0], i; for (i = 0; i < filas.length; i++) if (py >= filas[i][0]) f = filas[i];
      var px = ((u * N + f[2]) % N + N) % N, b = f[3][0]; for (i = 0; i < f[3].length; i++) if (px >= f[3][i][0]) b = f[3][i];
      var wx = (fp(u, v, 16, 3) - .5) * 9, ex = Math.min(px - b[0], b[0] + b[1] - px) + wx, ey = Math.min(py - f[0], f[0] + f[1] - py) - wx;
      return { d: Math.max(0, Math.min(ex, ey)), t: b[2], q: b[3] };
    }
    return material2(N, function (u, v) { var p = piedra(u, v); return Math.pow(cl(p.d / 13), .45) * .75 + fp(u, v, 24, 4) * .3 + p.t * .08; },
      function (u, v) { var p = piedra(u, v), junta = .5 + .5 * cl(p.d / 5), t = (150 + p.t * 65 + (fp(u, v, 32, 4) - .5) * 80) * junta, liq = sm(.62, .75, fp(u + .5, v, 7, 4)); return [t * (1 + (p.q - .5) * .14) - liq * 18, t * .95 + liq * 6, t * .84 - liq * 16]; }, 6);
  })();

  /* ---------- luz compartida: sol bajo, contraluz y perspectiva aérea ---------- */
  var U = {
    uSol: { value: V(-.8, .3, -.4).normalize() }, uSolC: { value: col('#ffc47c') },
    uAireA: { value: col('#7f9cc0') }, uAireB: { value: col('#e9b98c') },
    uAire: { value: new T.Vector4(1e6, .001, 0, 0) }, uTras: { value: .5 }, uBorde: { value: 0 }
  };
  var V_COMUN = 'varying vec3 vW; varying vec3 vNw;\n';
  var V_MUNDO = '#include <fog_vertex>\n vec4 wp = vec4(transformed,1.); vec3 wn = objectNormal;\n#ifdef USE_INSTANCING\n wp = instanceMatrix*wp; wn = mat3(instanceMatrix)*wn;\n#endif\n vW = (modelMatrix*wp).xyz; vNw = normalize(mat3(modelMatrix)*wn);';
  var F_COMUN = 'varying vec3 vW; varying vec3 vNw; uniform vec3 uSol,uSolC,uAireA,uAireB; uniform vec4 uAire; uniform float uTras,uBorde;\n';
  var F_AIRE = [
    '#include <fog_fragment>',
    '{ vec3 dv = vW - cameraPosition; float d = length(dv); vec3 n = dv/d;',
    '  float bajo = 1. + uAire.w*exp(-max(vW.y - uAire.z, 0.)/14.);',
    '  float f = 1. - exp(-max(d - uAire.x, 0.)*uAire.y*bajo);',
    '  float s = pow(max(dot(n, uSol), 0.), 4.);',
    '  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uAireA, uAireB, s), min(f, .93)); }'].join('\n');
  function parchar(m, clave, f) {
    m.onBeforeCompile = function (s) {
      for (var k in U) s.uniforms[k] = U[k];
      s.vertexShader = V_COMUN + s.vertexShader.replace('#include <fog_vertex>', V_MUNDO);
      s.fragmentShader = F_COMUN + s.fragmentShader.replace('#include <fog_fragment>', F_AIRE);
      if (f) f(s);
    };
    m.customProgramCacheKey = function () { return clave; };
    return m;
  }
  function phong(o) { o.shininess = o.shininess || 1; o.specular = o.specular || col('#000000'); return new T.MeshPhongMaterial(o); }
  function liso(o, clave) { return parchar(phong(o), clave || 'liso'); }

  // Terreno: roca proyectada por tres ejes, pasto y tierra según la pendiente, normales finas.
  function matTerreno(o) {
    o = o || {};
    var m = phong({ vertexColors: true });
    var ext = { tR: { value: ROCA.alb }, tRn: { value: ROCA.nor }, tP: { value: PASTO.alb }, tPn: { value: PASTO.nor },
      cA: { value: col(o.a || '#2f3f27') }, cB: { value: col(o.b || '#5d6c3c') }, cC: { value: col(o.c || '#948253') }, cT: { value: col('#8a6c47') },
      cR: { value: col(o.r || '#8d8172') }, uEsc: { value: o.esc || 1 }, uNieve: { value: o.nieve || 1e5 } };
    return parchar(m, 'terreno', function (s) {
      for (var k in ext) s.uniforms[k] = ext[k];
      s.fragmentShader = 'uniform sampler2D tR,tRn,tP,tPn; uniform vec3 cA,cB,cC,cT,cR; uniform float uEsc,uNieve; vec3 nMundo;\n' +
        'vec3 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t,p.zy).rgb*w.x + texture2D(t,p.xz).rgb*w.y + texture2D(t,p.xy).rgb*w.z; }\n' +
        'vec3 triN(sampler2D t, vec3 p, vec3 w, vec3 n, float k){ vec3 a=texture2D(t,p.zy).xyz*2.-1., b=texture2D(t,p.xz).xyz*2.-1., c=texture2D(t,p.xy).xyz*2.-1.; a.xy*=k; b.xy*=k; c.xy*=k;\n' +
        ' return normalize(n + vec3(0.,a.y,a.x)*w.x + vec3(b.x,0.,b.y)*w.y + vec3(c.x,c.y,0.)*w.z); }\n' +
        s.fragmentShader.replace('#include <color_fragment>', [
          'vec3 ng = normalize(vNw); vec3 w = pow(abs(ng), vec3(4.)); w /= (w.x+w.y+w.z);',
          'vec3 p = vW*uEsc;',
          'vec3 rt = tri(tR, p*.085, w)*tri(tR, p*.019, w)*1.9;',
          'vec3 pt = tri(tP, p*.16, w); vec3 macro = tri(tP, p*.0062, w); vec3 mid = tri(tR, p*.021, w);',
          'float roc = smoothstep(.80, .56, ng.y + (mid.r-.5)*.34);',
          'vec3 veg = mix(cA, cB, smoothstep(.34,.66,macro.g)); veg = mix(veg, cC, smoothstep(.56,.74,mid.r)*.75);',
          'veg = mix(veg, cT, smoothstep(.93,.74,ng.y)*smoothstep(.46,.62,macro.r)*.8);',
          'veg *= .45 + pt*1.0;',
          'vec3 piedra = cR*(.35 + rt*1.25); piedra = mix(piedra, veg, smoothstep(.5,.7,mid.g)*smoothstep(.42,.62,ng.y)*.8);',
          'vec3 alb = mix(veg, piedra, roc);',
          'float camino = vColor.r; alb = mix(alb, cT*(.6+pt*.9), camino);',
          'alb = mix(alb, cB*(.55+pt*.95), vColor.g);',
          'float nv = smoothstep(0., 16., vW.y - uNieve + (mid.r-.5)*30.)*smoothstep(.45,.7,ng.y+(rt.r-.4)*.6); alb = mix(alb, vec3(.92,.94,.98), nv);',
          'diffuseColor.rgb = alb*vColor.b;'].join('\n'))
          .replace('#include <normal_fragment_maps>', [
            '{ vec3 nr = triN(tRn, p*.085, w, ng, 1.5); nr = triN(tRn, p*.023, w, nr, 1.3);',
            '  vec3 np = triN(tPn, p*.16, w, ng, .9);',
            '  nMundo = normalize(mix(np, nr, max(roc,.25)));',
            '  normal = normalize((viewMatrix*vec4(nMundo,0.)).xyz); }'].join('\n'))
          .replace('#include <emissivemap_fragment>', [
            '{ vec3 vd = normalize(vW - cameraPosition);',
            '  float fr = pow(1. - max(dot(ng, -vd), 0.), 4.);',
            '  totalEmissiveRadiance += uSolC*fr*pow(max(dot(vd,uSol)*.5+.5,0.),2.)*uBorde; }'].join('\n'));
    });
  }

  function junta() {
    var g = {};
    return {
      // geo en espacio local + matriz; uv: escala de la textura [u,v]
      poner: function (mat, geo, x, y, z, sx, sy, sz, ry, color, uv, rx, rz) {
        var k = mat.uuid, o = g[k] || (g[k] = { mat: mat, p: [], n: [], u: [], c: [] });
        var q = geo.index ? geo.toNonIndexed() : geo.clone();
        var P = q.attributes.position, Nn = q.attributes.normal, Uu = q.attributes.uv, c = col(color || '#ffffff');
        dummy.position.set(x, y, z); dummy.rotation.set(rx || 0, ry || 0, rz || 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
        var nm = new T.Matrix3().getNormalMatrix(dummy.matrix), v = V(0, 0, 0), du = hs(x * 1.7, z * 3.1), dv = hs(z * 2.3, y * 5.9);
        for (var i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(dummy.matrix); o.p.push(v.x, v.y, v.z);
          var nx = Nn.getX(i), ny = Nn.getY(i), nz = Nn.getZ(i);
          if (uv === 'mundo') { // textura a escala real, sin estirar
            var lx = P.getX(i) * sx, ly = P.getY(i) * sy, lz = P.getZ(i) * sz, ax = Math.abs(nx), ay = Math.abs(ny);
            var a = ax > .5 ? lz : lx, b = ay > .5 ? lz : ly; o.u.push(a / 4.2 + du, b / 4.2 + dv);
          } else o.u.push(Uu.getX(i) * (uv ? uv[0] : 1), Uu.getY(i) * (uv ? uv[1] : 1));
          v.set(nx, ny, nz).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); o.c.push(c.r, c.g, c.b);
        }
      },
      armar: function (escena, sombra) {
        Object.keys(g).forEach(function (k) {
          var o = g[k], b = new T.BufferGeometry();
          [['position', o.p, 3], ['normal', o.n, 3], ['uv', o.u, 2], ['color', o.c, 3]].forEach(function (a) { b.setAttribute(a[0], new T.Float32BufferAttribute(a[1], a[2])); });
          var m = new T.Mesh(b, o.mat); m.castShadow = sombra !== false; m.receiveShadow = true; m.frustumCulled = false; escena.add(m);
        });
      }
    };
  }

  /* ---------- follaje: racimos de hojas con transparencia ---------- */
  function hoja(g, x, y, a, l, an, tono) {
    g.save(); g.translate(x, y); g.rotate(a);
    var q = g.createLinearGradient(0, -an, 0, an); q.addColorStop(0, 'rgb(' + (tono * .96 | 0) + ',' + Math.min(255, tono * 1.06 | 0) + ',' + (tono * .8 | 0) + ')'); q.addColorStop(1, 'rgb(' + (tono * .62 | 0) + ',' + (tono * .76 | 0) + ',' + (tono * .5 | 0) + ')');
    g.fillStyle = q; g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(-l * .08, -an, l / 2, 0); g.quadraticCurveTo(-l * .08, an, -l / 2, 0); g.fill();
    g.strokeStyle = 'rgba(255,255,220,.45)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-l / 2, 0); g.lineTo(l * .42, 0); g.stroke(); g.restore();
  }
  var HOJAS = [0, 1, 2, 3].map(function (tipo) {
    return lienzo2d(256, 256, function (g) {
      var r = azar(101 + tipo), i, k;
      function punto() { var a = r() * 6.283, d = Math.sqrt(r()) * 96; return [128 + Math.cos(a) * d, 128 + Math.sin(a) * d * .92, a]; }
      if (tipo === 0) for (i = 0; i < 130; i++) { var p = punto(); hoja(g, p[0], p[1], p[2] + (r() - .5) * 1.6, 34 + r() * 22, 10 + r() * 7, 120 + i * .8 + r() * 35); }
      if (tipo === 1) for (i = 0; i < 360; i++) { var p1 = punto(); hoja(g, p1[0], p1[1], r() * 6.3, 17 + r() * 11, 7 + r() * 4, 115 + i * .3 + r() * 35); }
      if (tipo === 2) for (i = 0; i < 165; i++) { var p2 = punto(); hoja(g, p2[0], p2[1], p2[2] + (r() - .5) * .9, 46 + r() * 30, 5 + r() * 4, 118 + i * .6 + r() * 35); }
      if (tipo === 3) for (i = 0; i < 17; i++) { var a = i / 17 * 6.283 + r() * .3, x = 128, y = 128, L = 70 + r() * 45; for (k = 1; k < 10; k++) { var q = k / 10, xx = 128 + Math.cos(a) * L * q, yy = 128 + Math.sin(a) * L * q + q * q * 14; [-1, 1].forEach(function (s) { hoja(g, xx, yy, a + s * .95, 30 * (1 - q * .55), 6 * (1 - q * .4), 125 + r() * 100); }); } }
    });
  });
  // Cuatro copas: redonda, alta, en paraguas y de varios lóbulos. Las normales salen suaves desde el centro.
  function copaGeo(tipo, n, seed) {
    var r = azar(seed), pos = [], nor = [], uv = [], c = [];
    for (var i = 0; i < n; i++) {
      var y = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = i % 6 === 5 ? .3 : .68 + r() * .28;
      var x = Math.cos(a) * q * d, z = Math.sin(a) * q * d; y *= d;
      if (tipo === 1) { var f = 1 - (y + 1) * .32; x *= f * 1.15; z *= f * 1.15; y *= 1.5; }
      if (tipo === 2) { y = y * .42 + .2 * (1 - x * x - z * z); x *= 1.35; z *= 1.35; }
      if (tipo === 3) { var lob = i % 3, la = lob * 2.1; x = x * .68 + Math.cos(la) * .55; z = z * .68 + Math.sin(la) * .55; y = y * .72 + (lob === 1 ? .38 : -.08); }
      var cen = V(x, y, z), nn = cen.clone().add(V((r() - .5) * .9, (r() - .5) * .9 + .15, (r() - .5) * .9)).normalize();
      var t1 = V(0, 1, 0).cross(nn); if (t1.lengthSq() < .01) t1.set(1, 0, 0); t1.normalize(); var t2 = nn.clone().cross(t1);
      var rot = r() * 6.283, e1 = t1.clone().multiplyScalar(Math.cos(rot)).addScaledVector(t2, Math.sin(rot)), e2 = nn.clone().cross(e1);
      var s = (n > 16 ? .5 : .68) * (.85 + r() * .35), tono = .62 + .5 * cl((cen.y + 1) / 2) + (r() - .5) * .18;
      [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (k) {
        var p = cen.clone().addScaledVector(e1, k[0] * s).addScaledVector(e2, k[1] * s).addScaledVector(nn, -.12 * (Math.abs(k[0] * k[1])));
        pos.push(p.x, p.y, p.z); var m = p.clone().normalize().add(V(0, .25, 0)).normalize(); nor.push(m.x, m.y, m.z); uv.push((k[0] + 1) / 2, (k[1] + 1) / 2);
        var ao = tono * (.72 + .28 * cl(p.length())); c.push(ao, ao, ao);
      });
    }
    var g = new T.BufferGeometry();
    [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', c, 3]].forEach(function (a) { g.setAttribute(a[0], new T.Float32BufferAttribute(a[1], a[2])); });
    return g;
  }
  function matHoja(tex) {
    var m = phong({ map: tex, vertexColors: true, side: T.DoubleSide, alphaTest: .38 }); m.alphaToCoverage = true;
    return parchar(m, 'hoja', function (s) {
      s.fragmentShader = s.fragmentShader
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;') // normal suave, igual por las dos caras
        .replace('#include <emissivemap_fragment>', '{ vec3 vd = normalize(vW - cameraPosition); totalEmissiveRadiance += diffuseColor.rgb*uSolC*uTras*(pow(max(dot(vd,uSol),0.),2.)*1.1 + .07); }'); // luz que atraviesa la hoja
    });
  }
  var MHOJA = HOJAS.map(matHoja);
  var PROF = HOJAS.map(function (t) { return new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: t, alphaTest: .4, side: T.DoubleSide }); });
  var dummy = new T.Object3D();
  var VERDES = ['#5c7444', '#6d8250', '#7f8e54', '#4c643e', '#8d9160', '#586f4a', '#96895a'];
  // lista: {x,y,z,s, sy, t (forma 0-3), c, ry}
  function bosque(escena, lista, quads, sombra) {
    for (var t = 0; t < 4; t++) {
      var L = lista.filter(function (o) { return o.t === t; }); if (!L.length) continue;
      var m = new T.InstancedMesh(copaGeo(t, quads, 40 + t), MHOJA[t], L.length);
      L.forEach(function (o, i) { dummy.position.set(o.x, o.y, o.z); dummy.rotation.set(0, o.ry || 0, 0); dummy.scale.set(o.s, o.s * (o.sy || 1), o.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col(o.c)); });
      m.customDepthMaterial = PROF[t]; m.castShadow = sombra !== false; m.receiveShadow = true; m.frustumCulled = false; escena.add(m);
    }
  }
  var manchaT = lienzo2d(128, 128, function (g) { var q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(6,10,4,.75)'); q.addColorStop(.55, 'rgba(6,10,4,.42)'); q.addColorStop(1, 'rgba(6,10,4,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  // Sombra de contacto bajo cada planta.
  function contacto(escena, lista) {
    var g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
    var m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map: manchaT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), lista.length);
    lista.forEach(function (o, i) { dummy.position.set(o.x, o.y, o.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(o.s, 1, o.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.frustumCulled = false; m.renderOrder = -.5; escena.add(m);
  }
  // Briznas: matas de pasto en tres planos cruzados.
  var briznaT = lienzo2d(128, 128, function (g) { var r = azar(3); for (var i = 0; i < 38; i++) { var x = 20 + r() * 88, t = 130 + r() * 120; g.strokeStyle = 'rgb(' + (t * .9 | 0) + ',' + (t | 0) + ',' + (t * .6 | 0) + ')'; g.lineWidth = 2.5 + r() * 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(64 + (x - 64) * .45, 128); g.quadraticCurveTo(x, 70 + r() * 25, x + (r() - .5) * 40, 8 + r() * 60); g.stroke(); } });
  function matas(escena, lista) {
    var pos = [], nor = [], uv = [];
    for (var k = 0; k < 3; k++) { var a = k * 1.047, x = Math.cos(a) * .5, z = Math.sin(a) * .5;[[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (p) { pos.push(p[0] * x, p[1], p[0] * z); nor.push(0, 1, 0); uv.push((p[0] + 1) / 2, p[1]); }); }
    var g = new T.BufferGeometry();[['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]].forEach(function (a) { g.setAttribute(a[0], new T.Float32BufferAttribute(a[1], a[2])); });
    var mm = phong({ map: briznaT, side: T.DoubleSide, alphaTest: .4 }); mm.alphaToCoverage = true;
    parchar(mm, 'mata', function (s) { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*uSolC*uTras*.12;'); });
    var m = new T.InstancedMesh(g, mm, lista.length);
    lista.forEach(function (o, i) { dummy.position.set(o.x, o.y, o.z); dummy.rotation.set(0, o.ry, 0); dummy.scale.set(o.s, o.s * (o.sy || 1), o.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col(o.c)); });
    m.receiveShadow = true; m.frustumCulled = false; escena.add(m);
  }
  // Ichu: matas de briznas finas y curvas (geometría, sin tarjetas), oscuras en la base y fundidas con la tierra.
  function ichuGeo(seed, briznas) {
    var r = azar(seed), pos = [], nor = [], c = [];
    for (var i = 0; i < briznas; i++) {
      var a = r() * 6.283, d = Math.sqrt(r()) * .24, bx = Math.cos(a) * d, bz = Math.sin(a) * d, da = a + (r() - .5) * 1.3;
      var alto = .45 + r() * .65, abre = .1 + r() * .55, cae = .12 + r() * .45, anc = .042 + r() * .028, dx = Math.cos(da), dz = Math.sin(da), px = -dz, pz = dx, prev = null, t2 = .85 + r() * .35;
      for (var k = 0; k <= 4; k++) {
        var t = k / 4, x = bx + dx * abre * t * t, z = bz + dz * abre * t * t, y = -.06 + alto * (t - cae * t * t * t), w = anc * (1 - t * .9);
        var col_ = [lerp(.22, 1.18 * t2, Math.pow(t, .7)), lerp(.2, 1.08 * t2, Math.pow(t, .7)), lerp(.1, .66 * t2, t)];
        var act = [[x - px * w, y, z - pz * w], [x + px * w, y, z + pz * w], col_];
        if (prev) [[prev[0], prev[2]], [prev[1], prev[2]], [act[1], act[2]], [prev[0], prev[2]], [act[1], act[2]], [act[0], act[2]]].forEach(function (q) { pos.push(q[0][0], q[0][1], q[0][2]); nor.push(dx * .35, .9, dz * .35); c.push(q[1][0], q[1][1], q[1][2]); });
        prev = act;
      }
    }
    var g = new T.BufferGeometry();[['position', pos, 3], ['normal', nor, 3], ['color', c, 3]].forEach(function (a) { g.setAttribute(a[0], new T.Float32BufferAttribute(a[1], a[2])); });
    return g;
  }
  var MICHU = phong({ vertexColors: true, side: T.DoubleSide });
  parchar(MICHU, 'ichu', function (s) { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*uSolC*uTras*.14;'); });
  var ICHUS = [[201, 46], [202, 34], [203, 58], [204, 40]].map(function (a) { return ichuGeo(a[0], a[1]); });
  function ichu(escena, lista) {
    for (var v = 0; v < 4; v++) {
      var L = lista.filter(function (o, i) { return (Math.floor(hs(i, 7.3) * 4)) === v; }); if (!L.length) continue;
      var m = new T.InstancedMesh(ICHUS[v], MICHU, L.length);
      L.forEach(function (o, i) { dummy.position.set(o.x, o.y, o.z); dummy.rotation.set(0, o.ry, 0); dummy.scale.set(o.s, o.s * (o.sy || 1), o.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col(o.c)); });
      m.receiveShadow = true; m.frustumCulled = false; escena.add(m);
    }
  }
  var caja = new T.BoxGeometry(1, 1, 1);
  // Piedra de cantos redondeados (cuerpo cerrado).
  function cantoGeo(seed, redondo, ruidoK) {
    var g = new T.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, v = V(0, 0, 0), h = .5 - redondo;
    for (var i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      var c = V(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z))), d = v.clone().sub(c).normalize();
      var k = 1 + (hs(Math.round(v.x * 10) * .37 + seed, Math.round(v.y * 10) * .71 + Math.round(v.z * 10) * 1.13) - .5) * ruidoK;
      v.copy(c).addScaledVector(d, redondo).multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  }
  var CANTOS = [1, 2, 3, 4].map(function (s) { return cantoGeo(s, .09, .045); });
  var MSILLAR = liso({ map: SILLAR.alb, normalMap: SILLAR.nor, normalScale: new T.Vector2(1.3, 1.3), vertexColors: true }, 'sillar');
  var MLOSA = liso({ map: ROCA.alb, normalMap: ROCA.nor, normalScale: new T.Vector2(1.4, 1.4), vertexColors: true }, 'losa');
  var GRANITO = (function () { // sillería poligonal de granito gris claro: sin hiladas
    var G = 5, pts = [], r = azar(97);
    for (var j = 0; j < G; j++) for (var i = 0; i < G; i++) pts.push([.15 + r() * .7, .15 + r() * .7, r()]);
    function celda(u, v) {
      var x = u * G + (fp(u, v, 8, 3) - .5) * .35, y = v * G * 1.18 + (fp(u + .4, v + .2, 8, 3) - .5) * .35, H = Math.round(G * 1.18);
      y = v * G + (y - v * G * 1.18); var ix = Math.floor(x), iy = Math.floor(y), a = 9, b = 9, tono = 0;
      for (var q = -1; q <= 1; q++) for (var p = -1; p <= 1; p++) { var c = pts[(((iy + q) % G + G) % G) * G + (((ix + p) % G + G) % G)], d = Math.hypot(ix + p + c[0] - x, (iy + q + c[1] - y) * 1.25); if (d < a) { b = a; a = d; tono = c[2]; } else if (d < b) b = d; }
      return { d: b - a, t: tono };
    }
    return material2(512, function (u, v) { var p = celda(u, v); return Math.pow(cl(p.d * 3.2), .5) * .8 + fp(u, v, 32, 4) * .35; },
      function (u, v) { var p = celda(u, v), junta = .55 + .45 * cl(p.d * 6), t = (176 + p.t * 52 + (fp(u, v, 48, 3) - .5) * 90) * junta, liq = sm(.6, .74, fp(u + .5, v, 6, 4)); return [t * (1 - liq * .12), t * (1.0 - liq * .02), t * (.96 - liq * .2)]; }, 6);
  })();
  var MGRANITO = liso({ map: GRANITO.alb, normalMap: GRANITO.nor, normalScale: new T.Vector2(1, 1), vertexColors: true }, 'granito');
  var MHIERBA = liso({ map: PASTO.alb, normalMap: PASTO.nor, vertexColors: true }, 'hierba');

  /* ---------- la línea: un tubo de luz que se rehace en cada cuadro ---------- */
  function matTubo(halo) {
    return new T.ShaderMaterial({
      transparent: true, depthWrite: !halo, blending: halo ? T.AdditiveBlending : T.NormalBlending,
      uniforms: { uLej: { value: new T.Vector2(1e6, 2e6) }, uOro: { value: 0 }, uOp: { value: 1 }, uVivo: { value: 0 } },
      vertexShader: 'varying vec3 n; varying vec3 w; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: 'varying vec3 n; varying vec3 w; uniform vec2 uLej; uniform float uOro,uOp,uVivo; void main(){ vec3 v=normalize(cameraPosition-w); float f=clamp(abs(dot(normalize(n),v)),0.,1.); float l=smoothstep(uLej.x,uLej.y,length(cameraPosition-w));' +
        (halo ? ' vec3 c=mix(vec3(1.,.23,.12),vec3(1.,.74,.3),uOro); gl_FragColor=vec4(c, pow(f,3.)*(.22+.14*uVivo)*uOp*(1.-l*.85)*(1.-uOro)); }'
          : ' vec3 rojo=mix(vec3(.47,.035,.01),vec3(1.,.231,.122),smoothstep(.08,.62,f)); rojo=mix(rojo,vec3(1.,.8,.7),pow(f,9.)*.85);' +
          ' float luz=max(dot(normalize(n),normalize(vec3(-.45,.75,.5))),0.); vec3 oro=mix(vec3(.17,.095,.025),vec3(.62,.43,.16),smoothstep(.05,.95,f*.5+luz*.55)); oro+=vec3(1.,.84,.52)*pow(luz,20.)*.3;' +
          ' rojo=mix(rojo, mix(vec3(1.,.231,.122), vec3(1.,.6,.46), pow(f,7.)*.7), uVivo); vec3 c=mix(rojo,oro,uOro); c=mix(c,vec3(.33,.04,.02),l*.72*(1.-uOro)); gl_FragColor=vec4(c,(1.-l*.68*(1.-uOro))*uOp); }')
    });
  }
  function Linea3D(escena, max, lados, radio, halR) {
    function malla(mat, r, orden) {
      var pos = new Float32Array(max * lados * 3), nor = new Float32Array(max * lados * 3), idx = [];
      for (var i = 0; i < max - 1; i++) for (var j = 0; j < lados; j++) { var a = i * lados + j, b = i * lados + (j + 1) % lados, c = a + lados, d = b + lados; idx.push(a, b, c, b, d, c); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(idx);
      var m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = orden; escena.add(m); return { g: g, m: m, r: r };
    }
    var nucleo = malla(matTubo(false), radio, 10), aura = malla(matTubo(true), halR, 11);
    var punta = sprite(0xff5a3a, 1, 1), centro = sprite(0xffe2d8, 1, 1, false); punta.renderOrder = 12; centro.renderOrder = 13; escena.add(punta); escena.add(centro);
    var tg = V(0, 0, 0), l = V(0, 0, 0), n = V(0, 0, 0), arriba = V(0, 1, 0), alt = V(0, 0, 1);
    var f = function (pts, tam, grosor, radios) {
      var N = Math.min(pts.length, max);
      [nucleo, aura].forEach(function (o) {
        var p = o.g.attributes.position.array, q = o.g.attributes.normal.array, r0 = o.r * (grosor == null ? 1 : grosor);
        for (var i = 0; i < N; i++) {
          var r = radios ? r0 * radios[i] : r0;
          tg.copy(pts[Math.min(N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
          if (i === 0) l.crossVectors(tg, Math.abs(tg.y) > .97 ? alt : arriba).normalize(); else l.addScaledVector(tg, -l.dot(tg)).normalize(); n.crossVectors(l, tg).normalize();
          for (var j = 0; j < lados; j++) {
            var a = j / lados * 6.28318, c = Math.cos(a), s = Math.sin(a), k = (i * lados + j) * 3;
            var nx = l.x * c + n.x * s, ny = l.y * c + n.y * s, nz = l.z * c + n.z * s;
            p[k] = pts[i].x + nx * r; p[k + 1] = pts[i].y + ny * r; p[k + 2] = pts[i].z + nz * r; q[k] = nx; q[k + 1] = ny; q[k + 2] = nz;
          }
        }
        o.g.setDrawRange(0, (N - 1) * lados * 6);
        o.g.attributes.position.needsUpdate = true; o.g.attributes.normal.needsUpdate = true;
      });
      var fin = pts[N - 1]; punta.position.copy(fin); centro.position.copy(fin); punta.scale.set(tam, tam, 1); centro.scale.set(tam * .28, tam * .28, 1);
    };
    f.vivo = function (v) { [nucleo, aura].forEach(function (o) { o.m.material.uniforms.uVivo.value = v; }); };
    f.ajustar = function (cerca, lejos, oro, op) { [nucleo, aura].forEach(function (o) { var u = o.m.material.uniforms; u.uLej.value.set(cerca, lejos); u.uOro.value = oro || 0; u.uOp.value = op == null ? 1 : op; }); punta.material.opacity = centro.material.opacity = (op == null ? 1 : op) * (1 - (oro || 0)); };
    return f;
  }

  function luces(escena, sol, hemiA, hemiB, iSol, iHemi, alcance, mapa) {
    var h = new T.HemisphereLight(hemiA, hemiB, iHemi); escena.add(h);
    var d = new T.DirectionalLight(sol, iSol); d.castShadow = true; d.shadow.mapSize.set(mapa || 2048, mapa || 2048);
    var c = d.shadow.camera; c.left = -alcance; c.right = alcance; c.top = alcance; c.bottom = -alcance; c.near = 1; c.far = 700;
    d.shadow.bias = -.0005; d.shadow.normalBias = .12; escena.add(d); escena.add(d.target); return d;
  }

  /* =============== LA PLAZA =============== */
  var plaza = new T.Scene(); plaza.background = col('#a9c4d6'); plaza.fog = new T.Fog(col('#b7c6cf'), 300, 1150);
  var solP = luces(plaza, 0xffe6bc, 0xbcd6ff, 0x55503c, 1.08, .52, 92, 3072); solP.position.set(-52, 66, 34);
  var SOLP = V(-52, 66, 34).normalize();
  var A = 13, B = 19, VUELTA = 1.14;
  var suelo = lienzo2d(4096, 4096, function (g, w) {
    var r = azar(5), M = w / 100, X = function (x) { return (x + 50) * M; }, i, k;
    function rect(x, z, a, b, c) { g.fillStyle = c; g.fillRect(X(x), X(z), a * M, b * M); }
    function granos(x, z, a, b, n, claro, oscuro, t) { for (var i = 0; i < n; i++) { g.fillStyle = r() > .5 ? claro : oscuro; g.beginPath(); g.arc(X(x + r() * a), X(z + r() * b), t * (.4 + r()), 0, 6.3); g.fill(); } }
    rect(-50, -50, 100, 100, '#6f6a61');
    for (var vx = -50; vx < 50; vx += 1.1) for (var vz = -50; vz < 50; vz += 1.1) { if (Math.abs(vx) < 29 && Math.abs(vz) < 37) continue; var tv = 128 + r() * 52 + (ruido(vx * .13, vz * .13) - .5) * 60 | 0; rect(vx + .05, vz + .05, 1.0, 1.0, 'rgb(' + tv + ',' + (tv - 6) + ',' + (tv - 17) + ')'); if (r() < .16) granos(vx, vz, 1.1, 1.1, 14, 'rgba(255,250,235,.4)', 'rgba(40,32,22,.45)', 2.2); }
    for (i = 0; i < 1400; i++) { var mx_ = -50 + r() * 100, mz_ = -50 + r() * 100; if (Math.abs(mx_) < 30 && Math.abs(mz_) < 38) continue; granos(mx_, mz_, 1.6, 1.6, 26, 'rgba(70,86,40,.5)', 'rgba(50,40,28,.4)', 2.4); }
    rect(-30.7, -38.7, 61.4, 77.4, '#cfcabd'); rect(-30.25, -38.25, 60.5, 76.5, '#48484c');
    rect(-30, -38, 60, 76, '#53555a'); granos(-30, -38, 60, 76, 26000, 'rgba(255,255,255,.1)', 'rgba(0,0,0,.22)', 3.5); // calles
    g.fillStyle = 'rgba(240,225,150,.8)'; for (var z = -36; z < 36; z += 3) { g.fillRect(X(-27.6), X(z), .16 * M, 1.5 * M); g.fillRect(X(27.45), X(z), .16 * M, 1.5 * M); }
    rect(-25.4, -32.4, 50.8, 64.8, '#7d776c'); // cordón
    for (var bx = -25; bx < 25; bx += 1.25) for (var bz = -32; bz < 32; bz += 1.25) { var t = 176 + r() * 46 | 0; rect(bx + .04, bz + .04, 1.19, 1.19, 'rgb(' + t + ',' + (t - 7) + ',' + (t - 20) + ')'); }
    rect(-22.8, -29.8, 45.6, 59.6, '#8b8578'); rect(-22.5, -29.5, 45, 59, '#56702f');
    g.save(); g.beginPath(); g.rect(X(-22.5), X(-29.5), 45 * M, 59 * M); g.clip();
    for (i = 0; i < 900; i++) { var px = X(-22.5 + r() * 45), pz = X(-29.5 + r() * 59), rad = (1 + r() * 4) * M, q = g.createRadialGradient(px, pz, 0, px, pz, rad), c = ['150,160,62', '46,78,30', '128,120,60', '82,120,44'][r() * 4 | 0]; q.addColorStop(0, 'rgba(' + c + ',.34)'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect(px - rad, pz - rad, rad * 2, rad * 2); }
    g.lineCap = 'round';
    for (i = 0; i < 90000; i++) { var x = X(-22.5 + r() * 45), y = X(-29.5 + r() * 59), a = r() * 6.3, L = 4 + r() * 11; g.strokeStyle = ['rgba(176,196,92,.55)', 'rgba(36,58,22,.55)', 'rgba(118,150,56,.6)', 'rgba(190,176,106,.4)'][r() * 4 | 0]; g.lineWidth = 1.2 + r() * 1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * .5, y + Math.sin(a) * L * .5 - 2, x + Math.cos(a + .4) * L, y + Math.sin(a + .4) * L); g.stroke(); }
    g.restore();
    function camino(f, ancho, c) { g.strokeStyle = c; g.lineWidth = ancho * M; g.beginPath(); f(); g.stroke(); }
    [[0, -29.5, 0, 29.5], [-22.5, 0, 22.5, 0]].forEach(function (l) { var f = function () { g.moveTo(X(l[0]), X(l[1])); g.lineTo(X(l[2]), X(l[3])); }; camino(f, 2.35, '#8f856c'); camino(f, 2, '#c6b695'); });
    granos(-1, -29.5, 2, 59, 5000, 'rgba(255,245,220,.6)', 'rgba(90,74,48,.5)', 2.6); granos(-22.5, -1, 45, 2, 4000, 'rgba(255,245,220,.6)', 'rgba(90,74,48,.5)', 2.6);
    var ov = function () { g.ellipse(X(0), X(0), A * M, B * M, 0, 0, 6.3); };
    camino(ov, 4.5, '#7e6b4a'); camino(ov, 3.9, '#d3bb8c');
    for (k = 0; k < 24000; k++) { var a2 = r() * 6.283, d = (r() - .5) * 3.7; g.fillStyle = ['rgba(255,246,222,.75)', 'rgba(108,86,56,.6)', 'rgba(170,140,100,.7)', 'rgba(130,128,124,.6)'][r() * 4 | 0]; g.beginPath(); g.arc(X(Math.sin(a2) * (A + d)), X(Math.cos(a2) * (B + d)), 1.5 + r() * 3.2, 0, 6.3); g.fill(); }
    g.fillStyle = '#cfc1a3'; g.beginPath(); g.arc(X(0), X(0), 5.6 * M, 0, 6.3); g.fill();
    for (var an = 0; an < 5; an++) { var ra = 3 + an * .52, nb = Math.round(ra * 8); for (var b = 0; b < nb; b++) { var t2 = 170 + r() * 55 | 0; g.strokeStyle = 'rgb(' + t2 + ',' + (t2 - 14) + ',' + (t2 - 40) + ')'; g.lineWidth = .46 * M; g.lineCap = 'butt'; g.beginPath(); g.arc(X(0), X(0), ra * M, b / nb * 6.283, (b + .9) / nb * 6.283); g.stroke(); } }
    for (var zz = -26; zz < 27; zz += 1.8) { rect(-29.2, zz, 3.4, .9, '#e4e0d6'); rect(25.8, zz, 3.4, .9, '#e4e0d6'); }
  }); suelo.anisotropy = 16;
  var baldosa = repetir(lienzo2d(256, 256, function (g) { var r = azar(9); g.fillStyle = '#6f6a60'; g.fillRect(0, 0, 256, 256); for (var x = 0; x < 256; x += 32) for (var y = 0; y < 256; y += 32) { var t = 128 + r() * 50 | 0; g.fillStyle = 'rgb(' + t + ',' + (t - 4) + ',' + (t - 12) + ')'; g.fillRect(x + 1, y + 1, 30, 30); } for (var i = 0; i < 2400; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.16)'; g.beginPath(); g.arc(r() * 256, r() * 256, .5 + r() * 1.6, 0, 6.3); g.fill(); } }));
  baldosa.repeat.set(230, 230); baldosa.anisotropy = 16;
  var base = new T.Mesh(new T.PlaneGeometry(1400, 1400), new T.MeshPhongMaterial({ map: baldosa, shininess: 1, specular: 0x000000 })); base.rotation.x = -Math.PI / 2; base.position.y = -.08; base.receiveShadow = true; plaza.add(base);
  var piso = new T.Mesh(new T.PlaneGeometry(100, 100), phong({ map: suelo })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; plaza.add(piso);

  // Fachadas: cinco maneras de abrir una pared (un vano de 3 × 3 = un piso).
  function fachada(estilo) {
    return repetir(lienzo2d(256, 256, function (g) {
      var r = azar(200 + estilo), i;
      g.fillStyle = '#efe9dc'; g.fillRect(0, 0, 256, 256);
      for (i = 0; i < 2600; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.2)' : 'rgba(90,70,50,.09)'; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); }
      if (estilo === 5) { for (i = 0; i < 9; i++) { g.fillStyle = 'rgba(80,60,40,.07)'; g.fillRect(r() * 256, r() * 256, 20 + r() * 80, 12 + r() * 60); } return; } // medianera ciega
      g.fillStyle = 'rgba(60,45,35,.28)'; g.fillRect(0, 238, 256, 8); g.fillStyle = '#fbf7ee'; g.fillRect(0, 230, 256, 8);
      function vidrio(x, y, w, h) { g.fillStyle = 'rgba(60,45,30,.35)'; g.fillRect(x - 6, y - 4, w + 14, h + 14); g.fillStyle = '#f4efe4'; g.fillRect(x - 7, y - 7, w + 14, h + 14); var q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, '#9fbfd4'); q.addColorStop(.42, '#3c5266'); q.addColorStop(1, '#1c2630'); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillStyle = '#e8e2d6'; g.fillRect(x + w / 2 - 2, y, 4, h); g.fillRect(x, y + h * .36, w, 3); g.fillStyle = 'rgba(255,240,200,.25)'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w * .6, y); g.lineTo(x + w * .8, y); g.lineTo(x + w * .2, y + h); g.fill(); }
      if (estilo === 0) { vidrio(78, 58, 100, 130); g.fillStyle = '#d9d2c2'; g.fillRect(64, 196, 128, 12); }
      if (estilo === 1) { [32, 152].forEach(function (x) { vidrio(x, 54, 72, 140); }); }
      if (estilo === 2) { vidrio(86, 62, 84, 124); [[36, 58], [178, 58]].forEach(function (p) { g.fillStyle = '#4f6b58'; g.fillRect(p[0], p[1], 42, 132); g.fillStyle = 'rgba(0,0,0,.3)'; for (var y = p[1] + 6; y < p[1] + 126; y += 10) g.fillRect(p[0] + 4, y, 34, 3); }); }
      if (estilo === 3) { vidrio(30, 66, 196, 108); g.fillStyle = '#c9bfae'; g.fillRect(14, 30, 228, 18); }
      if (estilo === 4) { g.fillStyle = '#e9e2d2'; g.beginPath(); g.arc(128, 92, 58, Math.PI, 0); g.fill(); g.fillStyle = '#33465a'; g.beginPath(); g.arc(128, 92, 46, Math.PI, 0); g.fill(); vidrio(82, 94, 92, 128); }
    }));
  }
  function techado(tipo) {
    return repetir(lienzo2d(256, 256, function (g) {
      var r = azar(300 + tipo), x, y, t;
      g.fillStyle = tipo ? '#77736c' : '#6a6460'; g.fillRect(0, 0, 256, 256);
      if (!tipo) for (y = 0; y < 256; y += 32) for (x = -16; x < 256; x += 24) { t = 150 + r() * 105 | 0; var q = g.createLinearGradient(x, 0, x + 22, 0); q.addColorStop(0, 'rgb(' + (t * .6 | 0) + ',' + (t * .58 | 0) + ',' + (t * .55 | 0) + ')'); q.addColorStop(.45, 'rgb(' + t + ',' + t + ',' + t + ')'); q.addColorStop(1, 'rgb(' + (t * .55 | 0) + ',' + (t * .53 | 0) + ',' + (t * .5 | 0) + ')'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22, y); g.lineTo(x + 22, y + 26); g.quadraticCurveTo(x + 11, y + 38, x, y + 26); g.fill(); g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(x, y, 22, 4); }
      else { for (x = 0; x < 5200; x++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.18)'; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); } g.strokeStyle = 'rgba(30,28,26,.45)'; g.lineWidth = 3; for (y = 40; y < 256; y += 84) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 3); g.stroke(); } }
    }));
  }
  var triGeo = (function () { var g = new T.BufferGeometry(), p = [], n = [], u = []; // prisma de techo a dos aguas: base 1×1, alto 1, cumbrera en X
    function cara(a, b, c) { var ab = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), ac = V(c[0] - a[0], c[1] - a[1], c[2] - a[2]), nn = ab.cross(ac).normalize();[a, b, c].forEach(function (q) { p.push(q[0], q[1], q[2]); n.push(nn.x, nn.y, nn.z); u.push(q[0] + .5 + q[2] * Math.abs(nn.x), Math.abs(nn.x) > .5 ? q[1] : q[2] + .5); }); }
    var a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [-.5, 1, 0], f = [.5, 1, 0];
    cara(a, b, f); cara(a, f, e); cara(c, d, e); cara(c, e, f); cara(b, c, f); cara(d, a, e);
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g; })();
  var paredGeo = new T.PlaneGeometry(1, 1);

  (function () { // árboles, matas, bancos, fuente y el barrio
    var r = azar(11), copas = [], manchas = [], briznas = [], J = junta();
    var liz = function (o) { o.vertexColors = true; return phong(o); };
    var MF = [0, 1, 2, 3, 4, 5].map(function (i) { return liz({ map: fachada(i) }); });
    var MT = [liz({ map: techado(0) }), liz({ map: techado(1) })];
    var ML = liz({}), MV = liz({ shininess: 80, specular: col('#9fb4c4') }), MCORTEZA = liz({ map: ROCA.alb, normalMap: ROCA.nor });
    var tronco = new T.CylinderGeometry(.55, 1, 1, 9);
    function arbol(x, z, s) {
      J.poner(MCORTEZA, tronco, x, 1.5 * s, z, .3 * s, 3 * s, .3 * s, r() * 6, '#8a6446', [1, 3]);
      var t = Math.floor(r() * 4), c = VERDES[Math.floor(r() * VERDES.length)], tam = (.82 + [0, .28, .62][Math.floor(r() * 3)] * .7) * s;
      for (var i = 0; i < 7; i++) {
        var a = i * 2.4 + r(), d = i ? (1 + r() * .7) * tam : 0, hy = (i ? 3.1 + r() * 1.4 : 4.7) * s;
        J.poner(MCORTEZA, tronco, x + Math.cos(a) * d * .4, hy * .78, z + Math.sin(a) * d * .4, .1 * s, d * 1.1 + .4, .1 * s, 0, '#6e5038', [1, 2], Math.sin(a) * .7, -Math.cos(a) * .7);
        copas.push({ x: x + Math.cos(a) * d, y: hy, z: z + Math.sin(a) * d, s: (i ? .95 + r() * .5 : 1.5) * tam, sy: .85 + r() * .3, t: i % 3 === 2 ? (t + 1) % 4 : t, c: i === 4 ? '#a9a86a' : c, ry: r() * 6 });
      }
      manchas.push({ x: x + .6, y: .035, z: z - .4, s: 3.3 * tam }); manchas.push({ x: x, y: .045, z: z, s: .8 * s });
    }
    for (var i = 0; i < 18; i++) { var a = (i + .5) / 18 * 6.283; arbol(Math.sin(a) * (A + 6.2 + r() * 1.2), Math.cos(a) * (B + 6.2 + r() * 1.2), .85 + r() * .4); }
    [[-6, -9, 1.1], [6.5, 8, .95], [-6.5, 9.5, .8], [6, -10, .9]].forEach(function (p) { arbol(p[0], p[1], p[2]); });
    for (var z = -68; z <= 68; z += 8) { arbol(-33.2, z, .62 + r() * .25); arbol(33.2, z + 3, .62 + r() * .25); }
    // briznas y canteros
    for (i = 0; i < 60000 && briznas.length < 17000; i++) {
      var x = -22.3 + r() * 44.6, zz = -29.3 + r() * 58.6, e = Math.hypot(x / A, zz / B), dv = Math.abs(e - 1) * A;
      if (dv < 2.6 || Math.abs(x) < 1.4 || Math.abs(zz) < 1.4 || Math.hypot(x, zz) < 6) continue;
      briznas.push({ x: x, y: 0, z: zz, s: .22 + r() * .34, sy: .7 + r() * .8, ry: r() * 6, c: ['#8fa84c', '#769a42', '#a4ac62', '#628a3a'][r() * 4 | 0] });
    }
    for (i = 0; i < 90; i++) { // arbustos en los bordes del césped, tres tamaños
      var lado = i % 2 ? 1 : -1, bx = i < 50 ? lado * (21 + r()) : -20 + r() * 40, bz = i < 50 ? -28 + r() * 56 : lado * (28 + r()), bs = [.45, .7, 1.05][r() * 3 | 0];
      if (Math.abs(bx) < 2 || Math.abs(bz) < 2) continue;
      copas.push({ x: bx, y: bs * .55, z: bz, s: bs, sy: .8, t: r() * 4 | 0, c: VERDES[r() * 7 | 0], ry: r() * 6 }); manchas.push({ x: bx, y: .04, z: bz, s: bs * 1.7 });
    }
    for (var j = 0; j < 12; j++) { // bancos
      var b = (j + .2) / 12 * 6.283, x2 = Math.sin(b) * (A + 3.2), z2 = Math.cos(b) * (B + 3.2), ry = Math.atan2(x2 / (A * A), z2 / (B * B));
      var fx = Math.sin(ry), fz = Math.cos(ry);
      for (var lis = -1; lis <= 1; lis++) J.poner(ML, caja, x2 + fx * lis * .27, .58, z2 + fz * lis * .27, 2.5, .1, .22, ry, '#a06436');
      for (lis = 0; lis < 2; lis++) J.poner(ML, caja, x2 + fx * .46, .95 + lis * .32, z2 + fz * .46, 2.5, .22, .1, ry, '#8e5530');
      [-1, 1].forEach(function (k) { J.poner(ML, caja, x2 + Math.cos(ry) * k, .3, z2 - Math.sin(ry) * k, .14, .6, .8, ry, '#2b2d30'); });
      manchas.push({ x: x2, y: .05, z: z2, s: 1.6 });
    }
    var paredes = ['#f1e7d0', '#d9a066', '#c4735a', '#ece8df', '#a8bfc9', '#e6c47e', '#bda88c', '#b7c4a2', '#d8a9a0', '#9fa6ad'];
    var tejas = ['#a8553c', '#8a4234', '#c0784e', '#5c6670', '#6f7a5a', '#7c5142'];
    var azoteas = ['#b9b4aa', '#8f8b84', '#a79d8c', '#c9c3b6', '#77787a'];
    var prevE = -1, prevC = -1, prevT = -1, lejana = false;
    function casa(gx, gz, w, d) {
      var pisos = 1 + Math.floor(r() * r() * 4.2), hp = 2.5 + r() * .5, h = pisos * hp;
      var est = Math.floor(r() * 5); if (est === prevE) est = (est + 1) % 5; prevE = est;
      var ci = Math.floor(r() * paredes.length); if (ci === prevC) ci = (ci + 3) % paredes.length; prevC = ci; var c = paredes[ci];
      var ciega = r() < .35 ? (r() < .5 ? 0 : 1) : -1;
      [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]].forEach(function (f, i) {
        var m = (i > 1 && i - 2 === ciega) ? MF[5] : MF[est];
        J.poner(m, paredGeo, gx + f[0], h / 2, gz + f[1], f[3], h, 1, f[2], c, [Math.max(1, Math.round(f[3] / 2.3)), pisos]);
      });
      J.poner(ML, caja, gx, h + .06, gz, w + .3, .16, d + .3, 0, '#ded8ca'); // cornisa
      var tipo = Math.floor(r() * 3); if (tipo === prevT) tipo = (tipo + 1) % 3; prevT = tipo;
      if (tipo < 2) { // dos aguas, con la cumbrera en X o en Z
        var gira = tipo === 1, tc = tejas[Math.floor(r() * tejas.length)], alt = 1 + r() * 1.3;
        J.poner(MT[0], triGeo, gx, h + .12, gz, gira ? d + .5 : w + .5, alt, gira ? w + .5 : d + .5, gira ? Math.PI / 2 : 0, tc, [(gira ? d : w) / 2.2, 2.2]);
        if (r() < .7) { J.poner(ML, caja, gx + (r() - .5) * w * .4, h + alt * .75, gz + (r() - .5) * d * .3, .5, 1.1, .5, 0, '#8d5a48'); J.poner(ML, caja, gx, h + alt + .12, gz, gira ? .3 : w + .5, .18, gira ? d + .5 : .3, 0, '#5e3128'); }
      } else { // azotea con parapeto, tanque, equipos y claraboya
        J.poner(MT[1], caja, gx, h + .17, gz, w - .1, .1, d - .1, 0, azoteas[Math.floor(r() * azoteas.length)], [w / 4, d / 4]);
        [[0, d / 2 - .1, w, .2], [0, -d / 2 + .1, w, .2], [w / 2 - .1, 0, .2, d], [-w / 2 + .1, 0, .2, d]].forEach(function (p) { J.poner(ML, caja, gx + p[0], h + .42, gz + p[1], p[2], .55, p[3], 0, c); });
        var tx = gx + (r() - .5) * w * .5, tz = gz + (r() - .5) * d * .5;
        J.poner(ML, new T.CylinderGeometry(.5, .5, 1, 14), tx, h + 1.1, tz, 1 + r() * .5, 1 + r() * .7, 1 + r() * .5, 0, r() < .5 ? '#5d6468' : '#c9c4ba');
        for (var e = 0; e < 1 + r() * 3; e++) J.poner(ML, caja, gx + (r() - .5) * w * .7, h + .45, gz + (r() - .5) * d * .7, .5 + r() * .7, .4, .4 + r() * .5, r(), '#aeb4b8');
        J.poner(MV, caja, gx + (r() - .5) * w * .4, h + .34, gz + (r() - .5) * d * .4, 1.1, .2, .8, 0, '#3d5466');
      }
      if (!lejana && pisos > 1 && r() < .7) for (var p = 1; p < pisos; p++) { // balcones
        var lx = r() < .5 ? 0 : w * .2, bw = w * (.35 + r() * .5);
        J.poner(ML, caja, gx + lx * .5, p * hp + .1, gz + d / 2 + .42, bw, .16, .86, 0, '#cfc8ba');
        J.poner(ML, caja, gx + lx * .5, p * hp + .98, gz + d / 2 + .82, bw, .09, .09, 0, '#34383c');
        for (var bb = -bw / 2; bb <= bw / 2; bb += .36) J.poner(ML, caja, gx + lx * .5 + bb, p * hp + .57, gz + d / 2 + .82, .06, .8, .06, 0, '#34383c');
        if (r() < .5) copas.push({ x: gx + lx * .5 + (r() - .5) * bw * .7, y: p * hp + .45, z: gz + d / 2 + .5, s: .34, t: 1, c: '#7f9450', ry: r() * 6 });
      }
      J.poner(MV, paredGeo, gx + (r() - .5) * w * .5, 1.05, gz + d / 2 + .03, 1.05, 2.1, 1, 0, ['#4a3426', '#2f4a44', '#5b2f28'][r() * 3 | 0]);
      if (r() < .35) J.poner(ML, caja, gx, 2.45, gz + d / 2 + .5, w * .8, .12, 1, 0, ['#b4432f', '#2f6a5a', '#d2a13c', '#3f5f8c'][r() * 4 | 0], null, .22);
      if (!lejana) manchas.push({ x: gx, y: .0, z: gz, s: Math.max(w, d) * .82 });
    }
    for (var gx = -336; gx <= 154; gx += 9.6) for (var gz = -226; gz <= 168; gz += 9.6) {
      if (Math.abs(gx) < 37 && Math.abs(gz) < 45) continue;
      if (gz < -210 && Math.abs(gx) < 262) continue;
      lejana = gx < -105 || gx > 100 || gz < -135 || gz > 115;
      if (r() < .09) { arbol(gx - 2, gz, 1); arbol(gx + 2.4, gz + 1.5, .75); continue; }
      var w = 6 + r() * 2.4, d = 5.6 + r() * 2.6;
      if (r() < .3) { var w1 = w * (.4 + r() * .2); casa(gx - (w - w1) / 2, gz + (r() - .5), w1 - .05, d * (.8 + r() * .25)); casa(gx + w1 / 2, gz + (r() - .5), w - w1 - .05, d * (.8 + r() * .25)); }
      else casa(gx + (r() - .5) * .8, gz + (r() - .5) * .8, w, d);
    }
    // calles del barrio y autos
    var rueda = new T.CylinderGeometry(.5, .5, 1, 14); rueda.rotateZ(Math.PI / 2);
    // cuatro carrocerías de perfil (z adelante, y arriba) y vidrios que reflejan el cielo y las fachadas
    var reflejoT = lienzo2d(512, 256, function (g) { var q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#3f6fa8'); q.addColorStop(.46, '#e8f1f8'); q.addColorStop(.52, '#57504a'); q.addColorStop(1, '#22201e'); g.fillStyle = q; g.fillRect(0, 0, 512, 256); var rr = azar(5); for (var i = 0; i < 46; i++) { g.fillStyle = ['#8a5a44', '#c9b79a', '#4a5a50', '#2f343a'][rr() * 4 | 0]; g.fillRect(i * 12, 128 - 8 - rr() * 34, 10, 42); } g.fillStyle = 'rgba(255,255,255,.9)'; for (i = 0; i < 4; i++) g.fillRect(40 + i * 130, 20, 26, 90); });
    reflejoT.mapping = T.EquirectangularReflectionMapping;
    var MPINT = parchar(phong({ vertexColors: true, shininess: 90, specular: col('#8fa0b0'), envMap: reflejoT, reflectivity: .2, combine: T.MixOperation }), 'pintura');
    var MVID = parchar(phong({ vertexColors: true, shininess: 140, specular: col('#ffffff'), envMap: reflejoT, reflectivity: .62, combine: T.MixOperation }), 'vidrio');
    function perfil(pts, ancho, bisel) { var sh = new T.Shape(); pts.forEach(function (p, i) { if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); }); var g = new T.ExtrudeGeometry(sh, { depth: ancho - bisel * 2, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 2 }); g.translate(0, 0, -(ancho - bisel * 2) / 2); g.rotateY(-Math.PI / 2); return g; }
    var BAJO = [[-1.95, .42], [-1.9, .98], [-1.5, 1.06], [.95, 1.05], [1.75, .9], [1.98, .68], [1.95, .4], [1.6, .32], [-1.6, .32]];
    var MODELOS = [ // sedán, hatchback, camioneta cerrada, pickup
      { c: BAJO, v: [[-1.22, 1.02], [-.68, 1.55], [.32, 1.57], [1.0, 1.02]], t: [-.18, 1.55, .98] },
      { c: [[-1.62, .42], [-1.66, 1.02], [.9, 1.04], [1.62, .88], [1.82, .66], [1.78, .34], [-1.4, .32]], v: [[-1.66, 1.0], [-1.42, 1.6], [.18, 1.62], [.95, 1.02]], t: [-.62, 1.62, 1.55] },
      { c: [[-1.95, .5], [-1.95, 1.16], [1.0, 1.18], [1.85, 1.02], [2.02, .76], [1.98, .42], [1.6, .38], [-1.6, .38]], v: [[-1.92, 1.14], [-1.78, 1.92], [.42, 1.94], [1.08, 1.16]], t: [-.68, 1.94, 2.2] },
      { c: [[-2.2, .5], [-2.2, 1.04], [1.05, 1.06], [1.95, .92], [2.12, .7], [2.08, .42], [-1.9, .38]], v: [[-.32, 1.02], [-.24, 1.72], [.66, 1.74], [1.22, 1.04]], t: [.2, 1.74, .95], caja: true }
    ].map(function (m) { return { cuerpo: perfil(m.c, 1.84, .16), vidrio: perfil(m.v, 1.66, .1), t: m.t, caja: m.caja }; });
    function auto(x, z, ry) {
      var c = ['#c8ccd0', '#3a424a', '#a8352a', '#31577f', '#e8e6e0', '#d09a2c', '#4f6d55'][r() * 7 | 0], s = .92 + r() * .14, co = Math.cos(ry), si = Math.sin(ry), m = MODELOS[r() * 4 | 0];
      J.poner(MPINT, m.cuerpo, x, 0, z, s, s, s, ry, c);
      J.poner(MVID, m.vidrio, x, 0, z, s, s, s, ry, '#6d8ea8');
      J.poner(MPINT, caja, x + si * m.t[0] * s, m.t[1] * s, z + co * m.t[0] * s, 1.56 * s, .09, m.t[2] * s, ry, c);
      if (m.caja) [[-.84, -1.25, .14, 1.7], [.84, -1.25, .14, 1.7], [0, -2.12, 1.8, .14]].forEach(function (p) { J.poner(MPINT, caja, x + co * p[0] * s + si * p[1] * s, 1.18 * s, z - si * p[0] * s + co * p[1] * s, p[2] * s, .3 * s, p[3] * s, ry, c); });
      [[-.85, 1.25], [.85, 1.25], [-.85, -1.25], [.85, -1.25]].forEach(function (q) { J.poner(ML, rueda, x + co * q[0] * s + si * q[1] * s, .36 * s, z - si * q[0] * s + co * q[1] * s, .34, .72 * s, .72 * s, ry, '#141414'); });
      [-.55, .55].forEach(function (q) { J.poner(ML, caja, x + co * q + si * 1.96 * s, .78 * s, z - si * q + co * 1.96 * s, .36, .16, .06, ry, '#fff2c4'); });
      manchas.push({ x: x, y: .06, z: z, s: 2.2 });
    }
    [-101, -62.4, -43.2, 43.2, 62.4, 101].forEach(function (cx) { J.poner(MT[1], caja, cx, -.02, -10, 3.4, .1, 260, 0, '#5a5c60', [1, 70]); for (var z = -100; z < 90; z += 7 + r() * 16) auto(cx + (r() < .5 ? -.85 : .85), z, r() < .5 ? 0 : Math.PI); });
    for (var za = -34; za < 35; za += 5.2 + r() * 7) { auto(-28.6, za, 0); auto(28.6, za + 3, Math.PI); }
    for (var xa = -24; xa < 25; xa += 6 + r() * 8) { auto(xa, -35.6, Math.PI / 2); auto(xa + 3, 35.6, -Math.PI / 2); }
    // Frentes sobre la vereda: casas bajas en línea, entradas, toldos, árboles de alineación, faroles apagados y contenedores.
    var toldos = ['#b4432f', '#2f6a5a', '#d2a13c', '#3f5f8c', '#8c3f55'];
    function frente(x, z, nx, nz, ancho, fondo) { // (nx,nz) mira a la plaza
      var ry = Math.atan2(nx, nz), h = (1 + (r() < .55 ? 1 : 0)) * (2.6 + r() * .4), wx = Math.abs(nz) ? ancho : fondo, wz = Math.abs(nz) ? fondo : ancho;
      var cx = x - nx * fondo / 2, cz = z - nz * fondo / 2, est = r() * 5 | 0, c = paredes[r() * paredes.length | 0];
      [[0, wz / 2, 0, wx], [0, -wz / 2, Math.PI, wx], [wx / 2, 0, Math.PI / 2, wz], [-wx / 2, 0, -Math.PI / 2, wz]].forEach(function (f) { J.poner(MF[est], paredGeo, cx + f[0], h / 2, cz + f[1], f[3], h, 1, f[2], c, [Math.max(1, Math.round(f[3] / 2.3)), Math.round(h / 2.8)]); });
      J.poner(ML, caja, cx, h + .06, cz, wx + .3, .16, wz + .3, 0, '#ded8ca');
      J.poner(MT[0], triGeo, cx, h + .12, cz, ancho + .1, .9 + r(), fondo + .5, ry, tejas[r() * tejas.length | 0], [ancho / 2.2, 2.2]);
      var ux = Math.abs(nz), uz = Math.abs(nx), o = (r() - .5) * ancho * .4;
      J.poner(MV, paredGeo, x + ux * o + nx * .05, 1.1, z + uz * o + nz * .05, 1.2, 2.2, 1, ry, ['#4a3426', '#2f4a44', '#5b2f28'][r() * 3 | 0]);
      J.poner(MLOSA, caja, x + ux * o + nx * .3, .1, z + uz * o + nz * .3, 1.6, .2, .6, ry, '#cfc8ba');
      if (r() < .6) J.poner(ML, caja, x + nx * .6, 2.45, z + nz * .6, ancho * .86, .12, 1.25, ry, toldos[r() * toldos.length | 0], null, .26);
      manchas.push({ x: cx, y: 0, z: cz, s: Math.max(wx, wz) * .82 });
    }
    function farol(x, z, nx, nz) { J.poner(ML, tronco, x, 1.9, z, .09, 3.8, .09, 0, '#2f3336'); J.poner(ML, caja, x + nx * .45, 3.78, z + nz * .45, Math.abs(nx) ? .9 : .1, .1, Math.abs(nz) ? .9 : .1, 0, '#2f3336'); J.poner(MV, caja, x + nx * .95, 3.7, z + nz * .95, .5, .22, .5, 0, '#8e979c'); manchas.push({ x: x, y: .04, z: z, s: .6 }); }
    function contenedor(x, z, ry) { var c = r() < .5 ? '#2f6a4a' : '#4d5860'; J.poner(MPINT, caja, x, .65, z, 1.7, 1.1, .95, ry, c); J.poner(MPINT, caja, x, 1.26, z, 1.8, .14, 1.05, ry, '#23282c'); manchas.push({ x: x, y: .04, z: z, s: 1.6 }); }
    [-1, 1].forEach(function (l) {
      for (var x = -33.6; x < 33;) { var a = 5 + r() * 3; frente(x + a / 2, l * 41.4, 0, -l, a - .15, 6 + r()); x += a; }
      for (var z = -37; z < 36;) { var b = 5 + r() * 3; frente(l * 33.4, z + b / 2, -l, 0, b - .15, 5.6 + r()); z += b; }
      for (x = -30; x <= 31; x += 6.6) { arbol(x + r(), l * 39.7, .42 + r() * .14); if (r() < .55) farol(x + 3.2, l * 39.1, 0, -l); else contenedor(x + 3.2, l * 39.7, 0); }
      for (z = -33; z <= 34; z += 7.4) { arbol(l * 31.8, z + r(), .4 + r() * .14); if (r() < .6) farol(l * 31.1, z + 3.6, -l, 0); else contenedor(l * 32.1, z + 3.6, Math.PI / 2); }
      for (x = -29.5; x < 30; x += 1.9) J.poner(MLOSA, caja, x, .07, l * 38.45, 1.82, .22, .34, 0, '#d6d0c2');
      for (z = -37.5; z < 38; z += 1.9) J.poner(MLOSA, caja, l * 30.45, .07, z, .34, .22, 1.82, 0, '#d6d0c2');
    });
    J.armar(plaza);
    bosque(plaza, copas, 30); contacto(plaza, manchas); matas(plaza, briznas);
    // fuente y bebedero
    var piedra = liso({ map: ROCA.alb, normalMap: ROCA.nor, color: col('#e6dcc6') }, 'fpiedra');
    function torno(perfil, m) { var g = new T.LatheGeometry(perfil.map(function (p) { return new T.Vector2(p[0], p[1]); }), 56); var o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; plaza.add(o); return o; }
    torno([[3.25, 0], [3.3, .3], [3.05, .42], [3.05, .86], [3.15, .95], [2.62, .98], [2.55, .5], [.01, .45]], piedra);
    torno([[.7, .4], [.45, 1], [.35, 1.8], [.55, 2], [1.35, 2.35], [1.4, 2.5], [1.15, 2.5], [.2, 2.3], [.18, 3.1], [.35, 3.3], [.01, 3.5]], piedra);
    var beb = new T.Mesh(new T.CylinderGeometry(.28, .4, 1.2, 16), piedra); beb.position.set(-A - 3.4, .6, 4); beb.castShadow = true; plaza.add(beb);
  })();
  var uAgua = { uT: { value: 0 }, uSol: { value: SOLP } };
  var matAgua = new T.ShaderMaterial({
    uniforms: uAgua, transparent: true,
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: [
      'varying vec3 w; uniform float uT; uniform vec3 uSol;',
      'float h(vec2 p){ float r=length(p); return sin(r*11.-uT*5.)*.035*(1.-smoothstep(.4,2.6,r)*.5) + sin(dot(p,vec2(7.,4.))+uT*3.1)*.016 + sin(dot(p,vec2(-5.,9.))-uT*2.3)*.013 + sin(length(p-vec2(1.3,.6))*17.-uT*7.)*.012; }',
      'void main(){ vec2 p=w.xz; float e=.02; vec3 n=normalize(vec3(-(h(p+vec2(e,0.))-h(p-vec2(e,0.)))/(2.*e), 1., -(h(p+vec2(0.,e))-h(p-vec2(0.,e)))/(2.*e)));',
      ' vec3 v=normalize(cameraPosition-w); vec3 r=reflect(-v,n);',
      ' vec3 cielo=mix(vec3(.86,.9,.93), vec3(.22,.45,.72), clamp(r.y,0.,1.)); float copas=smoothstep(.45,.75, sin(r.x*9.+p.x*2.)*sin(r.z*8.+p.y*1.7)*.5+.5); cielo=mix(cielo, vec3(.13,.22,.1), copas*.7);',
      ' float f=.18+.82*pow(1.-max(dot(n,v),0.),3.); vec3 fondo=vec3(.04,.19,.2)+vec3(.05,.1,.09)*smoothstep(-.02,.05,h(p));',
      ' vec3 c=mix(fondo,cielo,clamp(f+n.x*1.6,0.,1.)); c+=vec3(1.,.93,.75)*pow(max(dot(r,uSol),0.),60.)*1.4;',
      ' gl_FragColor=vec4(c,.97); }'].join('\n')
  });
  [[2.62, .84, 0], [1.2, 2.46, 0]].forEach(function (a) { var m = new T.Mesh(new T.CircleGeometry(a[0], 64), matAgua); m.rotation.x = -Math.PI / 2; m.position.y = a[1]; plaza.add(m); });
  (function () { var r = azar(61); for (var i = 0; i < 260; i++) { var k = r(), a = r() * 6.283, d = .2 + k * 1.9; var s = sprite(0xeaf6ff, .1 + r() * .2, .7, false); s.position.set(Math.cos(a) * d, 3.4 + 1.1 * k - 3.6 * k * k, Math.sin(a) * d); plaza.add(s); } })();

  // Luz roja del resorte sobre el pasto y las copas.
  var rojas = [];
  for (var lr = 0; lr < 8; lr++) { var la = (lr + .5) / 8 * 6.283, pl = new T.PointLight(0xff2a10, 0, 17, 1.6); pl.position.set(Math.sin(la) * A, 2.4, Math.cos(la) * B); plaza.add(pl); rojas.push(pl); }
  var brasaT = lienzo2d(1024, 1024, function (g) { var M = 1024 / 56; g.filter = 'blur(26px)'; g.strokeStyle = 'rgba(255,50,20,.95)'; g.lineWidth = 2.6 * M; g.beginPath(); g.ellipse(512, 512, A * M, B * M, 0, 0, 6.3); g.stroke(); });
  var brasa = new T.Mesh(new T.PlaneGeometry(56, 56), new T.MeshBasicMaterial({ map: brasaT, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); brasa.rotation.x = -Math.PI / 2; brasa.position.y = .12; plaza.add(brasa);

  // Nubes del estirón: una capa entre la plaza y la punta.
  var nubesP = [];
  (function () { var r = azar(23); for (var i = 0; i < 42; i++) { var z = -20 - r() * 330; var n = nube((r() - .5) * 190, 6 + r() * 22 + Math.max(0, -z - 150) * .08, z, 30 + r() * 36, 0); n.userData = { z: z, x: n.position.x }; plaza.add(n); nubesP.push(n); } })();

  var lineaP = Linea3D(plaza, 4300, 10, .172, .42);
  var LAPS = [[0, .42], [.5, 1.0], [1, 2.5], [2, 10], [3.5, 17], [5.5, 24], [7.5, 30.4]];
  function vueltas(t) { return t < 9 ? claves(LAPS, t) : 42; }
  window.vueltasEn = vueltas;
  function resorte(s) { var a = 6.283185 * s, k = 1 + .022 * Math.sin(s * 2.4) * sm(0, 1.5, s); return V(A * k * Math.sin(a), .4 + s * VUELTA, B * k * Math.cos(a)); }
  function destino(f) { return V(Math.sin(f * 9.42) * 9 * (1 - f * .4), .4 + f * 44 + Math.sin(f * 14) * 2.5 * f, B - f * 325); }
  var camP = new T.PerspectiveCamera(40, W / H, 1, 3000);
  function orbita(cam, obj, dist, pitch, az) { var p = pitch * Math.PI / 180, a = az * Math.PI / 180; cam.position.set(obj.x + dist * Math.cos(p) * Math.sin(a), obj.y + dist * Math.sin(p), obj.z + dist * Math.cos(p) * Math.cos(a)); cam.lookAt(obj); }

  function plazaFrame(t) {
    var s = vueltas(t), estira = t >= 11 ? cl((t - 11.55) / 1.85) : 0, pts = [], n = Math.ceil(s * 100);
    for (var i = 0; i <= n; i++) {
      var si = s * i / n, p = resorte(si);
      if (estira > 0) { var f = si / 42, o = sm(0, 1, estira * 2.15 - (1 - f) * 1.1); if (o > 0) p.lerp(destino(f), o); }
      pts.push(p);
    }
    var lejos = 0;
    if (t < 9) {
      var alto = claves([[0, 0], [2, 6], [4.5, 14], [7.5, 18]], t);
      var obj = V(0, alto, claves([[0, 6.2], [2, 4.5], [4.5, 2.5], [7.5, 2]], t));
      orbita(camP, obj, claves([[0, 92], [2, 102], [4.5, 124], [7.5, 138]], t), claves([[0, 84], [.8, 76], [2, 55], [4.5, 32], [7.5, 27]], t), claves([[0, 0], [2, 14], [4.5, 48], [7.5, 98]], t));
    } else {
      var punta = pts[pts.length - 1], k = sm(.08, 1.15, estira);
      var obj2 = V(0, 22, 1).lerp(V(punta.x * .6, punta.y - 2, punta.z + 40), k);
      orbita(camP, obj2, lerp(lerp(146, 134, sm(11.5, 12, t)), 92, k), lerp(27, 20, k), lerp(34, 4, sm(11.5, 13, t)));
      lejos = estira;
    }
    var vis = sm(.12, .55, lejos);
    nubesP.forEach(function (nu, i) { nu.visible = vis > 0; nu.material.opacity = vis * (.18 + (i % 5) * .05); nu.position.x = nu.userData.x + (t - 11.5) * (i % 2 ? 2.4 : -2.4); });
    var enc = sm(.6, 9, s) * (1 - sm(0, .5, estira));
    rojas.forEach(function (l, i) { l.intensity = enc * (1.5 + .25 * Math.sin(t * 5 + i)); });
    brasa.material.opacity = enc * .5; uAgua.uT.value = t;
    var d = camP.position.distanceTo(pts[pts.length - 1]);
    var dc = camP.position.distanceTo(V(0, s * VUELTA / 2, 0));
    var frente = V(-camP.position.x, 0, -camP.position.z).normalize(), prof = 1 - sm(0, .35, estira);
    var radios = pts.map(function (p) { var h = (p.x * frente.x + p.z * frente.z) / 15; return lerp(1, lerp(1.42, .6, cl(h * .5 + .5)), prof); });
    if (estira > .05) lineaP.ajustar(1e6, 2e6); else lineaP.ajustar(dc - 9, dc + 13);
    lineaP(pts, d * .055, Math.max(1, d / 108), radios);
    U.uSol.value.copy(SOLP); U.uAire.value.set(190, .0028, 0, 0); U.uAireA.value.set('#b4c8d8'); U.uAireB.value.set('#e8d9c0'); U.uTras.value = .42; U.uBorde.value = .25;
    return [plaza, camP];
  }

  /* =============== cielo, cordilleras y nubes de montaña =============== */
  function cielo() {
    var m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { a: { value: col('#2b4f86') }, m: { value: col('#86a6c8') }, h: { value: col('#f1c99c') }, uSol: U.uSol },
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: [
        'varying vec3 d; uniform vec3 a,m,h,uSol;',
        'float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
        'float rd(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }',
        'float fb(vec2 p){ float s=0., k=.5; for(int i=0;i<5;i++){ s+=k*rd(p); p*=2.03; k*=.5; } return s; }',
        'void main(){ vec3 v=normalize(d); float s=max(dot(v,uSol),0.);',
        ' vec3 c=mix(h,m,smoothstep(-.02,.13,v.y)); c=mix(c,a,smoothstep(.1,.42,v.y));',
        ' c=mix(c, vec3(1.,.72,.45), pow(s,3.)*.55*(1.-smoothstep(.0,.35,v.y)));',
        ' vec2 q=vec2(atan(v.x,-v.z)*2.6, v.y*15.); float nb=smoothstep(.48,.78,fb(q+fb(q*1.7)*1.4))*smoothstep(.02,.09,v.y)*(1.-smoothstep(.3,.5,v.y));',
        ' c=mix(c, mix(vec3(.62,.62,.74), vec3(1.,.82,.62), smoothstep(.35,.8,fb(q*2.+vec2(0.,.7)))+s*.5), nb*.85);',
        ' c+=vec3(1.,.8,.52)*(pow(s,22.)*.55+pow(s,600.)*.9);',
        ' gl_FragColor=vec4(c,1.); }'].join('\n')
    });
    var e = new T.Mesh(new T.SphereGeometry(1200, 48, 32), m); e.renderOrder = -10; e.frustumCulled = false; return e;
  }
  // Terreno por función de altura. zona(x,y,z) = [camino, pasto, tono]
  function terreno(x0, x1, z0, z1, nx, nz, alto, zona, mat) {
    var g = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    var p = g.attributes.position, i, c = new Float32Array(p.count * 3);
    for (i = 0; i < p.count; i++) { p.setY(i, alto(p.getX(i), p.getZ(i))); var q = zona ? zona(p.getX(i), p.getY(i), p.getZ(i)) : [0, 0, 1]; c[i * 3] = q[0]; c[i * 3 + 1] = q[1]; c[i * 3 + 2] = q[2]; }
    g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(c, 3));
    var m = new T.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; return m;
  }
  function filo(x, z) { return 1 - Math.abs(fbm(x, z) * 2 - 1); }
  // Tres planos de montaña con aristas, quebradas y nieve: la distancia la marca el aire.
  function cordillera(escena, cz, seed, baseY) {
    var mat = matTerreno({ esc: .28, a: '#2b3a2c', b: '#4a5a3c', c: '#7a6c4c', r: '#77706a', nieve: baseY + 92 });
    [[cz + 150, 62, 0], [cz, 112, 1], [cz - 210, 190, 2]].forEach(function (cap) {
      var z0 = cap[0], alt = cap[1], k = cap[2];
      var m = terreno(-760, 760, z0 - 95, z0 + 95, 420, 70, function (x, z) {
        var u = (x + seed * 13 + k * 231), perfil = .36 + .64 * Math.pow(filo(u * .0075 + k, k * 3.3), 2.2) + (fbm(u * .024, k) - .5) * .5;
        var d = Math.abs(z - z0 - (fbm(u * .012, k + 7) - .5) * 70) / 92;
        return baseY - 12 + alt * perfil * Math.pow(cl(1 - d), 1.25) + (filo(x * .05 + k, z * .02) - .55) * 20 * sm(0, .35, 1 - d);
      }, null, mat);
      m.castShadow = false; escena.add(m);
    });
  }

  // Al fondo del estirón: la cordillera a la que llega la línea.
  (function () {
    function alt(x, z) {
      var sube = sm(-215, -330, z), c = destino(cl((B - z) / 325));
      var cresta = c.y - 3 - Math.pow(Math.abs(x - c.x), .9) * .75 + (fbm(x * .06, z * .06) - .5) * 14 * sm(3, 18, Math.abs(x - c.x));
      return lerp(-3, Math.max(cresta, fbm(x * .018, z * .018) * 62 - 16, -3), sube);
    }
    plaza.add(terreno(-260, 260, -620, -215, 200, 160, alt, null, matTerreno({}))); cordillera(plaza, -760, 17, -5);
    var r = azar(67), arb = [];
    for (var i = 0; i < 9000; i++) {
      var z = -138 - r() * 427, c = destino(cl((B - z) / 325)), x = c.x + (r() < .5 ? -1 : 1) * (4 + Math.pow(r(), 1.4) * 120);
      var y = z > -215 ? -.2 : alt(x, z), s = [1.1, 1.8, 2.7][r() * 3 | 0] * (.8 + r() * .4);
      arb.push({ x: x, y: y + s * .5, z: z, s: s, sy: .9 + r() * .5, t: r() * 4 | 0, c: VERDES[r() * 7 | 0], ry: r() * 6 });
    }
    bosque(plaza, arb, 14, false);
    // lomas boscosas cerrando el horizonte del oeste (sin claros lisos)
    function altW(x, z) { var k = sm(-285, -390, x); return -.4 + k * (fbm(x * .016 + 3, z * .016) * 70 - 14); }
    plaza.add(terreno(-760, -336, -640, 260, 130, 270, altW, null, matTerreno({})));
    var arbW = [];
    for (i = 0; i < 9000; i++) { var xw = -336 - r() * 330, zw = -560 + r() * 760, sw = 2.2 + r() * 2.6; arbW.push({ x: xw, y: Math.max(-.4, altW(xw, zw)) + sw * .5, z: zw, s: sw, sy: .8 + r() * .4, t: r() * 4 | 0, c: VERDES[r() * 7 | 0], ry: r() * 6 }); }
    bosque(plaza, arbW, 12, false);
    var domo = cielo(); domo.material.uniforms.a.value.set('#4f7fae'); domo.material.uniforms.m.value.set('#93b5cc'); domo.material.uniforms.h.value.set('#d9dfe0'); plaza.add(domo);
  })();

  /* =============== EL CAMINO INCA =============== */
  var inca = new T.Scene();
  var cieloI = cielo(); inca.add(cieloI);
  var solI = luces(inca, 0xffb66e, 0x7896cc, 0x2b2a34, 1.85, .66, 120, 3072); solI.shadow.normalBias = .6; solI.shadow.bias = -.001;
  var PERFIL = [[-460, 66], [-404, 66], [-398, 65], [-372, 52], [-345, 49], [-295, 44], [-235, 29], [-175, 35], [-105, 22], [-60, 27], [0, 20], [80, 18]];
  function yT(z) { return claves(PERFIL, z); }
  function xT(z) { return 13 * Math.sin(z * .022) + 5 * Math.sin(z * .058 + 1); }
  var TZ = -150, TX = xT(TZ) - 27, TY = yT(TZ) - 10;
  function enTerraza(x, z) { return Math.hypot(x - TX, (z - TZ) * .72) < 24.5 && Math.abs(x - xT(z)) > 8 && x - TX > -10; }
  function altoI(x, z) {
    var base_ = altoI0(x, z), en = (1 - sm(4, 10, Math.abs(z + 404))) * (1 - sm(14, 24, Math.abs(x - xT(-404))));
    return en > 0 ? lerp(base_, Math.max(base_, yT(z) - .5 - Math.max(0, Math.abs(x - xT(z)) - 9) * .45), en) : base_;
  }
  function altoI0(x, z) {
    var dx = x - xT(z), d = Math.abs(dx), y = yT(z);
    var h = y - .35 - Math.pow(Math.max(0, d - 2), .93) * .86 + (fbm(x * .06, z * .06) - .5) * 15 * sm(3, 16, d);
    // contrafuertes y quebradas que bajan desde la cresta: dan lado de luz y lado de sombra
    h += (filo(z * .055 + d * .018, dx > 0 ? 3 : 9) - .62) * 24 * sm(4, 22, d) * (1 - sm(75, 110, d));
    var piso = -14 + fbm(x * .022 + 3, z * .022) * 26;
    h = Math.max(h, piso);
    var lado = x > 0 ? sm(lerp(55, 135, sm(-190, -110, z)), lerp(150, 215, sm(-190, -110, z)), x) : sm(55, 150, -x);
    h = Math.max(h, lado * (fbm(x * .018, z * .018 + 4) * 125 - 22 + (filo(x * .05, z * .05) - .5) * 26));
    var wt = sm(-13, -7, x - TX) * sm(6.5, 11, d); // sin cortes duros: nada de paredes en escalera
    if (wt > 0) { var rt = Math.hypot(x - TX, (z - TZ) * .72), niv = TY - Math.min(6, Math.floor(rt / 3.3)) * 2.3 - 1.4; var mezclaT = (1 - sm(22.5, 34, rt + (fbm(x * .12, z * .12) - .5) * 8)) * wt; h = lerp(h, niv, mezclaT); }
    return h;
  }
  inca.add(terreno(-260, 260, -620, 110, 520, 700, altoI, function (x, y, z) {
    var d = Math.abs(x - xT(z)); return [1 - sm(1.7, 3.2, d + (fbm(x * .9, z * .9) - .5) * 1.6), 0, .9 + fbm(x * .3, z * .3) * .2];
  }, matTerreno({})));
  // Andén curvo: muro de sillería cerrado y césped arriba.
  function anden(J, cx, cz, r0, r1, y, alto, excluye) {
    var n = Math.ceil(r1 * 6.283 / 1.7);
    for (var j = 0; j < n; j++) {
      var a = (j + .5) / n * 6.283, ca = Math.cos(a), sa = Math.sin(a), px = cx + ca * r1, pz = cz + sa * r1 / .72;
      if (excluye(px, pz)) continue;
      var tx = -sa, tz = ca / .72, largo = Math.hypot(tx, tz) * r1 * 6.283 / n, ry = Math.atan2(-tz, tx);
      J.poner(MSILLAR, CANTOS[j % 4], px, y - alto / 2, pz, largo * 1.09, alto, .9, ry, ['#d9c6a0', '#c8b694', '#e0d0ac'][(j * 7) % 3], 'mundo');
      J.poner(MLOSA, CANTOS[(j + 1) % 4], px, y + .1, pz, largo * 1.08, .26, 1.15, ry, '#cdbf9e', 'mundo');
      var rm = (r0 + r1) / 2, mx = cx + ca * rm, mz = cz + sa * rm / .72, gx = ca, gz = sa / .72, anc = Math.hypot(gx, gz) * (r1 - r0);
      J.poner(MHIERBA, caja, mx, y - .25, mz, Math.hypot(tx, tz) * rm * 6.283 / n * 1.12, .4 + (j % 2) * .02, anc * 1.08, Math.atan2(-tz, tx), ['#7e8a4a', '#8c8c4e', '#6f8246'][(j * 5) % 3], 'mundo');
    }
  }
  (function () {
    var r = azar(31), arb = [], matasI = [], manchas = [], J = junta();
    for (var i = 0; i < 60000 && arb.length < 15000; i++) {
      var z = 80 - r() * 560, x = xT(z) + (r() < .5 ? -1 : 1) * (3.6 + Math.pow(r(), 1.5) * 105);
      if (Math.hypot(x - TX, (z - TZ) * .72) < 26) continue;
      var d = Math.abs(x - xT(z));
      if (z < -385 && d < 17) continue;
      if (z < -285 && d < 6) continue;
      if (fbm(x * .05, z * .05) < .45 && r() < .93) continue;
      var y = altoI(x, z), s = [.6, 1.05, 1.75][r() * r() * 3 | 0] * (.8 + r() * .45) * (d < 9 ? .62 : 1);
      arb.push({ x: x, y: y + s * .62, z: z, s: s, sy: .85 + r() * .5, t: r() * 4 | 0, c: VERDES[r() * 7 | 0], ry: r() * 6 });
      if (d < 45) manchas.push({ x: x + s * .4, y: y + .18, z: z, s: s * 1.5 });
    }
    for (i = 0; i < 9000 && matasI.length < 19000; i++) { // ichu en manchones, con claros entre medio
      var z2 = 70 - r() * 470, x2 = xT(z2) + (r() < .5 ? -1 : 1) * (2.6 + Math.pow(r(), 1.3) * 22);
      if (ruido(x2 * .16 + 9, z2 * .16) < .52) continue;
      var tinte = ['#a39a58', '#8a934c', '#b3a060', '#728442'][r() * 4 | 0], radio = .7 + r() * 1.8, n = 5 + r() * 16 | 0;
      for (var k_ = 0; k_ < n; k_++) {
        var aa = r() * 6.283, dd = Math.sqrt(r()) * radio, x3 = x2 + Math.cos(aa) * dd, z3 = z2 + Math.sin(aa) * dd, cerca = Math.abs(x3 - xT(z3));
        if (cerca < 2.3 || enTerraza(x3, z3)) continue;
        matasI.push({ x: x3, y: altoI(x3, z3) - .04, z: z3, s: (cerca < 9 ? .66 + r() * .42 : .8 + r() * .65) * (1.12 - dd / radio * .35), sy: .75 + r() * .6, ry: r() * 6, c: tinte });
      }
    }
    bosque(inca, arb, 22); contacto(inca, manchas); ichu(inca, matasI);
    var y1 = 0;
    for (var zz = 90; zz > -404; zz -= .9) {
      var ang = Math.atan2(xT(zz - .5) - xT(zz + .5), -1) + Math.PI, y2 = yT(zz);
      J.poner(MLOSA, CANTOS[r() * 4 | 0], xT(zz) + (r() - .5) * .3, y2 - .84, zz, 2.5 + r() * .9, 1.5 + r() * .1, 1.16, ang + (r() - .5) * .18, ['#d6c6a2', '#bcae8e', '#e2d3b0', '#c4b492'][r() * 4 | 0], 'mundo');
      if (r() < .55) [-1.85, 1.85].forEach(function (o) { J.poner(MLOSA, CANTOS[r() * 4 | 0], xT(zz) + o + (r() - .5) * .3, y2 - .66, zz, .45 + r() * .4, 1 + r() * .45, .7 + r() * .5, r() * 3, '#d8c9a4', 'mundo'); });
    }
    // Wiñay Wayna: andenes en arco y recintos sin techo arriba.
    var fuera = function (px, pz) { return Math.abs(px - xT(pz)) < 8.5 || px - TX < -10; };
    for (var k = 1; k <= 6; k++) anden(J, TX, TZ, (k - 1) * 3.3, k * 3.3, TY - (k - 1) * 2.3 + (k === 1 ? 0 : 0), 2.6, fuera);
    function casa(cx, cy, cz, w, d, h) {
      [[0, -d / 2, w + .6, .7, 1], [0, d / 2, w + .6, .7, .55], [-w / 2, 0, .7, d, .85], [w / 2, 0, .7, d, .85]].forEach(function (m, i) { J.poner(MSILLAR, CANTOS[i], cx + m[0], cy + h * m[4] / 2 - .2, cz + m[1], m[2], h * m[4], m[3], 0, '#e2cfa8', 'mundo'); });
      [-w / 2, w / 2].forEach(function (x) { J.poner(MSILLAR, triGeo, cx + x, cy + h * .85 - .25, cz, .66, h * .6, d, 0, '#dac69e', 'mundo'); });
    }
    casa(TX - 1.2, TY, TZ - 2, 4.2, 3.2, 2.3); casa(TX + 1.2, TY, TZ + 3, 3.2, 2.8, 1.8); casa(TX - 3.6, TY, TZ + 2, 2.4, 3.4, 1.6);
    // Puerta del Sol: muros de sillares grandes e irregulares, enterrados en el terreno, con coronamiento roto.
    var gx = xT(-404), gy = 66, grises = ['#d8c9a8', '#c3b79c', '#e4d8bc', '#b3a990'], pie = [];
    function bloque(x, y, z, w, h, d) { J.poner(MGRANITO, CANTOS[r() * 4 | 0], gx + x, y, -404 + z, w, h, d, 0, grises[r() * 4 | 0], 'mundo'); }
    function lienzoPared(x0, x1, tope, z, grosor) { // de x0 a x1 (relativo a la puerta), del suelo al tope
      var suelo_ = 1e9, u; for (u = x0; u <= x1 + .01; u += .5) [z - grosor / 2, z + grosor / 2].forEach(function (zz) { suelo_ = Math.min(suelo_, altoI(gx + u, -404 + zz)); });
      var y = suelo_ - 1.4, alto = tope - y;
      J.poner(MGRANITO, caja, gx + (x0 + x1) / 2, y + (alto - .5) / 2, -404 + z - .15, x1 - x0 - .1, alto - .5, grosor * .7, 0, '#6b6152', 'mundo'); // núcleo: no se ve fondo por las juntas
      while (y < tope - .25) {
        var h = Math.min(.95 + r() * .95, tope - y); if (tope - y - h < .5) h = tope - y;
        for (u = x0; u < x1 - .05;) { var w = 1.1 + r() * 1.9; if (x1 - (u + w) < .8) w = x1 - u; bloque(u + w / 2, y + h / 2, z + (r() - .5) * .14, w + .14, h + .14, grosor * (.94 + r() * .1)); u += w; }
        y += h;
      }
      for (u = x0; u < x1 - .3;) { var l = .7 + r() * 1.1; if (u + l > x1) l = x1 - u; if (r() < .7) bloque(u + l / 2, tope + .18, z + (r() - .5) * .3, l, .3 + r() * .65, grosor * .8); u += l; }
      for (u = x0 - .5; u < x1 + .5; u += .34) [1, -1].forEach(function (l2) { var zz = -404 + z + l2 * (grosor / 2 + r() * .7); pie.push({ x: gx + u + r() * .3, y: altoI(gx + u, zz) - .05, z: zz, s: .55 + r() * .75, sy: .7 + r() * .6, ry: r() * 6, c: ['#a39a58', '#8a934c', '#b3a060'][r() * 3 | 0] }); });
    }
    [-1, 1].forEach(function (l) {
      function lado(a, b, tope, gr) { lienzoPared(l < 0 ? -b : a, l < 0 ? -a : b, gy + tope, 0, gr); }
      lado(1.65, 4.4, 7.05, 2.3); lado(4.4, 6.6, 3.9, 1.8); lado(6.6, 9.2, 2.8, 1.7); lado(9.2, 12.2, 1.7, 1.6);
    });
    bloque(0, gy + 7.7, 0, 9.2, 1.4, 2.5); bloque(-1.6, gy + 8.75, 0, 3.6, .9, 2); bloque(1.9, gy + 8.7, 0, 2.8, .75, 2);
    ichu(inca, pie);
    J.armar(inca);
  })();
  cordillera(inca, -700, 61, 0);
  var nubesI = [];
  (function () {
    var r = azar(77), i, x, z, n;
    function poner(x, y, z, w, op) { n = nube(x, y, z, w, op); n.material.color.set(r() < .5 ? '#ffe3cc' : '#e4e8f2'); n.userData = { x: x, y: y, v: .5 + r() }; inca.add(n); nubesI.push(n); }
    for (i = 0; i < 110; i++) { z = 40 - r() * 580; x = xT(z) + (r() < .5 ? -1 : 1) * (42 + r() * 115); poner(x, -4 + r() * 13, z, 30 + r() * 46, .3 + r() * .35); }
    for (i = 0; i < 30; i++) { z = 30 - r() * 170; poner(xT(z) + 26 + r() * 46, -3 + r() * 9, z, 20 + r() * 24, .26 + r() * .2); } // mar de nubes del general
  })();
  var lineaI = Linea3D(inca, 900, 10, .36, 1.15);
  var camI = new T.PerspectiveCamera(44, W / H, 1, 3000);
  var AVANCE = [[13.6, -2], [15, -28], [18, -88], [20, -138], [22, -228], [23.3, -300], [24.4, -368], [25, -396]];
  var SOLES = [V(.66, .28, -.7).normalize(), V(-.62, .6, .5).normalize(), V(-.9, .36, .25).normalize()];
  // Tres encuadres; entre uno y otro la cámara viaja sin cortar la línea.
  function planos(t, z, y) {
    var k = sm(13.7, 18, t);
    var g = { p: V(xT(z) + lerp(70, 82, k), y + lerp(30, 24, k), z + lerp(62, 44, k)), o: V(xT(z - 8) - 5, y - 3, z - 10) };
    var q = sm(18.6, 21.6, t), terr = V(TX + 7, TY + 1, TZ - 2), h = V(xT(z), y + 1, z);
    var w = { p: V(lerp(xT(TZ) + 9, xT(TZ) + 3, q), TY + lerp(40, 34, q), lerp(-92, -112, q)), o: terr.clone().lerp(h, lerp(.52, .66, q)) };
    var ap = sm(23.3, 24.4, t), s = { p: V(xT(z + 26) + lerp(12, 8, ap), yT(z + 26) + 9.5, z + 33 + 4 * ap), o: V(lerp(xT(z - 30) * .35 + xT(z) * .65, xT(-404), ap * .8), y + 7 + 2 * ap, z - 34) };
    return [g, w, s];
  }
  function incaFrame(t) {
    var z = claves(AVANCE, t), y = yT(z), pts = [], n = Math.ceil((60 - z) / .7);
    for (var i = 0; i <= n; i++) { var zz = lerp(60, z, i / n); pts.push(V(xT(zz), yT(zz) + .65, zz)); }
    var a = sm(17.7, 18.8, t), b = sm(21.6, 22.6, t), P = planos(t, z, y);
    camI.position.copy(P[0].p).lerp(P[1].p, a).lerp(P[2].p, b);
    var mira = P[0].o.clone().lerp(P[1].o, a).lerp(P[2].o, b), cabeza = pts[pts.length - 1];
    camI.fov = lerp(lerp(44, 42, a), 50, b); camI.updateProjectionMatrix();
    // La punta nunca sale de cuadro: se corrige la mirada lo justo (bisección, continua en t).
    function fuera(k) { camI.lookAt(mira.clone().lerp(cabeza, k)); camI.updateMatrixWorld(); var q = cabeza.clone().project(camI); return q.z > 1 || Math.abs(q.x) > .56 || q.y < -.34 || q.y > .6; }
    if (fuera(0)) { var lo = 0, hi = 1; for (var it = 0; it < 18; it++) { var mid = (lo + hi) / 2; if (fuera(mid)) lo = mid; else hi = mid; } fuera(hi); }
    var sol = SOLES[0].clone().lerp(SOLES[1], a).lerp(SOLES[2], b).normalize();
    var d = camI.position.distanceTo(pts[pts.length - 1]);
    lineaI.ajustar(1e6, 2e6);
    lineaI(pts, Math.max(5, d * .12), Math.max(.8, Math.min(1.4, d / 70)));
    var cen = V(xT(z), y, z - 25).lerp(V(TX, TY, TZ), a * (1 - b));
    solI.position.copy(cen).addScaledVector(sol, 260); solI.target.position.copy(cen);
    cieloI.position.copy(camI.position);
    nubesI.forEach(function (nu) { nu.position.x = nu.userData.x + Math.sin(t * .12 + nu.userData.v * 9) * 3 + (t - 14) * nu.userData.v; nu.position.y = nu.userData.y + (t - 14) * .3 * nu.userData.v; });
    U.uSol.value.copy(sol); U.uAire.value.set(70, .0022, -6, .9); U.uAireA.value.set('#7590bb'); U.uAireB.value.set('#efb884'); U.uTras.value = .6; U.uBorde.value = .7;
    return [inca, camI];
  }

  /* =============== MACHU PICCHU =============== */
  var camM = new T.PerspectiveCamera(44, W / H, 1, 3000);
  camM.position.set(9, 79, 62); camM.lookAt(1, 31, -75); camM.updateMatrixWorld();
  var machu = new T.Scene();
  var cieloM = cielo(); cieloM.position.copy(camM.position); machu.add(cieloM);
  var SOLM = V(-.86, .36, .36).normalize();
  var solM = luces(machu, 0xffbf78, 0x7f9cd0, 0x30302e, 1.75, .66, 110, 3072); solM.target.position.set(0, 25, -65); solM.position.copy(solM.target.position).addScaledVector(SOLM, 260);
  // Explanada de borde irregular (nunca una recta): radio por ángulo alrededor de su centro.
  var CX = 3, CZ = -43;
  function borde(a) { var c = Math.cos(a), s = Math.sin(a); return 1 / Math.hypot(c / 22, s / 41) * (1 + (fbm(c * 2.6 + 5, s * 2.6 + 1) - .5) * .5 + (ruido(c * 7 + 3, s * 7) - .5) * .09); }
  function meseta(x, z) { return Math.max(0, Math.hypot(x - CX, z - CZ) - borde(Math.atan2(z - CZ, x - CX))); }
  // Plaza central irregular, a tres niveles; a los lados suben las plataformas.
  function ejeP(z) { return -1 + 2.4 * Math.sin(z * .058 + 1) + (ruido(z * .09, 4) - .5) * 2; }
  function anchoP(z) { return 4.2 + 3 * ruido(z * .1 + 2, 9); }
  function nivel(x, z) { var u = x - ejeP(z), hp = anchoP(z); if (Math.abs(u) < hp) return z < -62 ? 1.5 : z < -40 ? .75 : 0; return u > 0 ? (u > hp + 6 ? 2.3 : 1.1) : 1.0; }
  // Silueta del Huayna Picchu y del cerro chico, calcada de la medalla (px de la imagen original).
  var HUAYNA = [[380, 700], [430, 560], [470, 455], [520, 385], [560, 300], [600, 258], [640, 212], [682, 190], [715, 205], [748, 262], [800, 325], [850, 402], [884, 478], [915, 565], [945, 650], [975, 710]];
  var HUCHUY = [[60, 690], [130, 560], [185, 500], [240, 438], [272, 460], [300, 520], [335, 540], [375, 525], [420, 492], [470, 496], [515, 545], [560, 640], [600, 700]];
  var FONDO = [[-200, 520], [100, 450], [250, 410], [390, 335], [480, 330], [560, 370], [700, 420], [800, 312], [900, 272], [960, 310], [1010, 345], [1090, 470], [1200, 430], [1450, 540]];
  function silueta(p, x) { var u = x / .08 + 640; if (u <= p[0][0]) return p[0][1]; if (u >= p[p.length - 1][0]) return p[p.length - 1][1]; var i = 0; while (u > p[i + 1][0]) i++; return lerp(p[i][1], p[i + 1][1], (u - p[i][0]) / (p[i + 1][0] - p[i][0])); }
  function cerro(p, x, z, zc, prof, base) {
    var hh = Math.max(0, (690 - silueta(p, x)) * (p === HUAYNA ? .077 : p === HUCHUY ? .09 : .1)), d = Math.abs(z - zc) / prof;
    var f = d < 1 ? Math.pow(1 - d, .95) : 0;
    var surco = (filo(x * .2 + (z - zc) * .05, z * .045) - .62) * 13 * sm(.0, .2, d) * sm(0, 8, hh) + (filo(x * .55, z * .12) - .65) * 5 * sm(0, 8, hh);
    return base + hh * f + surco * Math.sqrt(f) + (fbm(x * .3, z * .16) - .5) * 4;
  }
  function altoM(x, z) {
    var d = meseta(x, z), h = 19.4 + (d === 0 ? nivel(x, z) : 0);
    if (d > 0) {
      h = 19.4 - (d < 13 ? Math.floor(d / 2.6 + 1) * 2.1 : 10.5 + (d - 13) * 1.25);
      h += (fbm(x * .06, z * .06) - .5) * 18 * sm(13, 30, d);
      h = Math.max(h, -34 + fbm(x * .025, z * .025) * 22);
    }
    // estribaciones: la ladera del Huayna baja hasta meterse entre los recintos
    var pw = sm(-64, -96, z) * (1 - sm(20, 46, Math.abs(x - 3) + (fbm(x * .09, z * .09) - .5) * 14));
    if (pw > 0) h = Math.max(h, lerp(h, 20 + fbm(x * .13 + 7, z * .13) * 13 - 3, pw));
    var w = sm(-68, -100, z + (fbm(x * .11, 3) - .5) * 14);
    var pico = w > 0 ? lerp(-40, cerro(HUAYNA, x, z, -126, z > -126 ? 50 : 40, 16), w) : -99;
    var chico = w > 0 ? lerp(-40, cerro(HUCHUY, x, z, -100, 26, 15), w) : -99;
    var atras = cerro(FONDO, x * .66, z, -215, 75, -12);
    var lados = sm(62, 140, Math.abs(x + (z + 40) * .12)) * (fbm(x * .017 + 2, z * .017) * 140 - 30 + (filo(x * .05, z * .03) - .5) * 25);
    return Math.max(h, pico, chico, atras, lados);
  }
  machu.add(terreno(-260, 260, -380, 60, 1000, 850, altoM, function (x, y, z) {
    var d = meseta(x, z), pl = d === 0 && Math.abs(x - ejeP(z)) < anchoP(z) - .4;
    var tierra = d === 0 ? sm(.46, .66, fbm(x * .28 + 4, z * .28)) * (pl ? .7 : .85) : 0;
    return [tierra, d === 0 ? (pl ? .75 : .3) : d < 13 && y < 20 ? .85 : 0, .74 + fbm(x * .22, z * .22) * .55];
  }, matTerreno({ a: '#263a20', b: '#66763a', r: '#8d877b' })));
  var umbral = new T.Group();
  (function () {
    var r = azar(53), J = junta(), arb = [], manchas = [], mt = [];
    var tonos = ['#d3d2c9', '#bcbeb8', '#e2ded2', '#aaaca4'], tono = function () { return tonos[r() * 4 | 0]; };
    // Muro de granito de (ax,az) a (bx,bz): cada tramo con su altura, coronamiento roto.
    function muro(ax, az, bx, bz, y, h, gr, roto) {
      var L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (var u = 0; u < L - .05;) {
        var l = .7 + r() * 1.1; if (L - (u + l) < .5) l = L - u;
        var cae = Math.max(0, ruido(ax * .7 + u * .55, az * .7) - .48) * 2 * roto, hh = Math.max(.35, h * (1 - cae) + (r() - .5) * .28);
        J.poner(MGRANITO, CANTOS[r() * 4 | 0], ax + ux * (u + l / 2), y + hh / 2, az + uz * (u + l / 2), l * 1.14, hh, gr * (.92 + r() * .16), ry, tono(), 'mundo');
        u += l;
      }
    }
    // Recinto rectangular largo y girado, con puertas, vanos y hastiales triangulares.
    function recinto(cx, cz, L, A, ry, h) {
      var c = Math.cos(ry), s = Math.sin(ry), P = function (lx, lz) { return [cx + lx * c + lz * s, cz - lx * s + lz * c]; };
      var y = 1e9; [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].forEach(function (k) { var p = P(k[0] * L / 2, k[1] * A / 2); y = Math.min(y, altoM(p[0], p[1])); }); y -= .5;
      var alto = altoM(cx, cz) - y + h;
      function lado(x0, z0, x1, z1, hh, roto) { var a = P(x0, z0), b = P(x1, z1); muro(a[0], a[1], b[0], b[1], y, hh, .62, roto); }
      var puerta = (r() - .5) * L * .45;
      lado(-L / 2, -A / 2, L / 2, -A / 2, alto, .35);
      lado(-L / 2, A / 2, puerta - .6, A / 2, alto * (.55 + r() * .3), .55); lado(puerta + .6, A / 2, L / 2, A / 2, alto * (.55 + r() * .3), .55);
      [-1, 1].forEach(function (k) {
        var entero = r() < (L > 6 ? .75 : .42); lado(k * L / 2, -A / 2 + .3, k * L / 2, A / 2 - .3, entero ? alto : alto * .7, entero ? .06 : .7);
        if (entero) { var p = P(k * L / 2, 0); J.poner(MGRANITO, triGeo, p[0], y + alto - .12, p[1], .6, A * (.34 + r() * .2), A + .3, ry, tono(), 'mundo'); }
      });
      if (L > 6) lado((r() - .5) * L * .3, -A / 2, (r() - .5) * L * .3, A / 2, alto * .6, .5);
      for (var v = -L / 2 + 1.2; v < L / 2 - .8; v += 1.5 + r()) { var q = P(v, -A / 2 + .34); J.poner(MLOSA, caja, q[0], y + alto - .75, q[1], .42, .62, .06, ry, '#15120e', 'mundo'); }
      for (var m = 0; m < L * 1.6; m++) { var t = P((r() - .5) * (L + 1.6), (r() < .5 ? -1 : 1) * (A / 2 + .25 + r() * .5)); mt.push({ x: t[0], y: altoM(t[0], t[1]) - .04, z: t[1], s: .3 + r() * .45, ry: r() * 6, c: ['#8d9a4e', '#a89c5c', '#6f8440'][r() * 3 | 0] }); }
    }
    function escalera(ax, az, bx, bz, ya, yb, ancho) { var n = Math.max(3, Math.ceil(Math.abs(yb - ya) / .3)), ry = Math.atan2(bx - ax, bz - az), L = Math.hypot(bx - ax, bz - az); for (var i = 0; i < n; i++) { var k = (i + .5) / n; J.poner(MGRANITO, CANTOS[i % 4], lerp(ax, bx, k), lerp(ya, yb, k) - .25, lerp(az, bz, k), ancho * (.92 + r() * .16), .55, L / n * 1.25, ry, '#e6e2d4', 'mundo'); } }
    // muros de contención que bordean la plaza, siguiendo su curva
    [-1, 1].forEach(function (l) {
      for (var z = -4; z > -78; z -= 3.1) {
        var z2 = z - 3.1, x1 = ejeP(z) + l * anchoP(z), x2 = ejeP(z2) + l * anchoP(z2);
        if (meseta(x1, z) > 0 || meseta(x2, z2) > 0) continue;
        if (r() < .16) escalera(x1 - l * 1.6, z - 1.5, x1 + l * .5, z - 1.5, 19.4, 20.8, 1.9); else muro(x1, z, x2, z2, 19.0, 1.65 + r() * .5, .7, .45);
      }
    });
    // escalones entre los niveles de la plaza
    [[-40, 0], [-62, .75]].forEach(function (p) { var z = p[0], x = ejeP(z), hp = anchoP(z); muro(x - hp, z, x - 1.4, z, 18.8 + p[1], 1.45, .65, .25); muro(x + 1.4, z, x + hp, z, 18.8 + p[1], 1.45, .65, .25); escalera(x, z + 1.6, x, z - .2, 19.4 + p[1], 20.2 + p[1], 2.6); });
    // barrio este y oeste: hileras de naves que acompañan la plaza, cada una con su largo, ancho y giro
    [[1, 3.0, 4.2], [1, 9.2, 5], [1, 15.2, 4], [-1, 3.0, 4.4], [-1, 9.6, 4.8], [-1, 15.4, 3.6]].forEach(function (b, ib) {
      var z = -5 - r() * 4;
      while (z > -78) {
        var L = 2.8 + r() * r() * 9 + r() * 1.5, A = b[2] * (.5 + r() * .5), zc = z - L / 2, x = ejeP(zc) + b[0] * (anchoP(zc) + b[1] + (r() - .5) * 1.4);
        var giro = Math.PI / 2 + Math.atan2(ejeP(zc - 2) - ejeP(zc + 2), 4) + (r() - .5) * .7;
        var enMonte = b[0] < 0 && Math.hypot(x + 12, (zc + 50) * .8) < 10.5;
        if (!enMonte && meseta(x, zc) === 0 && meseta(x + b[0] * A * .4, zc) === 0) {
          if (r() < .24 && L > 5) { L = 3 + r() * 1.6; recinto(x, zc, A * 1.25, L * .7, (r() - .5) * .5, 1.3 + r() * 1.1); }
          else recinto(x, zc, L, A, giro, r() < .25 ? .55 + r() * .4 : 1.1 + r() * 1.9);
        }
        var hueco = 1.1 + r() * 1.8; if (r() < .3 && !enMonte && meseta(x, z - L - .5) === 0) escalera(x - b[0] * 2.4, z - L - hueco / 2, x + b[0] * 2, z - L - hueco / 2, altoM(x - b[0] * 2.4, z - L - hueco / 2), altoM(x - b[0] * 2.4, z - L - hueco / 2) + 1.2, 1.2);
        z -= L + hueco;
      }
    });
    // Templo del Sol: el muro curvo
    for (var an = 0; an < 12; an++) { var a0 = -.3 + an * .3, a1 = a0 + .31, ox = ejeP(-10) + anchoP(-10) + 4; muro(ox + Math.cos(a0) * 3.4, -9 - Math.sin(a0) * 3.4, ox + Math.cos(a1) * 3.4, -9 - Math.sin(a1) * 3.4, 19.6, 3.7 - an * .1, .8, .1); }
    // Intihuatana: cerro de andenes redondeados, cada escalón con su contorno
    for (var f = 0; f < 6; f++) {
      var rad = function (a) { return (9.2 - f * 1.35) * (1 + (ruido(Math.cos(a) * 2.2 + f * .4, Math.sin(a) * 2.2) - .5) * .5); }, y = 19.6 + f * 1.3, N = 30 - f * 3;
      for (var q = 0; q < N; q++) {
        var a = q / N * 6.283, b = (q + 1) / N * 6.283, ax = -12 + Math.cos(a) * rad(a), az = -50 + Math.sin(a) * rad(a) * 1.25, bx = -12 + Math.cos(b) * rad(b), bz = -50 + Math.sin(b) * rad(b) * 1.25;
        muro(ax, az, bx, bz, y, 1.45, .6, .28);
        J.poner(MHIERBA, caja, (ax + bx - 24) / 4 + 0, y + 1.16 - (q % 3) * .015, (az + bz - 100) / 4, Math.hypot(ax - bx, az - bz) * 1.5, .12, Math.hypot((ax + bx) / 2 + 12, (az + bz) / 2 + 50), Math.atan2(-((az + bz) / 2 + 50), (ax + bx) / 2 + 12) + Math.PI / 2, '#8c9650', 'mundo');
      }
    }
    recinto(-12, -50, 3.6, 2.4, .5, 1.5);
    escalera(-9.5, -36.5, -11.4, -47, 19.6, 27.4, 1.7);
    // andenes: curvas que siguen la ladera
    for (var k = 0; k <= 5; k++) {
      var N2 = 130 + k * 12;
      for (q = 0; q < N2; q += 1) {
        var t0 = q / N2 * 6.283, t1 = (q + 1) / N2 * 6.283, r0 = borde(t0) + k * 2.6 + .15, r1 = borde(t1) + k * 2.6 + .15;
        var x0 = CX + Math.cos(t0) * r0, z0 = CZ + Math.sin(t0) * r0, x1_ = CX + Math.cos(t1) * r1, z1_ = CZ + Math.sin(t1) * r1;
        if (z0 < -72) continue;
        var alto_ = k === 0 ? nivel(CX + Math.cos(t0) * (r0 - .6), CZ + Math.sin(t0) * (r0 - .6)) : 0;
        muro(x0, z0, x1_, z1_, 19.4 - (k + 1) * 2.1 - .5, 2.85 + alto_, .72, .12);
        if (r() < .5) mt.push({ x: x0, y: 19.4 - (k + 1) * 2.1 - .1, z: z0 + .2, s: .4 + r() * .5, ry: r() * 6, c: '#8d9a4e' });
      }
    }
    [-1, .2, 1.75].forEach(function (a, i) { var ro = borde(a); escalera(CX + Math.cos(a) * (ro + 13), CZ + Math.sin(a) * (ro + 13), CX + Math.cos(a) * ro, CZ + Math.sin(a) * ro, 9, 20.4, 2); });
    J.armar(machu);
    for (var i = 0; i < 60000 && arb.length < 12000; i++) {
      var ax2 = (r() - .5) * 300, az2 = 45 - r() * 320, md = meseta(ax2, az2), ay = altoM(ax2, az2);
      if (md < 14.5 || ay > 50 || fbm(ax2 * .09, az2 * .09) < .45) continue;
      if (Math.abs(altoM(ax2 + 1, az2) - ay) > 2.2) continue;
      var s = [.55, .9, 1.5][r() * r() * 3 | 0] * (.8 + r() * .4) * (az2 < -88 ? .72 : 1);
      arb.push({ x: ax2, y: ay + s * .5, z: az2, s: s, sy: .8 + r() * .5, t: r() * 4 | 0, c: VERDES[r() * 7 | 0], ry: r() * 6 });
    }
    for (i = 0; i < 26000 && arb.length < 17000; i++) { // bosque que funde el pie del Huayna con la ciudad
      var bx2 = -38 + r() * 82, bz2 = -70 - r() * 48, by = altoM(bx2, bz2);
      if (meseta(bx2, bz2) === 0 && bz2 > -79) continue;
      if (by > 40 || by < 14 || fbm(bx2 * .16 + 2, bz2 * .16) < .43) continue;
      var s2 = (.45 + r() * r() * 1.1);
      arb.push({ x: bx2, y: by + s2 * .4, z: bz2, s: s2, sy: .8 + r() * .5, t: r() * 4 | 0, c: VERDES[r() * 7 | 0], ry: r() * 6 });
    }
    for (i = 0; i < 2600; i++) { // arbustos entre muros y sobre el borde de la explanada
      var cx2 = CX + (r() - .5) * 52, cz2 = CZ + (r() - .5) * 90, dm = meseta(cx2, cz2);
      if (dm > 11 || Math.abs(cx2 - ejeP(cz2)) < anchoP(cz2) + .5 || ruido(cx2 * .24, cz2 * .24) < .62) continue;
      var s3 = .35 + r() * .6; arb.push({ x: cx2, y: altoM(cx2, cz2) + s3 * .35, z: cz2, s: s3, sy: .75, t: r() * 4 | 0, c: VERDES[r() * 7 | 0], ry: r() * 6 });
    }
    for (i = 0; i < 9000; i++) { var mx = CX + (r() - .5) * 56, mz = CZ + (r() - .5) * 92; if (meseta(mx, mz) > 12 || ruido(mx * .3, mz * .3) < .56) continue; if (Math.abs(mx - ejeP(mz)) < anchoP(mz) - 1 && r() > .12) continue; mt.push({ x: mx, y: altoM(mx, mz) - .05, z: mz, s: .25 + r() * .45, ry: r() * 6, c: ['#98a056', '#b0a462', '#7f9448'][r() * 3 | 0] }); }
    bosque(machu, arb, 20); ichu(machu, mt);
    // Umbral de la Puerta del Sol, en primer plano (coordenadas de la cámara): sillares encajados, sin luz entre ellos.
    var U2 = junta();
    function sillar(x, y, z, w, h, d) { U2.poner(MLOSA, CANTOS[r() * 4 | 0], x, y, z, w, h, d, 0, ['#b9a47e', '#a28f6e', '#c6b28c'][r() * 3 | 0], 'mundo'); }
    [-1, 1].forEach(function (l) {
      var y = -13, tope = l < 0 ? 7.5 : 3.2;
      for (; y < tope;) {
        var h = 1 + r() * r() * 2.8, x0 = 5.85 + r() * .3, m = x0 + (r() < .45 ? 3.4 : 1.1 + r() * 1.2);
        sillar(l * (x0 + m) / 2, y + h / 2, -30, (m - x0) + .16, h + .14, 2.3 + r() * .3);
        sillar(l * (m + 10) / 2, y + h / 2, -30.1, (10 - m) + .16, h * (.9 + r() * .1) + .14, 2.2 + r() * .3);
        U2.poner(MSILLAR, caja, l * (x0 + 1.9), y + h / 2, -30.6, 3.2, h + .1, 1, 0, '#6d5f48', 'mundo'); // trasdós
        y += h;
      }
    });
    for (var f2 = 0; f2 < 5; f2++) { var yy = -7.95 - f2 * 1.12, zz = -30 + f2 * 1.5; for (var cx = -5.9; cx < 5.9;) { var lw = 1.5 + r() * 1.5; if (5.9 - (cx + lw) < 1.2) lw = 5.9 - cx; sillar(cx + lw / 2, yy, zz, lw + .14, 1.26, 1.75); cx += lw; } U2.poner(MSILLAR, caja, 0, yy - .2, zz - .5, 12, 1.1, 1, 0, '#6d5f48', 'mundo'); }
    U2.poner(MSILLAR, caja, 0, -15, -26, 17, 4.6, 6, 0, '#7d6d52', 'mundo');
    umbral.position.copy(camM.position); umbral.quaternion.copy(camM.quaternion); machu.add(umbral);
    U2.armar(umbral);
  })();
  cordillera(machu, -560, 88, -20);
  var nubesM = [];
  (function () {
    var r = azar(91), i, n;
    for (i = 0; i < 40; i++) { var x = (r() - .5) * 110; n = nube(x, 24 + r() * 30, -105 + r() * 110, 30 + r() * 30, .8); n.userData = { x: x, o: .2 + r() * .2, abre: true }; machu.add(n); nubesM.push(n); }
    for (i = 0; i < 60; i++) { var x2 = (r() < .5 ? -1 : 1) * (48 + r() * 110); n = nube(x2, -6 + r() * 24, -30 - r() * 200, 45 + r() * 50, .6); n.userData = { x: x2, o: .35 + r() * .35 }; machu.add(n); nubesM.push(n); }
    for (i = 0; i < 12; i++) { var x3 = (r() - .5) * 150; n = nube(x3, 14 + r() * 8, -158 - r() * 20, 40 + r() * 34, .7); n.userData = { x: x3, o: .45 + r() * .3 }; machu.add(n); nubesM.push(n); }
  })();
  var lineaM = Linea3D(machu, 420, 16, .2, .6);
  lineaM.vivo(1);
  // La punta se queda en el umbral; esos mismos puntos son los que después se enrollan.
  function puntosUmbral(t, n) {
    var fin = sm(25, 26.4, t), pts = []; n = n || 400;
    for (var i = 0; i <= n; i++) { var k = i / n * (.6 + .4 * fin), d = 20 + k * 10; pts.push(V(Math.sin((1 - k) * 7) * 1.5 * (1 - k), -6.55 - (30 - d) * .55, -d).applyMatrix4(camM.matrixWorld)); }
    return pts;
  }
  function machuFrame(t) {
    var abre = sm(25.05, 26.7, t);
    nubesM.forEach(function (nu) {
      var u = nu.userData, l = u.x < 0 ? -1 : 1;
      nu.position.x = u.x + l * (u.abre ? abre * 85 : (t - 25) * 1.6);
      nu.material.opacity = u.abre ? u.o * (1 - sm(25.0, 26.2, t)) : u.o;
    });
    var saliendo = t >= 27.75;
    lineaM.ajustar(1e6, 2e6, 0, saliendo ? 0 : 1);
    lineaM(puntosUmbral(t), 2.6 + Math.sin((t - 25) * 5.2) * .45, .85 + .75 * sm(26.9, 27.75, t));
    U.uSol.value.copy(SOLM); U.uAire.value.set(lerp(70, 135, abre), lerp(.0048, .0021, abre), 0, .8); U.uAireA.value.set('#7e98c0'); U.uAireB.value.set('#efbd8c'); U.uTras.value = .55; U.uBorde.value = .6;
    return [machu, camM];
  }

  /* =============== la medalla (resorte 3D → tres aros de oro) y el anillo final =============== */
  // En z = 0, una unidad es un píxel del cuadro.
  var camZ = new T.PerspectiveCamera(35, W / H, 100, 9000); camZ.position.set(0, 0, 960 / Math.tan(17.5 * Math.PI / 180)); camZ.lookAt(0, 0, 0); camZ.updateMatrixWorld();
  var aX = function (sx) { return sx - 540; }, aY = function (sy) { return 960 - sy; };
  var rollo = new T.Scene(), lineaR = Linea3D(rollo, 4300, 10, 1, 3);
  var NR = 4200, lineaBase = null;
  function baseUmbral() {
    var p = puntosUmbral(27.75, NR - 1).map(function (q) { var v = q.clone().project(camM); return V(v.x * 540, v.y * 960, 0); });
    var rad = puntosUmbral(27.75, NR - 1).map(function (q) { var d = q.distanceTo(camM.position); return .32 / (d * Math.tan(22 * Math.PI / 180)) * 960; });
    var out = [], ro = [];
    for (var i = 0; i < NR; i++) { var u = i / (NR - 1) * (p.length - 1), j = Math.min(p.length - 2, Math.floor(u)), f = u - j; out.push(p[j].clone().lerp(p[j + 1], f)); ro.push(lerp(rad[j], rad[j + 1], f)); }
    return { p: out, r: ro };
  }
  var AROS = [397, 415, 436];
  function rolloFrame(t) {
    if (!lineaBase) lineaBase = baseUmbral();
    var m = sm(27.75, 28.32, t), plano = sm(28.4, 28.8, t), pts = [], rads = [], gira = (t - 28) * 1.5;
    var el = lerp(17 * Math.PI / 180, Math.PI / 2, plano), se = Math.sin(el), ce = Math.cos(el);
    for (var i = 0; i < NR; i++) {
      var f = i / (NR - 1), lap = f * 42, a = lap * 6.283185 + gira * (1 - plano), k = Math.min(2, Math.floor(f * 3));
      var R = lerp(330 * (1 + .022 * Math.sin(lap * 2.4)), AROS[k], plano), h = lerp((f - .5) * 860, 0, plano);
      var cy = lerp(aY(830), aY(702), plano);
      var x = R * Math.sin(a), zr = R * Math.cos(a);
      var p = V(x, cy + h * ce - zr * se, zr * ce + h * se);
      var o = sm(0, 1, m * 2 - (1 - f));
      var salto = Math.min(Math.abs(f - 1 / 3), Math.abs(f - 2 / 3)) < .004 ? 1 - sm(0, .7, plano) : 1; // el empalme entre aros no se ve
      pts.push(lineaBase.p[i].clone().lerp(p, o)); rads.push(lerp(lineaBase.r[i], lerp(6, 5.5, plano), o) * salto);
    }
    lineaR.vivo(1 - sm(28.2, 28.5, t));
    lineaR.ajustar(camZ.position.z - 120 + (1 - m) * 800, camZ.position.z + 380 + (1 - m) * 800 + plano * 2000, sm(28.45, 28.8, t), 1 - sm(28.88, 29.0, t));
    lineaR(pts, lerp(130, 80, m), 1, rads);
    return [rollo, camZ];
  }
  var cierre = new T.Scene();
  var matAnillo = matTubo(false), matAnilloH = matTubo(true), matRefl = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { y0: { value: 0 }, uOp: { value: 1 } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: 'varying vec3 w; uniform float y0,uOp; void main(){ float d=y0-w.y; gl_FragColor=vec4(1.,.2,.09, exp(-d/75.)*.45*uOp*step(0.,d)); }'
  });
  var toro = new T.TorusGeometry(300, 22, 40, 220);
  var anillo = new T.Group(), a1 = new T.Mesh(toro, matAnillo), a2 = new T.Mesh(new T.TorusGeometry(300, 46, 40, 220), matAnilloH), a3 = new T.Mesh(new T.TorusGeometry(262, 3, 12, 220), matAnillo);
  anillo.add(a1); anillo.add(a3); anillo.add(a2); cierre.add(anillo);
  var reflejo = new T.Mesh(toro, matRefl); cierre.add(reflejo);
  var charco = sprite(0xff3b1f, 1, .5); cierre.add(charco);
  var horizonte = sprite(0x8a8f99, 1, .1); cierre.add(horizonte);
  var puntoC = sprite(0xff5a3a, 1, 1); cierre.add(puntoC);
  function finFrame(t) {
    var vuelta = sm(32.5, 34.05, t), c = sm(33.95, 34.8, t), dest = { x: 719, y: 754 };
    var cx = lerp(540, dest.x, c), cy = lerp(700, dest.y, c), s = lerp(1, 20 / 300, c);
    anillo.position.set(aX(cx), aY(cy), 0); anillo.scale.set(s, s, s); anillo.rotation.set(0, vuelta * Math.PI * 2 + .42 * (1 - c), 0);
    var piso = aY(1070);
    reflejo.position.set(anillo.position.x, 2 * piso - anillo.position.y, 0); reflejo.scale.set(s, -s, s); reflejo.rotation.copy(anillo.rotation);
    matRefl.uniforms.y0.value = piso; matRefl.uniforms.uOp.value = 1 - sm(34.2, 34.8, t);
    charco.position.set(0, piso, -40); charco.scale.set(900 * (1 - c * .8), 100 * (1 - c * .6), 1); charco.material.opacity = .55 * (1 - sm(34.2, 34.9, t));
    horizonte.position.set(0, piso, -80); horizonte.scale.set(1900, 60, 1); horizonte.material.opacity = .14 * (1 - sm(34.3, 35, t));
    puntoC.position.set(aX(cx), aY(cy), 10); var sp = 150 * sm(34.5, 34.8, t) * (1 - sm(35.2, 36, t) * .35); puntoC.scale.set(sp, sp, 1);
    anillo.visible = reflejo.visible = t < 34.85;
    return [cierre, camZ];
  }

  /* =============== resplandor y acabado =============== */
  var rt = new T.WebGLRenderTarget(W, H, { samples: 4 }), rtB = new T.WebGLRenderTarget(W, H, { samples: 4 });
  var fundido = new T.MeshBasicMaterial({ map: rtB.texture, transparent: true, opacity: 0, depthTest: false, depthWrite: false }), escF = new T.Scene(); escF.add(new T.Mesh(new T.PlaneGeometry(2, 2), fundido));
  var chicos = [[270, 480], [135, 240]].map(function (d) { return [new T.WebGLRenderTarget(d[0], d[1]), new T.WebGLRenderTarget(d[0], d[1])]; });
  var cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), esc2 = new T.Scene(); esc2.add(quad);
  var VS = 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}';
  // Solo lo rojo resplandece: el resto del día no se lava.
  var brillo = new T.ShaderMaterial({ uniforms: { a: { value: null } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D a; void main(){ vec3 c=texture2D(a,v).rgb; float k=smoothstep(.42,.68,c.r-c.g)*smoothstep(.6,.9,c.r); gl_FragColor=vec4(c*k,1.); }' });
  var borr = new T.ShaderMaterial({ uniforms: { a: { value: null }, d: { value: new T.Vector2() } }, vertexShader: VS, fragmentShader: 'varying vec2 v; uniform sampler2D a; uniform vec2 d; void main(){ vec3 c=texture2D(a,v).rgb*.227; c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316; c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.07; gl_FragColor=vec4(c,1.); }' });
  var final_ = new T.ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, c: { value: null }, niebla: { value: 0 }, rayos: { value: 0 }, sol: { value: new T.Vector2(0, 1.1) }, uT: { value: 0 }, halo: { value: 1 }, cine: { value: 0 }, dof: { value: 1 } }, vertexShader: VS,
    fragmentShader: [
      'varying vec2 v; uniform sampler2D a,b,c; uniform float niebla,rayos,uT,halo,cine,dof; uniform vec2 sol;',
      'float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
      'float rd(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }',
      'float fb(vec2 p){ float s=0., k=.5; for(int i=0;i<5;i++){ s+=k*rd(p); p=p*2.03+1.7; k*=.5; } return s; }',
      'void main(){ vec2 q=v-.5; float ab=dot(q,q)*.004; vec3 k=vec3(texture2D(a,v+q*ab).r,texture2D(a,v).g,texture2D(a,v-q*ab).b);',
      ' float f=smoothstep(.24,.5,abs(v.y-.45))*dof; vec3 s=vec3(0.); for(int i=0;i<8;i++){float g=float(i)*.785; s+=texture2D(a,v+vec2(cos(g)/1080.,sin(g)/1920.)*4.).rgb;} k=mix(k,s/8.,f*.8);', // profundidad de campo arriba y abajo
      ' k=min(k+(texture2D(b,v).rgb*.36+texture2D(c,v).rgb*.34)*halo,vec3(1.));',
      ' float l=dot(k,vec3(.3,.59,.11));',
      // luz de cine: sombras frías, altas luces cálidas
      ' k=mix(k, k*mix(vec3(.9,.98,1.14), vec3(1.08,1.0,.9), smoothstep(.12,.7,l)), cine);',
      ' k=mix(k,k*k*(3.-2.*k),.22);',
      // rayos de sol en la bruma
      ' if(rayos>0.){ vec2 d=vec2((v.x-sol.x)*.5625, v.y-sol.y); float an=atan(d.x,-d.y), r=length(d); float h=smoothstep(.42,.8,fb(vec2(an*11.+uT*.05,3.)))+smoothstep(.5,.85,fb(vec2(an*27.-uT*.08,9.)))*.5; float m=h*exp(-r*1.5)*smoothstep(.08,.35,r); k=1.-(1.-k)*(1.-vec3(1.,.74,.46)*m*rayos); }',
      // niebla en jirones, nunca más de 45 %, y jamás sobre la línea
      ' if(niebla>0.){ float n=fb(v*vec2(2.4,6.)+vec2(uT*.55,0.)+fb(v*vec2(3.,5.)-uT*.3)*1.3); float j=smoothstep(.34,.68,n); float linea=smoothstep(.3,.5,k.r-k.g); k=mix(k, mix(vec3(.78,.8,.86),vec3(.96,.9,.84),v.y), min(.45,niebla*(.12+j*.5))*(1.-linea)); }',
      ' gl_FragColor=vec4(clamp(k,0.,1.),1.); }'].join('\n')
  });
  var velado = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ color: 0x0a0a0b, transparent: true, opacity: 0, depthTest: false, depthWrite: false })), escV = new T.Scene(); escV.add(velado);
  function pasada(mat, dest) { quad.material = mat; R.setRenderTarget(dest); R.render(esc2, cam2); }

  window.lienzoRender = function (t) {
    var q = null, sobre = null, previa = null, mezcla = 0, niebla = 0, rayos = 0, halo = 1, cine = 0, dof = 1, apaga = 0, u = final_.uniforms;
    U.uSolC.value.set('#ffc47c');
    if (t < 7.8) { q = plazaFrame(t); halo = .7; cine = .35; }
    else if (t >= 11.5 && t < 13.45) { q = plazaFrame(t); niebla = sm(13.1, 13.45, t); cine = .35; }
    else if (t >= 13.45 && t < 25) { q = incaFrame(t); niebla = 1 - sm(14.15, 14.9, t); if (t < 13.74) { previa = plazaFrame(t); mezcla = 1 - sm(13.45, 13.74, t); } rayos = .34 - .14 * sm(21.6, 22.6, t); cine = 1; dof = .65; }
    else if (t >= 25 && t < 28.15) { q = machuFrame(t); rayos = .24; cine = .9; dof = .6; if (t >= 27.75) { apaga = sm(27.75, 28.15, t); sobre = rolloFrame(t); } }
    else if (t >= 28.15 && t < 29.25) { sobre = rolloFrame(t); dof = 0; }
    else if (t >= 32.5) { sobre = finFrame(t); dof = 0; }
    else { R.setRenderTarget(null); R.setClearColor(0x0a0a0b, 1); R.clear(); return; }
    R.setClearColor(0x0a0a0b, 1);
    if (previa) { R.setRenderTarget(rtB); R.clear(); R.render(previa[0], previa[1]); }
    R.setRenderTarget(rt); R.clear();
    if (q) R.render(q[0], q[1]);
    if (previa) { fundido.opacity = mezcla; R.autoClear = false; R.render(escF, cam2); R.autoClear = true; }
    if (sobre) {
      R.autoClear = false;
      if (q) { velado.material.opacity = apaga; R.render(escV, cam2); }
      R.clearDepth(); R.render(sobre[0], sobre[1]); R.autoClear = true;
    }
    brillo.uniforms.a.value = rt.texture; pasada(brillo, chicos[0][0]);
    chicos.forEach(function (par, n) {
      var w = par[0].width, h = par[0].height;
      if (n) { borr.uniforms.a.value = chicos[0][0].texture; borr.uniforms.d.value.set(0, 0); pasada(borr, par[0]); }
      for (var i = 0; i < 2; i++) { borr.uniforms.a.value = par[0].texture; borr.uniforms.d.value.set(1 / w, 0); pasada(borr, par[1]); borr.uniforms.a.value = par[1].texture; borr.uniforms.d.value.set(0, 1 / h); pasada(borr, par[0]); }
    });
    u.a.value = rt.texture; u.b.value = chicos[0][0].texture; u.c.value = chicos[1][0].texture;
    u.niebla.value = niebla; u.rayos.value = rayos * (1 - apaga); u.halo.value = halo; u.cine.value = cine * (1 - apaga); u.dof.value = dof * (1 - apaga); u.uT.value = t;
    if (rayos > 0) { var cam = q[1], der = V(1, 0, 0).applyQuaternion(cam.quaternion); u.sol.value.set(.5 + (der.dot(U.uSol.value) >= 0 ? 1 : -1) * .62, 1.04); }
    pasada(final_, null);
  };
})();
