// Escenas 3D del reel: norte nevado y costanera (pantalla partida), valle del Camino Inca y medalla.
// Todo es función pura de t (semillas fijas): se puede hornear por partes.
(function () {
  var T = THREE, W = 1080, H = 1920;
  var cv = document.getElementById('lienzo');
  var R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(W, H, false);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;

  function azar(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var sm = function (a, b, x) { var k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  var lerp = function (a, b, k) { return a + (b - a) * k; };
  var col = function (h) { return new T.Color(h); };
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };
  function hs(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function ruido(x, y) { var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return lerp(lerp(hs(i, j), hs(i + 1, j), f), lerp(hs(i, j + 1), hs(i + 1, j + 1), f), g); }
  function fbm(x, y, o) { var a = .5, s = 0; for (var k = 0; k < (o || 5); k++) { s += a * ruido(x, y); x = x * 2.03 + 11.7; y = y * 2.03 + 3.1; a *= .5; } return s; }
  function claves(k, t) {
    var n = k.length; if (t <= k[0][0]) return k[0][1]; if (t >= k[n - 1][0]) return k[n - 1][1];
    var i = 0; while (t > k[i + 1][0]) i++;
    function m(j) { var a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1); return (k[b][1] - k[a][1]) / (k[b][0] - k[a][0]); }
    var h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * k[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * k[i + 1][1] + (u3 - u2) * h * m(i + 1);
  }

  function lienzo2d(w, h, f, rep) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
  function radial(stops) { return lienzo2d(128, 128, function (g) { var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(function (s) { r.addColorStop(s[0], 'rgba(255,255,255,' + s[1] + ')'); }); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); }
  var HALO = radial([[0, 1], [.2, .55], [.5, .14], [1, 0]]);
  var COPO = radial([[0, 1], [.45, .8], [1, 0]]);
  function sprite(color, s, op, adit, tex) { var p = new T.Sprite(new T.SpriteMaterial({ map: tex || HALO, color: color, blending: adit === false ? T.NormalBlending : T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op == null ? 1 : op, fog: false })); p.scale.set(s, s, 1); return p; }
  function caja(esc, w, h, d, mat, x, y, z, sombra) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (sombra) { m.castShadow = true; m.receiveShadow = true; } esc.add(m); return m; }
  function plano(esc, w, d, mat, x, y, z) { var m = new T.Mesh(new T.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); esc.add(m); return m; }
  function lam(c, o) { var p = { color: c }; if (o) for (var k in o) p[k] = o[k]; return new T.MeshLambertMaterial(p); }

  function cielo(esc, arriba, medio, abajo, solDir, solC, solTam) {
    var m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: col(arriba) }, m: { value: col(medio) }, b: { value: col(abajo) }, s: { value: solDir.clone().normalize() }, sc: { value: col(solC) }, st: { value: solTam } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: 'uniform vec3 a,m,b,s,sc; uniform float st; varying vec3 d;' +
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
        'void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(b,m,smoothstep(0.,.09,y)); c=mix(c,a,smoothstep(.06,.34,y));' +
        ' vec2 q=vec2(atan(v.x,-v.z)*5.,y*38.); float nu=n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15; c=mix(c,mix(b,sc,.35),smoothstep(.52,.82,nu)*smoothstep(.02,.07,y)*(1.-smoothstep(.1,.3,y))*.55);' +
        ' float k=max(dot(v,s),0.); c+=sc*(pow(k,40.)*.45+pow(k,7.)*.16)*st + vec3(1.,.97,.9)*smoothstep(.99955,.9998,k)*st; gl_FragColor=vec4(c,1.); }' });
    var e = new T.Mesh(new T.SphereGeometry(900, 32, 24), m); e.frustumCulled = false; e.renderOrder = -10; esc.add(e); return e;
  }

  /* ---------- la línea roja: un solo tubo emisivo; el resplandor lo da el bloom (caída suave) ---------- */
  var GAUSS = radial([[0, 1], [.1, .8], [.2, .52], [.32, .29], [.45, .14], [.6, .056], [.76, .016], [1, 0]]);
  function Linea3D(esc, curva, segs, radio) {
    var g = new T.TubeGeometry(curva, segs, radio, 12, false);
    var m = new T.ShaderMaterial({ vertexShader: 'varying vec3 n; varying vec3 w; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: 'varying vec3 n; varying vec3 w; void main(){ float k=abs(dot(normalize(n),normalize(cameraPosition-w))); vec3 c=mix(vec3(.93,.1,.04),vec3(1.,.27,.1),smoothstep(.2,.8,k)); c=mix(c,vec3(1.,.68,.5),pow(k,6.)); gl_FragColor=vec4(c,1.); }' });
    var x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 10; esc.add(x);
    function sp(c, s, op) { var p = sprite(c, s, op, true, GAUSS); p.material.depthTest = false; p.renderOrder = 20; esc.add(p); return p; }
    var p1 = sp(0xff3b1f, radio * 17, .62), p2 = sp(0xffb49c, radio * 6, .95);
    return function (f) {
      f = cl(f); var n = Math.max(1, Math.floor(f * segs)); g.setDrawRange(0, n * 12 * 6);
      var p = curva.getPointAt(Math.max(.0001, n / segs)); p1.position.copy(p); p2.position.copy(p); return p;
    };
  }
  /* la línea ilumina de verdad lo que tiene cerca (nieve, vereda, piedra) en las dos ciudades */
  function tenir(esc, U) {
    var hechos = [];
    esc.traverse(function (o) {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        if (!(m.isMeshLambertMaterial || m.isMeshPhongMaterial) || hechos.indexOf(m) >= 0) return; hechos.push(m);
        m.onBeforeCompile = function (s) {
          s.uniforms.uL = U.uL; s.uniforms.uTip = U.uTip;
          s.vertexShader = 'varying vec3 wR;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vec4 wr=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wr=instanceMatrix*wr;\n#endif\n wR=(modelMatrix*wr).xyz;');
          s.fragmentShader = 'uniform vec3 uL; uniform float uTip; varying vec3 wR;\n' + s.fragmentShader.replace('#include <fog_fragment>',
            '{ float dx=wR.x-(uL.x+sin(-wR.z/uL.z)*uL.y); float zt=wR.z-uTip; float hecho=smoothstep(-3.,1.5,zt); float g=(exp(-dx*dx*.55)*.62+exp(-dx*dx*.055)*.26)*hecho + exp(-(dx*dx+zt*zt)*.045)*.5; g*=exp(-max(wR.y-1.,0.)*.45);' +
            ' gl_FragColor.rgb = gl_FragColor.rgb*(1.-g*vec3(0.,.5,.56)) + vec3(.62,.045,.008)*g; }\n#include <fog_fragment>');
        };
        m.needsUpdate = true;
      });
    });
  }
  /* manto de nieve con bordes redondos y desniveles (techo a cuatro aguas o capa plana) */
  function manto(w, h, d, aguas, seed) {
    var g = new T.BoxGeometry(w, 1, d, 18, 1, 18), p = g.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), z = p.getZ(i), u = Math.abs(x) / (w / 2), v = Math.abs(z) / (d / 2);
      var borde = Math.pow(Math.max(0, 1 - Math.pow(u, 8)), .5) * Math.pow(Math.max(0, 1 - Math.pow(v, 8)), .5);
      var forma = aguas ? cl(Math.min((w / 2 - Math.abs(x)) / (w / 2), (d / 2 - Math.abs(z)) / (w / 2))) * .82 + .18 : 1;
      var y = p.getY(i) > 0 ? h * forma * borde * (.82 + .36 * fbm(x * .9 + seed, z * .9, 3)) + .06 : 0;
      p.setY(i, y);
    }
    g.computeVertexNormals(); return g;
  }
  function escalarUV(g, ru, rv) { var u = g.attributes.uv; for (var i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * ru, u.getY(i) * rv); return g; }

  /* =============================== NORTE =============================== */
  var norte = new T.Scene(); norte.fog = new T.Fog(col('#233657'), 70, 260);
  cielo(norte, '#05091a', '#132a52', '#3b5684', V(.62, .5, -1), '#a9c2f5', .62);
  norte.add(new T.HemisphereLight(0x8fa8e0, 0x121522, .8));
  var luna = new T.DirectionalLight(0xa9c4ff, .68); luna.position.set(-34, 46, 22); norte.add(luna);
  var UN = { uL: { value: new T.Vector3(.4, 2.6, 17) }, uTip: { value: 0 } };
  (function () {
    var r = azar(5);
    // grano de nieve: color y relieve salen del mismo ruido
    var granoN = lienzo2d(512, 512, function (g) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); var q = azar(3);
      for (var i = 0; i < 14000; i++) { var v = q() < .5 ? 60 : 200; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (.05 + q() * .2) + ')'; var s = .6 + q() * q() * q() * 16; g.beginPath(); g.arc(q() * 512, q() * 512, s, 0, 6.3); g.fill(); }
    }, true);
    var nieveT = lienzo2d(512, 512, function (g) {
      g.fillStyle = '#d5e0f4'; g.fillRect(0, 0, 512, 512); var q = azar(13);
      for (var i = 0; i < 16000; i++) { var v = 180 + q() * 75; g.fillStyle = 'rgba(' + (v | 0) + ',' + ((v + 6) | 0) + ',' + Math.min(255, (v + 22) | 0) + ',.4)'; var s = .7 + q() * q() * 9; g.beginPath(); g.arc(q() * 512, q() * 512, s, 0, 6.3); g.fill(); }
    }, true);
    function nieveM(c, rx, ry, b) { var t = nieveT.clone(), h = granoN.clone(); [t, h].forEach(function (x) { x.repeat.set(rx, ry); x.needsUpdate = true; }); return new T.MeshPhongMaterial({ color: c, map: t, bumpMap: h, bumpScale: b, shininess: 14, specular: 0x1c2640 }); }
    var suelo = nieveM(0x9daaca, 30, 80, .22), techo = nieveM(0xdde7fb, 3, 3, .16), blanca = nieveM(0xe8f0ff, 2, 2, .08), cornisa = lam(0xe4ecfb);
    plano(norte, 260, 700, suelo, 0, 0, -250);
    // calzada: huellas de autos y pisadas irregulares, con hondura (el mismo dibujo da el relieve)
    function calzada(relieve) {
      return lienzo2d(1024, 2048, function (g) {
        var q = azar(9); g.fillStyle = relieve ? '#a0a0a0' : '#8591b2'; g.fillRect(0, 0, 1024, 2048);
        for (var i = 0; i < 9000; i++) { var v = q(); g.fillStyle = relieve ? 'rgba(' + (v < .5 ? '70,70,70' : '230,230,230') + ',' + q() * .3 + ')' : (v < .5 ? 'rgba(52,62,94,' : 'rgba(208,220,248,') + q() * .32 + ')'; var s = 2 + q() * q() * 22, ex = q() * 1024, ey = q() * 2048, tinta = g.fillStyle, sua = g.createRadialGradient(ex, ey, 0, ex, ey, s * 1.5); sua.addColorStop(0, tinta); sua.addColorStop(1, tinta.replace(/[\d.]+\)$/, '0)')); g.fillStyle = sua; g.beginPath(); g.arc(ex, ey, s * 1.5, 0, 6.3); g.fill(); }
        [196, 372, 652, 828].forEach(function (x0, n) {
          for (var y = -40; y < 2090; y += 7) {
            var x = x0 + Math.sin(y / 2048 * 6.283 * 2 + n * 1.7) * 14 + (ruido(y * .02, n * 9) - .5) * 44, an = 16 + ruido(y * .045, n * 4 + 2) * 30;
            g.fillStyle = relieve ? 'rgba(235,235,235,.35)' : 'rgba(214,226,252,.2)'; g.beginPath(); g.ellipse(x + (q() - .5) * 10, y, an * 1.05 + q() * 9, 8, 0, 0, 6.3); g.fill();
            g.fillStyle = relieve ? 'rgba(35,35,35,.5)' : 'rgba(36,44,72,.3)'; g.beginPath(); g.ellipse(x, y, an * .62, 9 + q() * 5, 0, 0, 6.3); g.fill();
            if (q() < .5) { g.fillStyle = relieve ? 'rgba(10,10,10,.5)' : 'rgba(20,26,48,.38)'; g.fillRect(x - an * .4, y, an * (.3 + q() * .5), 3 + q() * 3); }
          }
        });
        [285, 512, 745].forEach(function (x0, n) {
          for (var y = 0, k = 0; y < 2048; y += 27 + q() * 9, k++) {
            var x = x0 + Math.sin(y / 300 + n) * 26 + (k % 2 ? 13 : -13) + (q() - .5) * 8;
            g.fillStyle = relieve ? 'rgba(20,20,20,.75)' : 'rgba(30,38,66,.55)'; g.beginPath(); g.ellipse(x, y, 7 + q() * 3, 12 + q() * 4, (q() - .5) * .5, 0, 6.3); g.fill();
            g.fillStyle = relieve ? 'rgba(240,240,240,.6)' : 'rgba(226,236,255,.45)'; g.beginPath(); g.ellipse(x, y - 13, 8, 4, 0, 0, 6.3); g.fill();
          }
        });
        // huellas de nieve pisada, sin filos de contorno: se reduce y se vuelve a ampliar
        var k = relieve ? 10 : 5, chico = document.createElement('canvas'); chico.width = 1024 / k; chico.height = 2048 / k;
        var cg = chico.getContext('2d'); cg.imageSmoothingQuality = g.imageSmoothingQuality = 'high'; cg.drawImage(g.canvas, 0, 0, chico.width, chico.height); g.drawImage(chico, 0, 0, 1024, 2048);
        g.fillStyle = relieve ? 'rgba(160,160,160,.3)' : 'rgba(133,145,178,.28)'; g.fillRect(0, 0, 1024, 2048);
      }, true);
    }
    var cc = calzada(false), ch = calzada(true); cc.repeat.set(1, 22); ch.repeat.set(1, 22);
    plano(norte, 16, 700, new T.MeshPhongMaterial({ color: 0xcdd6ee, map: cc, bumpMap: ch, bumpScale: .11, shininess: 24, specular: 0x253052 }), 0, .03, -250);
    // cordones de nieve amontonada con perfil redondo y despareja
    [-9, 9].forEach(function (x) {
      var g = new T.PlaneGeometry(2.6, 420, 10, 1100); g.rotateX(-Math.PI / 2); var p = g.attributes.position;
      for (var i = 0; i < p.count; i++) { var u = p.getX(i) / 1.3, z = p.getZ(i); p.setY(i, Math.max(0, 1 - u * u) * (.3 + fbm(z * .35, u * 1.5 + x, 4) * .85)); p.setX(i, p.getX(i) + (ruido(z * .5, x) - .5) * .5); }
      g.computeVertexNormals(); escalarUV(g, .33, 50); var m = new T.Mesh(g, techo); m.position.set(x, .02, -170); norte.add(m);
    });
    var bola = new T.SphereGeometry(1, 14, 8, 0, 6.3, 0, Math.PI / 2);
    for (var n0 = 0; n0 < 240; n0++) { var m0 = new T.Mesh(bola, techo), l0 = r() < .5 ? -1 : 1; m0.position.set(l0 * (10.4 + r() * 2.8), 0, 20 - r() * 300); m0.scale.set(.5 + r() * 1.4, .12 + r() * .4, .6 + r() * 2); m0.rotation.y = r() * 3; norte.add(m0); }
    // fachadas con ventanas encendidas
    function fachada(seed, base) {
      return lienzo2d(512, 1024, function (g) {
        g.scale(2, 2);
        var q = azar(seed); g.fillStyle = base; g.fillRect(0, 0, 256, 512);
        for (var y0 = 0; y0 < 458; y0 += 9) for (var x0 = (y0 % 18 ? -10 : 0); x0 < 256; x0 += 20) { g.fillStyle = 'rgba(' + (q() < .5 ? '0,0,0,' : '255,220,200,') + q() * .12 + ')'; g.fillRect(x0 + 1, y0 + 1, 18, 7); }
        for (var y = 22; y < 450; y += 62) for (var x = 18; x < 236; x += 56) {
          var on = q() < .42, w = 34, h = 40;
          g.fillStyle = '#0d0a12'; g.fillRect(x - 3, y - 4, w + 6, h + 6);
          if (on) { var gr = g.createLinearGradient(x, y, x, y + h); var c = ['#ffd28a', '#ffbd66', '#ffe4b4', '#f7a752'][(q() * 4) | 0]; gr.addColorStop(0, c); gr.addColorStop(1, '#9a5a2a'); g.fillStyle = gr; } else { var gf = g.createLinearGradient(x, y, x + w, y + h); gf.addColorStop(0, '#2c3d63'); gf.addColorStop(.5, '#0b1122'); gf.addColorStop(1, '#182544'); g.fillStyle = gf; }
          g.fillRect(x, y, w, h);
          if (on) { g.fillStyle = 'rgba(70,30,0,.4)'; g.fillRect(x, y, w * (.18 + q() * .25), h); }
          g.fillStyle = '#10172a'; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h * .45, w, 2);
          g.fillStyle = '#e4ecfb'; g.beginPath(); g.moveTo(x - 4, y + h + 6); for (var k = 0; k <= 8; k++) g.lineTo(x - 4 + k * (w + 8) / 8, y + h - q() * 4); g.lineTo(x + w + 4, y + h + 6); g.fill();
        }
        g.fillStyle = '#1a1210'; g.fillRect(0, 458, 256, 54);
        for (var x2 = 12; x2 < 240; x2 += 64) { g.fillStyle = q() < .6 ? '#ffc474' : '#2a2430'; g.fillRect(x2, 466, 46, 40); g.fillStyle = '#e4ecfb'; g.fillRect(x2 - 4, 458, 54, 6); }
      });
    }
    var fs = [fachada(1, '#4a2f34'), fachada(2, '#2b3a5a'), fachada(3, '#46424e'), fachada(4, '#5a342c'), fachada(5, '#283046')];
    var mats = fs.map(function (t) { return new T.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0x777777 }); });
    var chim = lam(0x3a2a2c), piso = lam(0x1a1c28);
    [-1, 1].forEach(function (lado) {
      var z = 40, n = 0;
      while (z > -460) {
        var d = 9 + r() * 9, h = 8 + r() * r() * 15, w = 9 + r() * 5, x = lado * (13.5 + w / 2), m = mats[(r() * 5) | 0];
        caja(norte, w, h, d, [m, m, piso, piso, m, m], x, h / 2, z - d / 2);
        caja(norte, w + .5, .4, d + .3, chim, x, h + .1, z - d / 2);
        var aguas = r() < .6, tm = new T.Mesh(manto(w + .9, aguas ? 2.2 + r() * 1.4 : .75, d + .5, aguas, n++), techo); tm.position.set(x, h + .28, z - d / 2); norte.add(tm);
        for (var c = 0; c < 2; c++) { var cx = x + (r() - .5) * w * .5, cz = z - d * (.2 + r() * .6); caja(norte, .9, 2.6, .9, chim, cx, h + 1.9, cz); var cn = new T.Mesh(manto(1.2, .35, 1.2, false, c), blanca); cn.position.set(cx, h + 3.2, cz); norte.add(cn); }
        var h2 = 10 + r() * 24, m2 = mats[(r() * 5) | 0];
        caja(norte, 10, h2, d, [m2, m2, piso, piso, m2, m2], lado * (34 + r() * 8), h2 / 2, z - d / 2);
        var t2 = new T.Mesh(manto(10.6, .8, d + .4, false, n), techo), ult = norte.children[norte.children.length - 1]; t2.position.set(ult.position.x, h2, z - d / 2); norte.add(t2);
        z -= d + .7;
      }
    });
    // faroles con su charco de luz
    var poste = lam(0x14161f), luz = radial([[0, .9], [.35, .42], [1, 0]]);
    var charco = new T.MeshBasicMaterial({ map: luz, color: 0xffb45c, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false });
    for (var i = 0; i < 40; i++) {
      var lado = i % 2 ? 1 : -1, zf = 14 - i * 11, x = lado * 9.6;
      var p = new T.Mesh(new T.CylinderGeometry(.11, .2, 7, 8), poste); p.position.set(x, 3.5, zf); norte.add(p);
      caja(norte, 2, .14, .14, poste, x - lado * .9, 7, zf);
      var cp = new T.Mesh(manto(.9, .3, .9, false, i), blanca); cp.position.set(x - lado * 1.7, 6.96, zf); norte.add(cp);
      caja(norte, .55, .42, .55, new T.MeshBasicMaterial({ color: 0xfff0cc }), x - lado * 1.7, 6.75, zf);
      var s = sprite(0xffb865, 5.5, .75); s.position.set(x - lado * 1.7, 6.7, zf); norte.add(s);
      plano(norte, 15, 15, charco, x - lado * 3.2, .09, zf);
    }
    // autos: carrocería redondeada, vidrios, ruedas, faros y nieve encima
    function perfil(pts, ancho, bisel) {
      var s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
      var g = new T.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: true, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 4 });
      g.translate(0, 0, -ancho / 2); g.rotateY(Math.PI / 2); return g; // el largo queda sobre z (trompa hacia -z)
    }
    var gCuerpo = perfil([[-2.3, .55], [-2.25, 1.12], [-1.45, 1.3], [1.75, 1.3], [2.3, 1.12], [2.32, .55], [1.95, .5], [1.75, .86], [1.4, .98], [1.05, .86], [.88, .5], [-.88, .5], [-1.05, .86], [-1.4, .98], [-1.75, .86], [-1.95, .5]], 1.9, .16);
    var gVidrio = perfil([[-1.12, 1.36], [-.6, 2.04], [.9, 2.04], [1.62, 1.36]], 1.72, .08);
    var gRueda = new T.CylinderGeometry(.5, .5, .36, 24); gRueda.rotateZ(Math.PI / 2);
    var gLlanta = new T.CylinderGeometry(.27, .27, .4, 16); gLlanta.rotateZ(Math.PI / 2);
    var goma = lam(0x07070a), llanta = new T.MeshPhongMaterial({ color: 0xb9c2d4, shininess: 80, specular: 0xffffff });
    // entorno que reflejan chapa y vidrios: cielo azul noche, fachadas con ventanas y los faroles cálidos
    var calle = lienzo2d(1024, 512, function (g) {
      var f = g.createLinearGradient(0, 0, 0, 512); f.addColorStop(0, '#0a1020'); f.addColorStop(.42, '#34507e'); f.addColorStop(.52, '#0c1120'); f.addColorStop(.7, '#1c2438'); f.addColorStop(1, '#07080d'); g.fillStyle = f; g.fillRect(0, 0, 1024, 512);
      var q = azar(61); for (var i = 0; i < 150; i++) { g.fillStyle = 'rgba(255,190,110,' + (.15 + q() * .4) + ')'; g.fillRect(q() * 1024, 228 + q() * 44, 4 + q() * 6, 7); }
      for (var j = 0; j < 14; j++) { var x = (j + .5) * 1024 / 14, y = j % 2 ? 190 : 140, h = g.createRadialGradient(x, y, 0, x, y, 30); h.addColorStop(0, '#fff3d6'); h.addColorStop(.25, '#ffc477'); h.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = h; g.fillRect(x - 30, y - 30, 60, 60); }
      for (var k = 0; k < 14; k++) { var fx = (k + .5) * 1024 / 14, fy = k % 2 ? 190 : 140; g.save(); g.translate(fx, fy + 34); g.scale(.22, 1.5); var v = g.createRadialGradient(0, 0, 0, 0, 0, 56); v.addColorStop(0, 'rgba(255,214,150,.95)'); v.addColorStop(.45, 'rgba(255,170,85,.5)'); v.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = v; g.fillRect(-56, -56, 112, 112); g.restore(); }
    });
    calle.mapping = T.EquirectangularReflectionMapping; calle.wrapS = calle.wrapT = T.ClampToEdgeWrapping;
    calle.encoding = T.LinearEncoding;
    // franjas de luz de los faroles sobre el entorno: son las que dibujan el brillo en chapa y vidrios
    (function (g) {
      g.globalCompositeOperation = 'lighter';
      for (var k = 0; k < 9; k++) { var x = (k + .3) * 1024 / 9; g.save(); g.translate(x, k % 2 ? 205 : 175); g.scale(k % 2 ? .3 : .55, 1.7); var v = g.createRadialGradient(0, 0, 0, 0, 0, 60); v.addColorStop(0, 'rgba(255,240,205,1)'); v.addColorStop(.4, 'rgba(255,184,96,.75)'); v.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = v; g.fillRect(-60, -60, 120, 120); g.restore(); }
      var h = g.createLinearGradient(0, 40, 0, 130); h.addColorStop(0, 'rgba(150,185,255,0)'); h.addColorStop(.5, 'rgba(150,185,255,.55)'); h.addColorStop(1, 'rgba(150,185,255,0)'); g.fillStyle = h; g.fillRect(0, 40, 1024, 90);
    })(calle.image.getContext('2d'));
    var vidrio = new T.MeshStandardMaterial({ color: 0x5a6c96, metalness: 1, roughness: .07, envMap: calle, envMapIntensity: 1.7 });
    var cromo = new T.MeshStandardMaterial({ color: 0xe6ebf5, metalness: 1, roughness: .16, envMap: calle, envMapIntensity: 2.2 });
    var apoyo = new T.MeshBasicMaterial({ map: radial([[0, 1], [.55, .7], [1, 0]]), color: 0x03050c, transparent: true, opacity: .8, depthWrite: false });
    var reflejo = function (c, op) { return new T.MeshBasicMaterial({ map: luz, color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false }); };
    var rojo = reflejo(0xff2a18, .55), blanco = reflejo(0xffd9a0, .45);
    // reflejo de las dos hileras de faroles (x ±7.9, uno cada 22 m) según dónde está la cámara
    function faroles(m, fuerza, franja) {
      m.onBeforeCompile = function (s) {
        s.vertexShader = 'varying vec3 wF; varying vec3 nF;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n wF=(modelMatrix*vec4(transformed,1.)).xyz; nF=normalize(mat3(modelMatrix)*objectNormal);');
        s.fragmentShader = 'varying vec3 wF; varying vec3 nF;\n' + s.fragmentShader.replace('#include <fog_fragment>',
          '{ vec3 n=normalize(nF); vec3 v=normalize(cameraPosition-wF); vec3 r=reflect(-v,n); float g=0.;' +
          ' for(int i=0;i<2;i++){ float sx=i==0?-1.:1.; float zf=(i==0?14.:3.);' +
          '  float zc=zf+22.*floor((wF.z-zf)/22.+.5); for(int j=-1;j<=1;j++){ vec3 L=vec3(sx*7.9,6.7,zc+22.*float(j))-wF; float d=length(L); L/=d;' +
          '   float k=max(dot(r,L),0.); g+=(pow(k,140.)*2.4+pow(k,30.)*.07)*26./(20.+d); } }' +
          ' float fr=pow(1.-max(dot(n,v),0.),3.);' +
          ' gl_FragColor.rgb+=vec3(1.,.7,.36)*g*' + fuerza.toFixed(2) + '+vec3(.45,.62,1.)*fr*.14;' +
          ' float b=fract((wF.y*1.3+wF.z*.55+wF.x*.4)*.55); gl_FragColor.rgb+=vec3(.55,.7,1.)*smoothstep(.0,.12,b)*(1.-smoothstep(.12,.34,b))*' + franja.toFixed(2) + '; }\n#include <fog_fragment>');
      };
      m.customProgramCacheKey = function () { return 'faroles' + fuerza + franja; };
      return m;
    }
    faroles(vidrio, 1.5, .2);
    var cols = [0x6e1f26, 0x1f3560, 0x2a2d36, 0x1d4440, 0x8a909e];
    function auto(x, z, c, k) {
      var G = new T.Group(), pint = new T.MeshPhysicalMaterial({ color: c, emissive: new T.Color(c).multiplyScalar(.05), metalness: .6, roughness: .26, clearcoat: 1, clearcoatRoughness: .06, envMap: calle, envMapIntensity: 1.7 });
      faroles(pint, .8, .03);
      function m(g, mat, px, py, pz) { var o = new T.Mesh(g, mat); o.position.set(px || 0, py || 0, pz || 0); G.add(o); return o; }
      m(gCuerpo, pint); m(gVidrio, vidrio);
      [-.62, .62].forEach(function (s) { m(new T.BoxGeometry(.1, .72, .12), pint, s * 1.48, 1.68, -.12); });
      m(new T.BoxGeometry(1.86, .12, 1.56), pint, 0, 2.1, -.15);
      m(manto(1.8, .2, 1.45, false, k), blanca, 0, 2.14, -.15);
      m(manto(1.6, .08, .7, false, k + 3), blanca, 0, 1.43, -1.8);
      m(manto(1.6, .09, .45, false, k + 7), blanca, 0, 1.4, 1.98);
      var sb = m(new T.PlaneGeometry(3.3, 6), apoyo, 0, .075, 0); sb.rotation.x = -Math.PI / 2;
      [[rojo, 3.9, 3.2], [blanco, -4.2, 4.6]].forEach(function (f) { var q = m(new T.PlaneGeometry(2.8, f[2]), f[0], 0, .1, f[1]); q.rotation.x = -Math.PI / 2; });
      [-1, 1].forEach(function (s) {
        [-1.4, 1.4].forEach(function (zr) { m(gRueda, goma, s * .98, .5, zr); m(gLlanta, cromo, s * 1.0, .5, zr); m(new T.CylinderGeometry(.09, .09, .44, 12).rotateZ(Math.PI / 2), goma, s * 1.0, .5, zr); });
        m(new T.BoxGeometry(.5, .11, .1), new T.MeshBasicMaterial({ color: 0xff3b2a }), s * .66, 1.02, 2.47);
        var hr = sprite(0xff2a18, .9, .6); hr.position.set(s * .66, 1.02, 2.56); G.add(hr);
        m(new T.BoxGeometry(.03, .05, 3.5), cromo, s * 1.115, 1.3, -.05);
        m(new T.BoxGeometry(.05, .05, 2.1), cromo, s * .9, 1.4, .25);
        m(new T.BoxGeometry(.46, .18, .1), new T.MeshBasicMaterial({ color: 0xfff2cf }), s * .66, .96, -2.47);
        m(new T.BoxGeometry(.3, .18, .22), pint, s * 1.18, 1.46, -.95);
      });
      G.position.set(x, 0, z); G.scale.set(1.18, 1.08, 1.3); G.rotation.y = (r() - .5) * .07; norte.add(G);
    }
    for (var k = 0; k < 34; k++) { var l = k % 2 ? 1 : -1, za = 6 - k * 12 - r() * 5; auto(l * 7.35, za, cols[k % 5], k); }
    // árboles pelados con nieve
    var tronco = lam(0x2a2224);
    function rama(g, len, rad, prof, q) {
      var m = new T.Mesh(new T.CylinderGeometry(rad * .6, rad, len, 6), tronco); m.position.y = len / 2; g.add(m);
      if (prof < 3) { var nv = new T.Mesh(new T.CylinderGeometry(rad * .45, rad * .7, len * .92, 5), cornisa); nv.position.set(0, len / 2, rad * .55); g.add(nv); }
      if (prof <= 0) return;
      for (var i = 0; i < 3; i++) { var h = new T.Group(); h.position.y = len * (.65 + q() * .35); h.rotation.set((q() - .5) * 1.7, q() * 6.28, (q() - .5) * 1.7); g.add(h); rama(h, len * .72, rad * .55, prof - 1, q); }
    }
    var molde = new T.Group(); rama(molde, 2.6, .24, 3, azar(12));
    for (var a = 0; a < 36; a++) { var ar = molde.clone(); ar.position.set((a % 2 ? 1 : -1) * 11.6, 0, 3 - a * 10.6); ar.rotation.y = r() * 6.28; ar.scale.setScalar(.8 + r() * .5); norte.add(ar); }
    tenir(norte, UN);
  })();
  // copos: tres capas que caen y envuelven la cámara
  var copos = [[1400, .16, .85], [600, .34, .8], [70, 1.0, .3]].map(function (d, n) {
    var q = azar(40 + n), base = [], pos = new Float32Array(d[0] * 3);
    for (var i = 0; i < d[0]; i++) base.push([q() * 60 - 30, q() * 30, q(), q() * 6.28]);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    var p = new T.Points(g, new T.PointsMaterial({ map: COPO, size: d[1], color: 0xeaf1ff, transparent: true, opacity: d[2], depthWrite: false, fog: false }));
    p.frustumCulled = false; norte.add(p);
    return function (t, camZ) {
      var prof = n === 2 ? 30 : 75;
      for (var i = 0; i < base.length; i++) {
        var b = base[i], y = ((b[1] - t * (1.6 + n * .5)) % 30 + 30) % 30, z = camZ - 4 - (((b[2] * prof + camZ) % prof + prof) % prof);
        pos[i * 3] = b[0] + Math.sin(t * .9 + b[3]) * .7; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
      g.attributes.position.needsUpdate = true;
    };
  });
  function curvaPlana(x0, amp, frec, y) { var p = []; for (var i = 0; i <= 60; i++) { var d = i * 3.2 - 6; p.push(V(x0 + Math.sin(d / frec) * amp, y, -d)); } return new T.CatmullRomCurve3(p); }
  var curvaN = curvaPlana(.4, 2.6, 17, .42), lineaN = Linea3D(norte, curvaN, 700, .3);

  /* =============================== SUR =============================== */
  var sur = new T.Scene(); sur.fog = new T.Fog(col('#f6b377'), 100, 440);
  var SOLS = V(-.27, .072, -1).normalize();
  // cielo de tarde larga: oro limpio en el horizonte, sol bajo con disco, sin mezclas que den gris
  (function () {
    var m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SOLS } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: 'uniform vec3 s; varying vec3 d;' +
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
        'void main(){ vec3 v=normalize(d); float y=max(v.y,0.);' +
        ' vec3 c=mix(vec3(1.,.60,.22),vec3(1.,.72,.42),smoothstep(0.,.05,y)); c=mix(c,vec3(.98,.60,.52),smoothstep(.04,.12,y)); c=mix(c,vec3(.36,.54,.93),smoothstep(.09,.24,y)); c=mix(c,vec3(.07,.27,.66),smoothstep(.22,.55,y));' +
        ' vec2 q=vec2(atan(v.x,-v.z)*4.,y*44.); float nu=n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15; float nb=smoothstep(.54,.8,nu)*smoothstep(.04,.1,y)*(1.-smoothstep(.2,.4,y)); c=mix(c,mix(vec3(1.,.44,.34),vec3(1.,.76,.44),smoothstep(.6,.8,nu)),nb*.85);' +
        ' float k=max(dot(v,s),0.); c=mix(c,vec3(1.,.66,.16),min(pow(k,60.)*.85+pow(k,8.)*.22,1.)); c=mix(c,vec3(1.,.86,.36),pow(k,420.)); c=mix(c,vec3(1.,.97,.78),smoothstep(.99945,.99962,k)); gl_FragColor=vec4(c,1.); }' });
    var e = new T.Mesh(new T.SphereGeometry(900, 48, 32), m); e.frustumCulled = false; e.renderOrder = -10; sur.add(e);
  })();
  sur.add(new T.HemisphereLight(0xaecdf5, 0xa8744a, .66));
  var solS = new T.DirectionalLight(0xffbe6e, 1.15); sur.add(solS); sur.add(solS.target);
  solS.castShadow = true; solS.shadow.mapSize.set(2048, 2048);
  (function () { var c = solS.shadow.camera; c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.near = 1; c.far = 260; solS.shadow.bias = -.0006; solS.shadow.normalBias = .05; })();
  var marU = { t: { value: 0 }, s: { value: SOLS } };
  var US = { uL: { value: new T.Vector3(-1.1, 2, 19) }, uTip: { value: 0 } };
  (function () {
    var r = azar(21);
    var mar = new T.ShaderMaterial({ uniforms: marU,
      vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: 'uniform float t; uniform vec3 s; varying vec3 w;' +
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
        'float alt(vec2 p){ return n(p*.33+vec2(t*.5,t*.2))*.7+n(p*.9+vec2(-t*.6,t*.9))*.35+n(p*2.6+vec2(t,t))*.12+sin(p.x*.7+t*1.6+n(p*.1)*5.)*.22; }' +
        'void main(){ vec2 p=w.xz; float e=.18; float a=alt(p); vec3 N=normalize(vec3(-(alt(p+vec2(e,0.))-a)/e*.55,1.,-(alt(p+vec2(0.,e))-a)/e*.55));' +
        ' vec3 v=normalize(cameraPosition-w); float fr=pow(1.-max(dot(N,v),0.),4.)*.8; vec3 ref=reflect(-v,N);' +
        ' vec3 prof=mix(vec3(.02,.22,.34),vec3(.05,.50,.52),smoothstep(-30.,-11.,w.x)); vec3 cie=mix(vec3(1.,.68,.34),vec3(.26,.48,.85),clamp(ref.y*3.,0.,1.));' +
        ' vec3 c=mix(prof,cie,clamp(.1+fr,0.,1.)); float k=max(dot(ref,s),0.); c+=vec3(1.,.62,.18)*(pow(k,70.)*.8+pow(k,700.)*1.5)+vec3(1.,.5,.14)*pow(k,8.)*.12;' +
        ' float ca=exp(-pow((w.x-cameraPosition.x-(w.z-cameraPosition.z)*-s.x/s.z)/(3.+length(cameraPosition-w)*.06),2.)); c+=vec3(1.,.66,.2)*ca*smoothstep(.55,.95,n(vec2(p.x*1.4,p.y*3.+t*2.)))*.75;' +
        ' float orilla=-13.4+sin(w.z*.16+t*.7)*.9+sin(w.z*.51-t*1.3)*.35; float d=orilla-w.x; float esp=smoothstep(1.7,0.,d)*smoothstep(.34,.7,n(p*2.1+vec2(t*.6,0.)));' +
        ' for(int i=0;i<3;i++){ float fa=fract(t*.19+float(i)/3.); float pos=13.*(1.-fa)+.5; float b=exp(-pow((d-pos-(n(vec2(w.z*.23,float(i)*7.))-.5)*3.5)*1.5,2.)); esp+=b*smoothstep(0.,.25,fa)*smoothstep(.28,.72,n(p*1.6))*1.05; }' +
        ' c=mix(c,vec3(1.,.95,.85),clamp(esp,0.,1.)); float f=smoothstep(90.,440.,length(cameraPosition-w)); c=mix(c,vec3(1.,.66,.36),f); gl_FragColor=vec4(c,1.); }' });
    plano(sur, 400, 900, mar, -211, .05, -300);
    var arena = lienzo2d(512, 512, function (g) {
      g.fillStyle = '#dcae72'; g.fillRect(0, 0, 512, 512); var q = azar(4);
      for (var i = 0; i < 16000; i++) { var v = q(); g.fillStyle = v < .5 ? 'rgba(130,80,40,' + q() * .25 + ')' : 'rgba(255,232,180,' + q() * .3 + ')'; g.fillRect(q() * 512, q() * 512, 1 + q() * 4, 1 + q() * 3); }
    }, true);
    arena.repeat.set(2, 110);
    var s1 = plano(sur, 7.4, 700, new T.MeshPhongMaterial({ map: arena, bumpMap: arena, bumpScale: .12, shininess: 4 }), -7.7, .12, -250); s1.receiveShadow = true;
    var mojada = lienzo2d(128, 8, function (g) { var gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(255,226,180,.95)'); gr.addColorStop(.18, 'rgba(130,86,50,.95)'); gr.addColorStop(1, 'rgba(150,108,68,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 8); });
    var mj = plano(sur, 3.6, 700, new T.MeshBasicMaterial({ map: mojada, transparent: true, depthWrite: false }), -10, .15, -250); mj.renderOrder = 1;
    var pas = lienzo2d(512, 512, function (g) {
      g.fillStyle = '#e4d8c4'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#6a5a52'; g.lineWidth = 30;
      for (var y = 0; y < 560; y += 64) { g.beginPath(); for (var x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x / 512 * 6.283 * 2) * 20); g.stroke(); }
      var q = azar(6); for (var i = 0; i < 6000; i++) { g.fillStyle = 'rgba(60,30,10,' + q() * .12 + ')'; g.fillRect(q() * 512, q() * 512, 3, 3); }
    }, true);
    pas.repeat.set(1, 80);
    var pp = plano(sur, 9, 700, lam(0xd8c7ae, { map: pas }), .5, .2, -250); pp.receiveShadow = true;
    caja(sur, .5, .9, 700, lam(0xf2e2c8), -4.2, .45, -250, true);
    var cc = lienzo2d(128, 512, function (g) { g.fillStyle = '#54474a'; g.fillRect(0, 0, 128, 512); var q = azar(8); for (var i = 0; i < 2000; i++) { g.fillStyle = 'rgba(0,0,0,' + q() * .2 + ')'; g.fillRect(q() * 128, q() * 512, 3, 3); } g.fillStyle = '#f2e3c2'; g.fillRect(62, 60, 5, 220); }, true);
    cc.repeat.set(1, 60);
    var ca = plano(sur, 8, 700, lam(0xffffff, { map: cc }), 9.2, .18, -250); ca.receiveShadow = true;
    var vereda = plano(sur, 140, 700, lam(0xc29c78), 83, .14, -250); vereda.receiveShadow = true;
    // edificios: tres familias de fachada, vidrio que refleja el cielo, balcones y remates
    function vidrio(g, q, x, y, w, h) {
      var gr = g.createLinearGradient(x, y, x + w * .7, y + h); gr.addColorStop(0, '#9fc4f0'); gr.addColorStop(.42, '#4a6fa6'); gr.addColorStop(.43, '#ffc07a'); gr.addColorStop(.6, '#c9784c'); gr.addColorStop(1, '#223654');
      g.fillStyle = q() < .14 ? '#ffd795' : gr; g.fillRect(x, y, w, h);
      if (q() < .3) { g.fillStyle = '#f3e3c6'; g.fillRect(x, y, w, h * (.2 + q() * .35)); }
    }
    function fach(seed, base, tipo) {
      return lienzo2d(512, 512, function (g) {
        var q = azar(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
        for (var i = 0; i < 2500; i++) { g.fillStyle = 'rgba(90,50,30,' + q() * .08 + ')'; g.fillRect(q() * 512, q() * 512, 4, 4); }
        for (var y = 0; y < 512; y += 128) {
          if (tipo === 0) { for (var x = 20; x < 512; x += 100) { g.fillStyle = '#fff1da'; g.fillRect(x - 5, y + 20, 66, 90); vidrio(g, q, x, y + 25, 56, 80); g.fillStyle = base; g.fillRect(x + 27, y + 25, 3, 80); g.fillStyle = ['#3f8a86', '#b5533c', '#355f8f'][seed % 3]; g.fillRect(x - 20, y + 25, 13, 80); g.fillRect(x + 63, y + 25, 13, 80); } }
          else if (tipo === 1) { for (var x2 = 8; x2 < 512; x2 += 72) vidrio(g, q, x2, y + 26, 66, 74); g.fillStyle = '#fff4e2'; g.fillRect(0, y + 104, 512, 14); g.fillStyle = 'rgba(70,40,25,.35)'; g.fillRect(0, y + 118, 512, 9); }
          else { for (var x3 = 0; x3 < 512; x3 += 64) { vidrio(g, q, x3 + 4, y + 6, 58, 116); g.fillStyle = base; g.fillRect(x3, y, 5, 128); } g.fillRect(0, y, 512, 8); }
        }
      }, true);
    }
    var paleta = ['#f0d2a8', '#e08a68', '#f7ead2', '#7fb0a8', '#e9a95f', '#c9685a'];
    var mats = paleta.map(function (c, i) { return new T.MeshPhongMaterial({ map: fach(30 + i, c, i % 3), shininess: 34, specular: 0x5a4028 }); });
    var techo = lam(0xd8bd9c), losa = lam(0xfff1dc), baranda = new T.MeshPhongMaterial({ color: 0x9fd0e8, transparent: true, opacity: .55, shininess: 120, specular: 0xffffff });
    function torre(x, zc, w, h, d, m) {
      var g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
      for (var i = 0; i < uv.count; i++) { var cara = (i / 4) | 0; uv.setXY(i, uv.getX(i) * (cara < 2 ? d : w) / 11, uv.getY(i) * h / 9.6); }
      var t = new T.Mesh(g, [m, m, techo, techo, m, m]); t.position.set(x, h / 2, zc); t.castShadow = t.receiveShadow = true; sur.add(t);
      caja(sur, w + .5, .45, d + .5, losa, x, h + .2, zc, true);
    }
    var z = 36, n = 0;
    while (z > -520) {
      var d = 8 + r() * 9, h = 5 + r() * r() * 22, w = 8 + r() * 5, mi = (r() * 6) | 0, x0 = 17 + r() * 2, zc = z - d / 2;
      torre(x0 + w / 2, zc, w, h, d, mats[mi]);
      caja(sur, w * .5, 1.3, d * .4, mats[(mi + 2) % 6], x0 + w * .5, h + 1, zc, true);
      caja(sur, .9, .5, .9, techo, x0 + w * .25, h + .65, zc + d * .28, true);
      if (n++ % 3 !== 2) for (var y = 2.4; y < h - 1; y += 2.4) {
        var par = mi % 2, largo = par ? d * .94 : d * .4;
        [par ? 0 : -.26, par ? null : .26].forEach(function (o) { if (o === null) return; caja(sur, 1.3, .2, largo, losa, x0 - .62, y, zc + o * d, true); caja(sur, .08, .7, largo, baranda, x0 - 1.24, y + .45, zc + o * d); });
      } else if (z > -200) { var toldo = lam([0x2f8f8a, 0xc8543a, 0xf2b33c][n % 3]); caja(sur, 1.8, .18, d * .9, toldo, x0 - .8, 2.7, zc, true); }
      var h2 = 10 + r() * 24; torre(38 + r() * 14, zc, 10, h2, d, mats[(r() * 6) | 0]);
      z -= d + 1.6;
    }
    // palmeras: cada hoja es un raquis curvo con decenas de folíolos finos
    var gHoja = (function () {
      var pos = [], colr = [], q = azar(77), L = 4.4, c1 = col('#3f6b1f'), c2 = col('#9ab23a');
      function eje(u) { return [u * L, u * 1.9 - u * u * 3.1, 0]; }
      function tri(a, b, c, k) { [a, b, c].forEach(function (p, i) { pos.push(p[0], p[1], p[2]); var m = c1.clone().lerp(c2, cl(k + (i === 2 ? .35 : 0))); colr.push(m.r, m.g, m.b); }); }
      for (var i = 0; i < 40; i++) {
        var u = .06 + i / 42, a = eje(u), b = eje(u + .032), l = 1.55 * Math.sin(Math.PI * Math.min(.95, u * .86 + .1));
        [-1, 1].forEach(function (s) { var f = [a[0] + l * .55, a[1] - l * (.22 + q() * .22), s * l * (.72 + q() * .16)]; tri(a, b, f, q() * .4); });
      }
      for (var j = 0; j < 14; j++) { var p0 = eje(j / 14), p1 = eje((j + 1) / 14); tri([p0[0], p0[1] + .02, .05], [p0[0], p0[1] + .02, -.05], [p1[0], p1[1] + .02, 0], .8); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.computeVertexNormals(); return g;
    })();
    var hm = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x1a2608, shininess: 30, specular: 0x665522 });
    var corteza = lienzo2d(64, 128, function (g) { g.fillStyle = '#8a6542'; g.fillRect(0, 0, 64, 128); for (var y = 0; y < 128; y += 8) { g.fillStyle = '#4e3522'; g.fillRect(0, y, 64, 3); g.fillStyle = '#b58a5c'; g.fillRect(0, y + 3, 64, 2); } }, true);
    corteza.repeat.set(9, 1);
    var tronco = lam(0xffffff, { map: corteza }), coco = lam(0x5a4020), bola = new T.SphereGeometry(.24, 10, 8);
    var palmas = [];
    for (var i = 0; i < 46; i++) palmas.push([14 + (i % 2) * .6, 8 - i * 10.5, 6.5 + r() * 3.5, 100 + i]);
    for (var j = 0; j < 22; j++) palmas.push([5.8, -3 - j * 22, 5.5 + r() * 2, 200 + j]);
    var NH = 17, ih = new T.InstancedMesh(gHoja, hm, palmas.length * NH), M = new T.Matrix4(), e = new T.Euler(0, 0, 0, 'YZX'), Q = new T.Quaternion(), k0 = 0;
    ih.castShadow = true; ih.frustumCulled = false;
    palmas.forEach(function (P) {
      var x = P[0], zz = P[1], al = P[2], q = azar(P[3]), inc = (q() - .5) * 2.2;
      var c = new T.CatmullRomCurve3([V(x, 0, zz), V(x + inc * .2, al * .5, zz), V(x + inc, al, zz)]);
      var t = new T.Mesh(new T.TubeGeometry(c, 14, .26, 9), tronco); t.castShadow = true; sur.add(t);
      for (var n = 0; n < NH; n++) { var alto = n % 3; e.set(0, n / NH * 6.283 * 1 + q() * .5, [.42, .05, -.34][alto] + (q() - .5) * .25); Q.setFromEuler(e); var s = .8 + q() * .28; M.compose(V(x + inc, al + .1 - alto * .12, zz), Q, V(s, s, s)); ih.setMatrixAt(k0++, M); }
      for (var m = 0; m < 3; m++) { var cc2 = new T.Mesh(bola, coco); cc2.position.set(x + inc + Math.cos(m * 2.1) * .26, al - .25, zz + Math.sin(m * 2.1) * .26); sur.add(cc2); }
    });
    sur.add(ih);
    // sombrillas y toallas
    var cs = [0xf7f2e4, 0xf2a93c, 0x2f8f96, 0xd9543c], palo = lam(0xddd5c8);
    for (var k = 0; k < 70; k++) {
      var sx = -9 + r() * 3.6, sz = 4 - k * 5.6 - r() * 3, mc = lam(cs[(r() * 4) | 0], { side: T.DoubleSide });
      var cono = new T.Mesh(new T.ConeGeometry(1.25, .62, 24, 1, true), mc); cono.position.set(sx, 1.75, sz); cono.castShadow = true; sur.add(cono);
      caja(sur, .08, 1.8, .08, palo, sx, .9, sz);
      caja(sur, .8, .04, 1.7, lam(cs[(r() * 4) | 0]), sx + 1.2, .17, sz + .4).receiveShadow = true;
    }
    tenir(sur, US);
  })();
  var curvaS = curvaPlana(-1.1, 2, 19, .55), lineaS = Linea3D(sur, curvaS, 700, .3);

  /* ---------- pantalla partida: la división y las dos cámaras cuentan algo ----------
     0–2,2 manda el norte · 3,2–5 manda el sur · 6,6–8,4 los dos al ras de la línea · 9,8 miran el cielo */
  // [t, costura (px desde arriba), altura N, horizonte N, altura S, horizonte S, distancia detrás de la punta, semiancho]
  var TOMAS = [
    [0, 1240, 22, .43, 15, .27, 46, .48], [2.2, 1240, 19, .43, 14, .28, 43, .48], [3.3, 640, 13, .46, 17, .30, 42, .48],
    [5.0, 640, 12, .46, 15, .31, 38, .48], [6.6, 960, 3.4, .50, 3.3, .47, 17, .58], [8.3, 960, 3.2, .52, 3.1, .48, 16, .58],
    [9.7, 960, 6.5, .68, 6.5, .63, 30, .54], [11, 960, 7, .69, 7, .64, 31, .54]];
  function toma(t) {
    var i = 0; while (i < TOMAS.length - 2 && t > TOMAS[i + 1][0]) i++;
    var a = TOMAS[i], b = TOMAS[i + 1], k = sm(a[0], b[0], t);
    return a.map(function (v, j) { return lerp(v, b[j], k); });
  }
  var camN = new T.PerspectiveCamera(46, 1080 / 960, .5, 1400), camS = camN.clone();
  function encuadre(cam, vh, alto, hz, semi, x, z) {
    var tv = semi * vh / W;
    cam.fov = 2 * Math.atan(tv) * 180 / Math.PI; cam.aspect = W / vh; cam.updateProjectionMatrix();
    cam.position.set(x, alto, z); cam.lookAt(x * .8, alto - 100 * (.5 - hz) * 2 * tv, z - 100);
  }
  function partida(t) {
    var d = 14 + t * 8.4; // distancia recorrida: velocidad tranquila y pareja
    var total = curvaN.getLength(), f = d / total;
    var pn = lineaN(f), ps = lineaS(d / curvaS.getLength());
    UN.uTip.value = pn.z; US.uTip.value = ps.z;
    var k = toma(t), zn = pn.z + k[6], zs = ps.z + k[6], bajo = sm(5, 6.6, t) * (1 - sm(8.4, 9.7, t));
    var xn = .4 + Math.sin(-zn / 17) * 2.6, xs = -1.1 + Math.sin(-zs / 19) * 2;
    encuadre(camN, Math.round(k[1]), k[2], k[3], k[7], lerp(pn.x * .35 + Math.sin(t * .23) * 1.2, xn + 1.4, bajo), zn);
    encuadre(camS, H - Math.round(k[1]), k[4], k[5], k[7], lerp(ps.x * .35 + 1.2 + Math.sin(t * .23) * 1.2, xs - 1.3, bajo), zs);
    copos.forEach(function (c) { c(t, zn); });
    marU.t.value = t;
    solS.target.position.set(0, 0, zs - 45); solS.position.set(SOLS.x * 110, 40, zs - 45 + SOLS.z * 40);
    return Math.round(k[1]);
  }

  /* =============================== CAMINO INCA =============================== */
  var inca = new T.Scene();
  var SOL = V(.74, .38, -.55).normalize();
  // cielo de amanecer con dos cordilleras lejanas: el terreno nunca termina en un borde
  var cieloI = new T.Mesh(new T.SphereGeometry(900, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SOL } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: 'uniform vec3 s; varying vec3 d;' +
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
      'float fb(vec2 p){return n(p)*.55+n(p*2.1)*.28+n(p*4.7)*.17;}' +
      'void main(){ vec3 v=normalize(d); float y=v.y; float k=pow(max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(s.x,0.,s.z))),0.),3.);' +
      ' vec3 c=mix(mix(vec3(.66,.62,.70),vec3(.98,.70,.46),k), vec3(.20,.32,.56), smoothstep(.0,.3,y));' +
      ' float a=atan(v.x,-v.z); float nb=smoothstep(.5,.78,fb(vec2(a*5.,y*30.)))*smoothstep(.06,.13,y); c=mix(c,mix(vec3(.62,.52,.62),vec3(.96,.66,.46),k),nb*.6);' +
      ' float r1=.052+fb(vec2(a*7.+3.,1.))*.11-.045; float r2=.012+fb(vec2(a*11.+9.,4.))*.09-.05;' +
      ' float t1=fb(vec2(a*60.,y*140.)); c=mix(c,mix(vec3(.34,.36,.52),vec3(.56,.40,.40),k)*(.9+.2*t1),smoothstep(r1+.002,r1-.002,y));' +
      ' c=mix(c,mix(vec3(.21,.24,.36),vec3(.38,.27,.27),k)*(.85+.3*t1),smoothstep(r2+.002,r2-.002,y)); gl_FragColor=vec4(c,1.); }' }));
  cieloI.frustumCulled = false; cieloI.renderOrder = -10; inca.add(cieloI);

  // trazado: [x, z, altura]
  var CTRL = [[14, 70, 9], [2, 38, 11], [-16, 8, 16], [-8, -28, 25], [-28, -58, 37], [-20, -92, 50], [2, -112, 43], [22, -140, 30], [10, -172, 26], [28, -205, 29], [34, -238, 31], [14, -258, 28], [18, -284, 33], [2, -306, 39]];
  var camino = new T.CatmullRomCurve3(CTRL.map(function (c) { return V(c[0], c[2], c[1]); }), false, 'centripetal');
  var MUESTRA = camino.getSpacedPoints(420);
  var LARGO = camino.getLength();
  var MP = { x: -12, z: -372, h: 25 };
  function altura(x, z) {
    var rx = Math.sin(z / 62) * 26 - 46;          // valle del Urubamba, a la izquierda del camino
    var dr = Math.abs(x - rx);
    var q = fbm(x * .021 + 3, z * .021 + 7, 5), q2 = fbm(x * .012 + 20, z * .012, 4);
    var cresta = 1 - Math.abs(fbm(x * .035, z * .035, 4) * 2 - 1);
    var h = 6 + Math.pow(cl(dr / 90), 1.15) * (18 + q2 * 92) + q * 26 - 12 + cresta * cresta * 15 * cl(dr / 45) + (fbm(x * .13, z * .13, 3) - .5) * 4.5 + (1 - Math.abs(ruido(x * .19, z * .08) * 2 - 1)) * 5 * cl(dr / 40);
    h = lerp(2, h, sm(3, 24, dr));
    // corredor del camino: la línea siempre a la vista
    var best = 1e9, hy = 0;
    for (var i = 0; i < MUESTRA.length; i += 3) { var p = MUESTRA[i], dx = x - p.x, dz = z - p.z, d = dx * dx + dz * dz; if (d < best) { best = d; hy = p.y; } }
    var d0 = Math.sqrt(best);
    if (d0 < 90) { var techo = hy + Math.max(0, d0 - 14) * .85; if (h > techo) h = lerp(techo, h, sm(55, 90, d0)); }
    h = lerp(hy - .9, h, sm(2.5, 17, d0));
    // Machu Picchu: meseta, andenes que bajan en escalones y el Huayna Picchu detrás
    var mx = x - MP.x, mz = z - MP.z, dm = Math.sqrt(mx * mx * .8 + mz * mz);
    var foso = MP.h - 17 + (fbm(x * .06, z * .06, 3) - .5) * 8;
    h = lerp(h, Math.min(h, foso), (1 - sm(36, 66, dm)) * sm(5, 16, d0));
    if (dm < 38) {
      var k = Math.max(0, (dm - 19) / 3), fl = Math.floor(k), tier = MP.h - 2.1 * (fl + sm(.0, .3, k - fl));
      if (dm < 19) tier = MP.h + (fbm(x * .2, z * .2, 2) - .5) * .4;
      h = lerp(tier, h, sm(31, 38, dm));
    }
    function pico(cx, cz, rad, alto, sx, sz) {
      var ax = x - cx, az = z - cz, de = Math.sqrt(ax * ax * sx + az * az * sz); if (de >= rad) return;
      var s = 1 - de / rad, f = s < .72 ? s : .72 + (s - .72) * .5;
      var surco = 1 - Math.abs(ruido(x * .42 + ruido(z * .1, 2) * 2, z * .13) * 2 - 1);
      h = Math.max(h, MP.h - 16 + alto * Math.pow(f / .86, 1.12) * (.86 + fbm(x * .11, z * .11, 4) * .24) + surco * 5.5 * cl(s * 3));
    }
    pico(-13, -430, 40, 74, 1.3, 1);
    pico(-4, -424, 20, 52, 1.6, 1);
    pico(-31, -408, 15, 40, 1.3, 1);
    pico(19, -424, 26, 50, 1.1, 1);
    // andenes de piedra junto al camino
    function anden(cx, cz, rad, paso) { var ax = x - cx, az = z - cz, a = 1 - sm(rad * .65, rad, Math.sqrt(ax * ax + az * az)); if (a > 0) { var k2 = h / paso, f2 = Math.floor(k2); var e = (f2 + sm(.72, 1, k2 - f2)) * paso; h = lerp(h, e, a * sm(2.6, 6, d0)); } }
    anden(46, -232, 30, 2.1); anden(-30, 6, 26, 2.2);
    return h;
  }
  var NX = 360, NZ = 620, X0 = -210, X1 = 210, Z0 = -560, Z1 = 150, NV = (NX + 1) * (NZ + 1), GH = new Float32Array(NV), GS = new Float32Array(NV), GA = new Float32Array(NV);
  (function () { for (var j = 0; j <= NZ; j++) for (var i = 0; i <= NX; i++) GH[j * (NX + 1) + i] = altura(X0 + (X1 - X0) * i / NX, Z0 + (Z1 - Z0) * j / NZ); })();
  function bili(G, x, z) {
    var u = cl((x - X0) / (X1 - X0)) * NX, v = cl((z - Z0) / (Z1 - Z0)) * NZ, i = Math.min(NX - 1, u | 0), j = Math.min(NZ - 1, v | 0), a = u - i, b = v - j, k = j * (NX + 1) + i;
    return lerp(lerp(G[k], G[k + 1], a), lerp(G[k + NX + 1], G[k + NX + 2], a), b);
  }
  function alt(x, z) { return bili(GH, x, z); }
  (function () { // sombra proyectada del amanecer, calculada una vez
    for (var j = 0; j <= NZ; j++) for (var i = 0; i <= NX; i++) {
      var k = j * (NX + 1) + i, x = X0 + (X1 - X0) * i / NX, z = Z0 + (Z1 - Z0) * j / NZ, y = GH[k] + .6, s = 1;
      for (var d = 2; d < 120; d += 1.5 + d * .06) { var dy = y + SOL.y * d - alt(x + SOL.x * d, z + SOL.z * d); if (dy < 1.6) { s = Math.min(s, cl(dy / 1.6 + .1)); if (s <= .05) break; } }
      if (Math.hypot(x - MP.x, z - MP.z) < 40) s = Math.max(s, .92);
      GS[k] = s; GA[k] = 1;
    }
  })();
  // distancia al camino y fracción recorrida: con eso la línea tiñe de rojo lo que tiene cerca
  function cerca(x, z) {
    var best = 900, u = 0;
    for (var i = 0; i < MUESTRA.length; i++) { var p = MUESTRA[i], dz = z - p.z; if (dz > 30 || dz < -30) continue; var dx = x - p.x, d = dx * dx + dz * dz; if (d < best) { best = d; u = i / 420; } }
    return [Math.sqrt(best), u];
  }
  var luzT = { uSol: { value: SOL }, uT: { value: 0 }, uF: { value: 0 } };
  var GLSL = 'uniform vec3 uSol; uniform float uF;' +
    'float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
    'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
    'vec3 rojo(vec3 c, vec2 cm){ float hecho=smoothstep(cm.y-.012,cm.y+.004,uF); float d=cm.x; float g=(exp(-d*d*.3)*.38+exp(-d*d*.045)*.12)*hecho; return c*(1.-g*vec3(0.,.55,.62))+vec3(.78,.05,.008)*g; }' +
    'vec3 sol(vec3 N, float so){ return vec3(2.15,1.42,.76)*max(dot(N,uSol),0.)*so+vec3(.38,.47,.68)*(.6+.4*N.y)+vec3(.16,.09,.05)*max(-N.x,0.)+vec3(.42,.31,.19)*max(N.z,0.)*(.4+.6*so); }';
  var terreno;
  function armarTerreno() {
    var g = new T.PlaneGeometry(X1 - X0, Z1 - Z0, NX, NZ); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    var p = g.attributes.position, cm = new Float32Array(p.count * 2);
    for (var i = 0; i < p.count; i++) { p.setY(i, GH[i]); var c = cerca(p.getX(i), p.getZ(i)); cm[i * 2] = c[0]; cm[i * 2 + 1] = c[1]; }
    g.setAttribute('sombra', new T.BufferAttribute(GS, 1)); g.setAttribute('ao', new T.BufferAttribute(GA, 1)); g.setAttribute('cm', new T.BufferAttribute(cm, 2)); g.computeVertexNormals();
    var mat = new T.ShaderMaterial({ uniforms: luzT,
      vertexShader: 'attribute float sombra, ao; attribute vec2 cm; varying vec3 w; varying vec3 n; varying float so, oc; varying vec2 vc; void main(){ w=position; n=normal; so=sombra; oc=ao; vc=cm; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: GLSL + 'varying vec3 w; varying vec3 n; varying float so, oc; varying vec2 vc;' +
        'float relieve(vec3 p){ return n3(p*vec3(.55,.2,.55))*.5+n3(p*1.5)*.32+n3(p*4.2)*.18; }' +
        'void main(){ vec3 N=normalize(n); float e=.22; float r0=relieve(w); vec3 gr=vec3(relieve(w+vec3(e,0.,0.))-r0, relieve(w+vec3(0.,e,0.))-r0, relieve(w+vec3(0.,0.,e))-r0)/e;' +
        ' float m=n3(w*.09)*.65+n3(w*.23)*.35; float lejos=smoothstep(45.,130.,length(cameraPosition-w)); float fino=mix(n3(w*1.9)*.6+n3(w*5.3)*.4,.5,lejos);' +
        ' float ve=smoothstep(.56,.76,N.y+(n3(w*.7)-.5)*.34); vec3 Nb=normalize(N-(gr-N*dot(gr,N))*mix(2.1,1.0,ve)*(1.-.72*lejos));' +
        ' float estria=n3(vec3(w.x*1.1,w.y*.12,w.z*1.1)); float veta=n3(vec3(w.x*.1,w.y*.85,w.z*.1));' +
        ' vec3 roca=mix(vec3(.17,.13,.11),vec3(.60,.47,.34),r0*.55+estria*.35+veta*.25-.08); roca=mix(roca,vec3(.12,.17,.07),smoothstep(.5,.78,n3(w*.17+4.)*.55+n3(w*.8)*.45)*.5);' +
        ' vec3 pasto=mix(vec3(.06,.12,.035),vec3(.30,.36,.10),m*1.5-.28); pasto=mix(pasto,vec3(.55,.42,.16),smoothstep(.55,.78,n3(w*.06+9.))); pasto*=.66+.68*fino;' +
        ' vec3 c=mix(roca,pasto,ve);' +
        ' float tierra=1.-smoothstep(1.3,3.2,vc.x+(n3(w*1.3)-.5)*1.8); c=mix(c,mix(vec3(.22,.15,.09),vec3(.48,.36,.22),n3(w*3.)),tierra*.8);' +
        ' c=mix(c,vec3(.84,.86,.92),smoothstep(76.,90.,w.y+(r0-.5)*26.)*smoothstep(.55,.8,N.y));' +
        ' c*=sol(Nb,so)*oc; gl_FragColor=vec4(rojo(c,vc),1.); }' });
    var m = new T.Mesh(g, mat); m.frustumCulled = false; inca.add(m); terreno = m;
  }

  /* ---------- piedra: sillares sueltos fundidos en una sola malla ---------- */
  function plantilla(seg, redondeo) {
    var g = new T.BoxGeometry(1, 1, 1, seg, seg, seg).toNonIndexed(), p = g.attributes.position, nn = g.attributes.normal;
    if (redondeo) for (var i = 0; i < p.count; i++) {
      var v = [p.getX(i), p.getY(i), p.getZ(i)], c = [0, 0, 0];
      for (var a = 0; a < 3; a++) { if (Math.abs(v[a]) < .49 && Math.abs(v[a]) > .01) v[a] = Math.sign(v[a]) * (.5 - redondeo); c[a] = Math.max(-.5 + redondeo, Math.min(.5 - redondeo, v[a])); }
      var d = V(v[0] - c[0], v[1] - c[1], v[2] - c[2]).normalize();
      p.setXYZ(i, c[0] + d.x * redondeo, c[1] + d.y * redondeo, c[2] + d.z * redondeo); nn.setXYZ(i, d.x, d.y, d.z);
    }
    return g;
  }
  var P_FINA = plantilla(3, .13), P_SIMPLE = plantilla(1, 0), P_ROCA = plantilla(4, .46);
  function cercaLocal(x, z, u) { var j0 = Math.round(u * 420), best = 900, bu = u; for (var j = Math.max(0, j0 - 14); j <= Math.min(420, j0 + 14); j++) { var p = MUESTRA[j], dx = x - p.x, dz = z - p.z, d = dx * dx + dz * dz; if (d < best) { best = d; bu = j / 420; } } return [Math.sqrt(best), bu]; }
  function Obra() {
    var pos = [], nor = [], tin = [], cm = [], so = [];
    var q = azar(314), M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), N3 = new T.Matrix3(), a = new T.Vector3(), b = new T.Vector3();
    return {
      piedra: function (x, y, z, w, h, d, ry, tono, fina, jit) {
        var g = jit >= .45 ? P_ROCA : fina ? P_FINA : P_SIMPLE, p = g.attributes.position, n = g.attributes.normal;
        jit = jit == null ? .14 : jit;
        var J = {}; E.set((q() - .5) * jit * .4, ry || 0, (q() - .5) * jit * .4); Q.setFromEuler(E); M.compose(V(x, y, z), Q, V(w, h, d)); N3.getNormalMatrix(M);
        var cc = cerca(x, z), s = Math.max(this.luzMin || .35, bili(GS, x, z)); cc[0] += Math.max(0, y - MUESTRA[Math.round(cc[1] * 420)].y - 1) * 4, k = .82 + q() * .34, t = col(tono || '#a8977c');
        for (var i = 0; i < p.count; i++) {
          var vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), key = (vx > 0 ? 1 : 0) + (vy > 0 ? 2 : 0) + (vz > 0 ? 4 : 0);
          var j = J[key] || (J[key] = [(q() - .5) * jit, (q() - .5) * jit, (q() - .5) * jit]);
          a.set(vx + j[0], vy + j[1], vz + j[2]).applyMatrix4(M); b.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(N3).normalize();
          pos.push(a.x, a.y, a.z); nor.push(b.x, b.y, b.z); tin.push(t.r * k, t.g * k, t.b * k); var cv2 = cc[0] < 8 ? cercaLocal(a.x, a.z, cc[1]) : cc; cm.push(cv2[0], cv2[1]); so.push(s);
        }
      },
      // muro de hiladas entre dos puntos; base y corona pueden variar a lo largo
      muro: function (x0, z0, x1, z1, base, corona, esp, hil, largo, tono, fina) {
        var L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), y0 = 1e9, y1 = -1e9, i;
        var fb = typeof base === 'function' ? base : function () { return base; }, fc = typeof corona === 'function' ? corona : function () { return corona; };
        for (i = 0; i <= 8; i++) { y0 = Math.min(y0, fb(i / 8)); y1 = Math.max(y1, fc(i / 8)); }
        for (var y = y0, f = 0; y < y1; y += hil, f++) {
          var s = -(f % 2) * largo * .5;
          while (s < L) {
            var an = largo * (.7 + q() * .6), s0 = Math.max(0, s), s1 = Math.min(L, s + an); s += an;
            if (s1 - s0 < .12) continue;
            var u = (s0 + s1) / 2 / L; if (y + hil * .4 > fc(u) || y + hil < fb(u)) continue;
            this.piedra(lerp(x0, x1, u), y + hil / 2, lerp(z0, z1, u), (s1 - s0) * .97, hil * .95, esp * (.9 + q() * .2), ry, tono, fina);
          }
        }
      },
      malla: function (musgo) {
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
        g.setAttribute('tinte', new T.Float32BufferAttribute(tin, 3)); g.setAttribute('cm', new T.Float32BufferAttribute(cm, 2)); g.setAttribute('sombra', new T.Float32BufferAttribute(so, 1));
        var mat = new T.ShaderMaterial({ uniforms: luzT,
          vertexShader: 'attribute float sombra; attribute vec2 cm; attribute vec3 tinte; varying vec3 w; varying vec3 n; varying vec3 ti; varying float so; varying vec2 vc; void main(){ w=position; n=normal; so=sombra; ti=tinte; vc=cm; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
          fragmentShader: GLSL + 'varying vec3 w; varying vec3 n; varying vec3 ti; varying float so; varying vec2 vc;' +
            'float relieve(vec3 p){ return n3(p*2.3)*.6+n3(p*6.5)*.4; }' +
            'void main(){ vec3 N=normalize(n); float e=.08; float r0=relieve(w); vec3 gr=vec3(relieve(w+vec3(e,0.,0.))-r0, relieve(w+vec3(0.,e,0.))-r0, relieve(w+vec3(0.,0.,e))-r0)/e;' +
            ' vec3 Nb=normalize(N-(gr-N*dot(gr,N))*.34); vec3 c=ti*(.66+.62*r0); c=mix(c,vec3(.62,.6,.52),smoothstep(.66,.8,n3(w*4.+7.))*.45);' +
            ' float mu=smoothstep(.5,.68,n3(w*1.35+3.)*.7+n3(w*4.1)*.3+N.y*' + (musgo || '.1') + '); c=mix(c,mix(vec3(.09,.17,.035),vec3(.28,.35,.07),n3(w*7.)),mu*.9);' +
            ' c*=sol(Nb,so); gl_FragColor=vec4(rojo(c,vc),1.); }' });
        var m = new T.Mesh(g, mat); m.frustumCulled = false; inca.add(m); return m;
      }
    };
  }

  /* ---------- follaje: ramilletes de hojas con textura y transparencia ---------- */
  function hojas(seed, n, largo, ancho, tonos, flores) {
    return lienzo2d(256, 256, function (g) {
      var q = azar(seed);
      g.strokeStyle = '#4a3a24'; g.lineWidth = 3;
      for (var r = 0; r < 9; r++) { var a0 = q() * 6.28; g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(128 + Math.cos(a0 + .4) * 50, 128 + Math.sin(a0 + .4) * 50, 128 + Math.cos(a0) * 96, 128 + Math.sin(a0) * 96); g.stroke(); }
      for (var i = 0; i < n; i++) {
        var a = q() * 6.28, d = Math.sqrt(q()) * (122 - largo), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, ang = a + (q() - .5) * 1.8, l = largo * (.7 + q() * .6);
        g.save(); g.translate(x, y); g.rotate(ang);
        g.fillStyle = tonos[(q() * tonos.length) | 0]; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -ancho, l, 0); g.quadraticCurveTo(0, ancho, -l, 0); g.fill();
        g.strokeStyle = 'rgba(225,240,170,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * .85, 0); g.stroke();
        g.restore();
      }
      if (flores) for (var f = 0; f < 46; f++) { var a2 = q() * 6.28, d2 = Math.sqrt(q()) * 95; g.fillStyle = flores[(q() * flores.length) | 0]; for (var k = 0; k < 5; k++) { g.beginPath(); g.arc(128 + Math.cos(a2) * d2 + Math.cos(k * 1.256) * 5, 128 + Math.sin(a2) * d2 + Math.sin(k * 1.256) * 5, 4.2, 0, 6.3); g.fill(); } }
    });
  }
  function pajonal(seed) {
    return lienzo2d(256, 256, function (g) {
      var q = azar(seed), t = ['#c9a84e', '#dcc270', '#9c8a38', '#7d8a34', '#e9d690'];
      g.lineCap = 'round';
      for (var i = 0; i < 150; i++) { var x0 = 128 + (q() - .5) * 60, x1 = 128 + (q() - .5) * 240, y1 = 14 + q() * 150 + Math.abs(x1 - 128) * .5; g.strokeStyle = t[(q() * t.length) | 0]; g.lineWidth = 1.6 + q() * 2.6; g.beginPath(); g.moveTo(x0, 256); g.quadraticCurveTo(lerp(x0, x1, .35), y1 - 20, x1, y1 + q() * 40); g.stroke(); }
    });
  }
  // copa: tarjetas chicas repartidas en un elipsoide, con normales hacia afuera (volumen y luz)
  function copaGeo(seed, n, rx, ry, cy, tam) {
    var q = azar(seed), pos = [], uv = [], nor = [], E = new T.Euler(), a = new T.Vector3();
    var UV = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (var i = 0; i < n; i++) {
      var th = q() * 6.283, ph = Math.acos(1 - q() * 1.6), rr = .45 + q() * .55;
      var cx = Math.sin(ph) * Math.cos(th) * rx * rr, y = cy + Math.cos(ph) * ry * rr, cz = Math.sin(ph) * Math.sin(th) * rx * rr;
      E.set(-1.1 + (q() - .5) * 1.5, q() * 6.283, (q() - .5) * .9, 'YXZ'); var s = tam * (.75 + q() * .5);
      var N = V(cx / rx, (y - cy) / ry + .45, cz / rx).normalize();
      UV.forEach(function (u) { a.set((u[0] - .5) * s, (u[1] - .5) * s, 0).applyEuler(E); pos.push(cx + a.x, y + a.y, cz + a.z); uv.push(u[0], u[1]); nor.push(N.x, N.y, N.z); });
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }
  function mataGeo() {
    var pos = [], uv = [], nor = [], UV = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (var k = 0; k < 4; k++) { var a = k * .785 + .3, c = Math.cos(a), s = Math.sin(a), inc = (k % 2 ? .28 : -.28);
      UV.forEach(function (u) { var x = (u[0] - .5) * 2.1, y = u[1] * 1.25; pos.push(x * c - s * inc * y, y, x * s + c * inc * y); uv.push(u[0], u[1]); var n = V(x * c * .5, 1, x * s * .5).normalize(); nor.push(n.x, n.y, n.z); }); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }
  function follajeMat(tex, alto) {
    return new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uSol: luzT.uSol, uF: luzT.uF, m: { value: tex }, alto: { value: alto } },
      vertexShader: 'attribute vec3 tinte; attribute vec2 cm; attribute float sombra; uniform float alto; varying vec3 n; varying vec3 ti; varying vec3 w; varying vec2 vu; varying vec2 vc; varying float so, hv; void main(){ vu=uv; ti=tinte; vc=cm; so=sombra; hv=clamp(position.y/alto,0.,1.); n=normalize(mat3(instanceMatrix)*normal); vec4 p=instanceMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: GLSL + 'uniform sampler2D m; varying vec3 n; varying vec3 ti; varying vec3 w; varying vec2 vu; varying vec2 vc; varying float so, hv;' +
        'void main(){ vec4 t=texture2D(m,vu); if(t.a<.36) discard; vec3 N=normalize(n); vec3 c=t.rgb*ti; float tras=pow(max(dot(normalize(w-cameraPosition),uSol),0.),3.);' +
        ' vec3 luz=sol(N,so)*(.5+.75*hv)+vec3(1.3,.9,.25)*tras*so*.8+vec3(.1,.1,.06); c*=luz; gl_FragColor=vec4(rojo(c,vc),1.); }' });
  }
  function sembrar(geo, mat, lista) {
    var g = geo.clone(), n = lista.length, ti = new Float32Array(n * 3), cm = new Float32Array(n * 2), so = new Float32Array(n);
    var im = new T.InstancedMesh(g, mat, n), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    lista.forEach(function (p, i) {
      E.set(0, p.giro, 0); Q.setFromEuler(E); M.compose(V(p.x, p.y, p.z), Q, V(p.s, p.s * p.sy, p.s)); im.setMatrixAt(i, M);
      ti.set([p.t.r, p.t.g, p.t.b], i * 3); cm.set(cerca(p.x, p.z), i * 2); so[i] = Math.max(.25, bili(GS, p.x, p.z));
    });
    g.setAttribute('tinte', new T.InstancedBufferAttribute(ti, 3)); g.setAttribute('cm', new T.InstancedBufferAttribute(cm, 2)); g.setAttribute('sombra', new T.InstancedBufferAttribute(so, 1));
    im.frustumCulled = false; inca.add(im); return im;
  }
  function sombraContacto(x, z, rad, fuerza) { // oscurece el suelo bajo cada planta
    var y0 = alt(x, z); fuerza *= 1 - .9 * sm(.7, 1.8, Math.abs(alt(x + 1.2, z) - y0) + Math.abs(alt(x, z + 1.2) - y0));
    var dx = (X1 - X0) / NX, dz = (Z1 - Z0) / NZ, i0 = Math.round((x - X0) / dx), j0 = Math.round((z - Z0) / dz), ri = Math.ceil(rad / dx);
    for (var j = j0 - ri; j <= j0 + ri; j++) for (var i = i0 - ri; i <= i0 + ri; i++) {
      if (i < 0 || j < 0 || i > NX || j > NZ) continue;
      var d = Math.hypot(X0 + i * dx - x, Z0 + j * dz - z) / rad; if (d >= 1) continue;
      var k = j * (NX + 1) + i; GA[k] = Math.max(.34, GA[k] * (1 - fuerza * (1 - d * d)));
    }
  }
  (function () {
    var r = azar(61);
    var L = [[], [], [], [], []]; // ichu, arbusto, árbol, queñual, mata florida
    var troncos = [];
    function enCiudad(x, z) { var mx = x - MP.x, mz = z - MP.z; return Math.sqrt(mx * mx * .8 + mz * mz) < 33; }
    function pend(x, z, y) { return Math.abs(alt(x + 1.2, z) - y) + Math.abs(alt(x, z + 1.2) - y); }
    function poner(tipo, x, y, z, s, sy, tonos) { L[tipo].push({ x: x, y: y, z: z, s: s, sy: sy, giro: r() * 6.28, t: col(tonos[(r() * tonos.length) | 0]) }); }
    var VERDES = ['#ffffff', '#d6f0b0', '#f2ffc8', '#b8d8a0', '#fff0c0'];
    // pajonal de ichu y matas pegados al camino
    for (var i = 0; i < 17000; i++) {
      var u = r(), p = camino.getPointAt(u), tg = camino.getTangentAt(u), lado = r() < .5 ? -1 : 1, d = 1.9 + r() * r() * 15;
      var x = p.x + tg.z * lado * d + (r() - .5), z = p.z - tg.x * lado * d + (r() - .5), y = alt(x, z);
      if (cerca(x, z)[0] < 1.85 || enCiudad(x, z) || pend(x, z, y) > 3) continue;
      var k = r();
      if (k < .72) poner(0, x, y - .08, z, .3 + r() * .5, .8 + r() * .6, ['#ffffff', '#fff2c8', '#e6f0c0']);
      else if (d > 3.4) { var s = .45 + r() * .7; poner(k < .97 ? 1 : 4, x, y - .1, z, s, 1, VERDES); sombraContacto(x, z, s * 1.7, .42); }
    }
    // monte en las laderas, en manchones de varias especies
    for (var t = 0, n = 0; t < 260000 && n < 19000; t++) {
      var x2 = -120 + r() * 240, z2 = -470 + r() * 570, y2 = alt(x2, z2), pe = pend(x2, z2, y2);
      if (y2 < 4 || y2 > 62 || pe > 2.6 || enCiudad(x2, z2)) continue;
      var f = fbm(x2 * .06, z2 * .06, 3), c = cerca(x2, z2)[0]; if (c < 3.2) continue;
      if (f < .45) { if (r() < .22) { poner(0, x2, y2 - .1, z2, .6 + r() * .7, 1, ['#ffffff', '#f4e6b0']); n++; } continue; }
      var e = fbm(x2 * .025 + 40, z2 * .025, 2), k2 = r();
      if (c > 7 && pe < 1.8 && k2 < .2) {
        var tipo = e > .5 ? 2 : 3, s2 = .7 + r() * r() * 1.1;
        poner(tipo, x2, y2 - .15, z2, s2, .85 + r() * .4, VERDES); troncos.push([x2, y2, z2, s2, tipo]); sombraContacto(x2 - SOL.x * s2 * .8, z2 - SOL.z * s2 * .8, s2 * 2.7, .55);
      } else { var s3 = .55 + r() * r() * 1.2; poner(r() < .96 ? 1 : 4, x2, y2 - .15, z2, s3, .8 + r() * .5, VERDES); sombraContacto(x2, z2, s3 * 1.7, .4); }
      n++;
    }
    for (var h9 = 0, n9 = 0; h9 < 60000 && n9 < 2200; h9++) { var xh = -48 + r() * 84, zh = -450 + r() * 56, yh = alt(xh, zh); if (yh < MP.h + 4 || enCiudad(xh, zh) || fbm(xh * .11 + 5, (zh + yh) * .11, 3) < .47) continue; poner(r() < .8 ? 1 : 0, xh, yh - .25, zh, .5 + r() * .9, .8 + r() * .4, ['#ffffff', '#d6f0b0', '#b8d8a0']); n9++; }
    sembrar(mataGeo(), follajeMat(pajonal(5), 1.2), L[0]);
    sembrar(copaGeo(11, 16, 1.05, .8, .55, .95), follajeMat(hojas(1, 190, 13, 6.5, ['#2f5a1c', '#47772a', '#6b962f', '#3b6a24', '#85a83c']), 1.4), L[1]);
    sembrar(copaGeo(12, 46, 1.55, 1.35, 2.75, 1.25), follajeMat(hojas(2, 110, 21, 11, ['#28501a', '#3f6c22', '#5b8a2c', '#76992f']), 3.9), L[2]);
    sembrar(copaGeo(13, 40, 1.25, 1.5, 2.6, 1.05), follajeMat(hojas(3, 300, 9, 4.5, ['#4f6e3a', '#72903f', '#98a84a', '#3e5c2e', '#b09a3e']), 3.9), L[3]);
    sembrar(copaGeo(14, 14, .9, .65, .45, .85), follajeMat(hojas(4, 130, 14, 6, ['#38621f', '#527c2a', '#6e9430'], ['#ffcf2e', '#ff8a1e', '#f4e04a']), 1.1), L[4]);
    // troncos
    var tg2 = new T.CylinderGeometry(.08, .19, 2.6, 12, 8); tg2.translate(0, 1.3, 0);
    var tn = tg2.attributes.normal, tpo = tg2.attributes.position, tc = new Float32Array(tn.count * 3);
    for (var q9 = 0; q9 < tn.count; q9++) { var lz = .28 + 1.1 * Math.max(0, tn.getX(q9) * SOL.x + tn.getZ(q9) * SOL.z), vt = .65 + .7 * ruido(Math.atan2(tn.getZ(q9), tn.getX(q9)) * 4, tpo.getY(q9) * 3); tc[q9 * 3] = tc[q9 * 3 + 1] = tc[q9 * 3 + 2] = lz * vt; }
    tg2.setAttribute('color', new T.BufferAttribute(tc, 3));
    var it = new T.InstancedMesh(tg2, new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }), troncos.length), M = new T.Matrix4(), Q = new T.Quaternion();
    troncos.forEach(function (p, i) { M.compose(V(p[0], p[1] - .2, p[2]), Q, V(p[3], p[3], p[3])); it.setMatrixAt(i, M); it.setColorAt(i, col(p[4] === 3 ? '#432b1e' : '#302619')); });
    inca.add(it);
  })();

  /* ---------- camino de lajas, Machu Picchu e Inti Punku ---------- */
  (function () {
    var r = azar(64);
    var via = Obra();
    for (var j = 0; j < 640; j++) {
      var u = j / 640, c = camino.getPointAt(u), tg = camino.getTangentAt(u), ry = Math.atan2(tg.x, tg.z), px = tg.z, pz = -tg.x;
      var cortes = r() < .5 ? [-.85, .05, .85] : [-.85, -.2, .85];
      for (var k = 0; k < 2; k++) { var a = cortes[k], b = cortes[k + 1], m = (a + b) / 2; via.piedra(c.x + px * m, c.y - .66 + r() * .08, c.z + pz * m, (b - a) * .95, .42, .5 + r() * .12, ry + (r() - .5) * .18, r() < .5 ? '#a3937a' : '#8f8069', true, .2); }
      if (j % 2 === 0) [-1.22, 1.22].forEach(function (o) { via.piedra(c.x + px * o, c.y - .55, c.z + pz * o, .5 + r() * .3, .35 + r() * .3, .7 + r() * .4, ry + (r() - .5) * .6, '#7d705c', true, .3); });
    }
    // peñascos sueltos en las laderas y en la orilla del río
    for (var p = 0; p < 1500; p++) {
      var z = 90 - r() * 540, orilla = p % 3 === 0, rx = Math.sin(z / 62) * 26 - 46 + Math.sin(z / 11) * 2;
      var x = orilla ? rx + (r() < .5 ? -1 : 1) * (4 + r() * 2.5) : -90 + r() * 180, y = alt(x, z); if (cerca(x, z)[0] < 4 || Math.hypot(x - MP.x, z - MP.z) < 36) continue;
      if (!orilla && Math.abs(alt(x + 1.5, z) - y) + Math.abs(alt(x, z + 1.5) - y) > 1.8) continue;
      var s = .4 + r() * r() * 2.4; via.piedra(x, orilla ? 2.6 : y + s * .1, z, s * (1 + r()), s * .7, s, r() * 6, '#8d7f6a', true, .5);
    }
    via.malla('.08');

    // ----- la ciudadela -----
    var mp = Obra(), verde = [];
    var X = MP.x, Z = MP.z, H = MP.h;
    function W(x0, z0, x1, z1, b, c, esp, hil, largo, tono) { mp.muro(X + x0, Z + z0, X + x1, Z + z1, H + b, H + c, esp || .5, hil || .42, largo || .85, tono || '#e6d3ac', false); }
    // andenes: un muro de sillares en cada escalón de la meseta
    for (var tier = 0; tier < 4; tier++) {
      var rad = 19.35 + tier * 3, pasos = Math.round(rad * 6.283 / 3.2);
      for (var i = 0; i < pasos; i++) {
        var a0 = i / pasos * 6.2832, a1 = (i + 1.02) / pasos * 6.2832;
        mp.muro(X + Math.cos(a0) * rad * 1.118, Z + Math.sin(a0) * rad, X + Math.cos(a1) * rad * 1.118, Z + Math.sin(a1) * rad, H - 2.1 * (tier + 1) - .25, H - 2.1 * tier + .28, .6, .46, 1.05, tier % 2 ? '#c2b08c' : '#d8c49c', false);
      }
    }
    // casa de piedra: muros de alturas distintas, vano, y hastiales en los dos extremos
    function casa(x, z, w, d, h, giro, hastial, base) {
      base = base || 0;
      var c = Math.cos(giro), s = Math.sin(giro);
      function P(u, v) { return [x + u * c - v * s, z + u * s + v * c]; }
      function lado(u0, v0, u1, v1, alto) { var a = P(u0, v0), b = P(u1, v1); W(a[0], a[1], b[0], b[1], base - .3, base + alto, .42, .38, .72, ['#ecd9b2', '#d9c6a0', '#f2e2bd', '#cbb893'][(r() * 4) | 0]); }
      var w2 = w / 2, d2 = d / 2;
      lado(-w2, -d2, w2, -d2, h); lado(-w2, d2, -w * .1, d2, h * .9); lado(w * .14, d2, w2, d2, h * .9);
      [-w2, w2].forEach(function (u) {
        lado(u, -d2, u, d2, h);
        if (hastial) for (var k = 1; k <= 4; k++) { var f = 1 - k / 4.6; lado(u, -d2 * f, u, d2 * f, h + k * .38); }
      });
    }
    function cesped(pts, y, tono) {
      var s = new T.Shape(); pts.forEach(function (p, i) { if (i) s.lineTo(p[0], -p[1]); else s.moveTo(p[0], -p[1]); });
      var g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
      var m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: luzT, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
        fragmentShader: GLSL + 'varying vec3 w; void main(){ float a=n3(w*.5)*.55+n3(w*2.6)*.45; vec3 c=mix(vec3(.14,.24,.06),vec3(.48,.52,.16),a*1.35-.18); c=mix(c,vec3(.52,.4,.22),smoothstep(.6,.76,n3(w*.28+5.))*.8); gl_FragColor=vec4(c*sol(vec3(0.,1.,0.),.85)*' + (tono || '1.') + ',1.); }' }));
      m.position.set(X, H + y, Z); inca.add(m);
    }
    // plaza irregular, hundida entre los dos barrios
    var PLAZA = [[-4.6, -12.5], [1.5, -13.5], [4.4, -8], [3.4, -1], [5.6, 5], [4.6, 10.5], [-1.2, 11], [-3.2, 4], [-6, -2], [-5.2, -8]];
    cesped(PLAZA, .42);
    PLAZA.forEach(function (p, i) { var n = PLAZA[(i + 1) % PLAZA.length]; W(p[0], p[1], n[0], n[1], -.2, .9 + (i % 3) * .28, .55, .4, .8, '#ecd8ae'); });
    W(-5, 2, 4, 1.4, 0, .75); W(-3, -6.5, 3.8, -7, 0, .65);
    // Intihuatana: pirámide escalonada a la izquierda
    for (var n = 0; n < 7; n++) {
      var wx = 8.6 - n * 1.05, wz = 9.6 - n * 1.15, cx = -12.2, cz = -4.6, yb = n * .86;
      [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(function (e) { W(cx + e[0] * wx / 2, cz + e[1] * wz / 2, cx + e[2] * wx / 2, cz + e[3] * wz / 2, yb - .2, yb + .9, .55, .43, .75, n % 2 ? '#ebd7ae' : '#d6c19a'); });
      cesped([[cx - wx / 2, cz - wz / 2], [cx + wx / 2, cz - wz / 2], [cx + wx / 2, cz + wz / 2], [cx - wx / 2, cz + wz / 2]], yb + .86, '.9');
    }
    casa(-12.2, -4.8, 1.6, 1.4, 1.3, 0, false, 6.05);
    // barrio oriental: hileras de casas sobre terrazas que suben
    [[7.6, .0], [11.4, 1.1], [15.0, 2.2]].forEach(function (f, i) {
      W(f[0] - 1.9, -12.5 + i, f[0] - 1.9, 9.5 - i * 1.6, -.3, f[1] + .2, .7, .45, 1);
      cesped([[f[0] - 1.9, -12.5 + i], [f[0] + 2, -12.5 + i], [f[0] + 2, 9.5 - i * 1.6], [f[0] - 1.9, 9.5 - i * 1.6]], f[1] + .12, '.8');
      for (var z = -11 + i * 1.2; z < 8 - i * 1.6; z += 3.6 + r() * .9) casa(f[0] + (r() - .5) * .4, z, 3 + r() * .5, 2.5 + r() * .9, 1.3 + r() * 1.3, (r() - .5) * .08, r() < .62, f[1]);
    });
    // barrio de delante a la izquierda: recintos sin techo, muy juntos
    [[-14, 6.2, 3.6, 3, 1.9], [-10, 6.6, 3.4, 3.6, 1.4], [-6.4, 6.8, 2.8, 3, 2.1], [-13.2, 10.4, 3, 3.2, 1.2], [-9.4, 11, 3.8, 2.8, 1.8], [-4.8, 11.6, 3.2, 2.6, 1.25], [-16, 2.4, 2.6, 2.6, 1.5], [1, 13.6, 3.6, 2.4, 1.4], [6, 12.8, 3, 2.8, 1.9]].forEach(function (c, i) { casa(c[0], c[1], c[2], c[3], c[4], (r() - .5) * .2, i % 3 === 0); });
    // fondo, al pie del Huayna: casas altas con hastiales
    [[-10, -13], [-6, -15.4], [-1.5, -16.2], [3.4, -15.6], [-13.6, -11.4], [8, -14.6]].forEach(function (c) { casa(c[0], c[1], 3 + r(), 2.4 + r(), 1.5 + r() * 1.2, (r() - .5) * .25, true); });
    // la gran muralla del frente, escalonada
    [[-17, 9, -11, 14.2, 2.1], [-11, 14.2, -2, 16.4, 2.6], [-2, 16.4, 8, 15.4, 1.9], [8, 15.4, 15.5, 10.5, 1.4]].forEach(function (m) { W(m[0], m[1], m[2], m[3], -1.2, m[4] * .72, .8, .48, 1.05, '#e8d2a8'); });
    cesped([[-17, -4], [-9, -15], [6, -17], [16, -9], [17, 5], [9, 15], [-4, 16.5], [-15, 10]], .12, '.72');
    mp.malla('.02');

    // ----- Inti Punku: sillares grandes, musgo y base en el terreno -----
    var ip = Obra(), fin = camino.getPointAt(1), cx2 = fin.x, cz2 = fin.z - 1.5, piso = fin.y - .8;
    ip.luzMin = .8;
    function base(x, z) { return Math.min(alt(x, z), alt(x, z + .9), alt(x, z - .9)) - .9; }
    [-1, 1].forEach(function (s) {
      // jambas trapezoidales, como las puertas incas
      var y = base(cx2 + s * 3, cz2), h = .72;
      while (y < piso + 5.3) {
        var k = cl((y - piso) / 5.3), int = lerp(2.3, 1.85, k), ext = 4.3 - k * .25, cortes = r() < .5 ? [int, lerp(int, ext, .55), ext] : [int, ext];
        for (var c = 0; c < cortes.length - 1; c++) ip.piedra(cx2 + s * (cortes[c] + cortes[c + 1]) / 2, y + h / 2, cz2 + (r() - .5) * .12, cortes[c + 1] - cortes[c] - .03, h - .03, 2.1 + r() * .25, (r() - .5) * .04, r() < .5 ? '#bda88a' : '#a38f72', true, .09);
        y += h; h = .55 + r() * .3;
      }
      // muros laterales que bajan en escalones, cada columna apoyada en el suelo
      for (var i = 0; i < 9; i++) {
        var x = cx2 + s * (4.7 + i * .95), b = base(x, cz2), top = piso + 3.8 - i * .42;
        if (b < piso - 9) break;
        top = Math.max(top, b + 1.5);
        for (var y2 = b; y2 < top; y2 += .62) ip.piedra(x + (r() - .5) * .25, y2 + .31, cz2 + (r() - .5) * .15, .92 + r() * .25, .6, 1.35 + r() * .3, (r() - .5) * .08, r() < .5 ? '#ac977a' : '#948167', true, .16);
      }
    });
    ip.piedra(cx2, fin.y + 4.95, cz2, 7.4, 1.05, 2.45, 0, '#c4ae8e', true, .07);
    for (var i2 = 0; i2 < 7; i2++) ip.piedra(cx2 - 3 + i2, fin.y + 5.75 + (i2 % 2) * .08, cz2, .95, .55, 1.9, 0, '#a59174', true, .2);
    for (var i3 = 0; i3 < 70; i3++) { var sx = r() < .5 ? -1 : 1, x3 = cx2 + sx * (2.8 + r() * 9), z3 = cz2 + (r() < .7 ? 1 : -1) * (1.2 + r() * 2.2), s3 = .3 + r() * r() * 1.3; ip.piedra(x3, alt(x3, z3) + s3 * .12, z3, s3 * 1.4, s3 * .75, s3, r() * 6, '#857862', true, .45); }
    ip.malla('.08');
  })();
  armarTerreno();

  /* ---------- el Urubamba: agua que refleja el cielo, con espuma en los rápidos ---------- */
  var aguaU = { t: { value: 0 }, s: { value: SOL } };
  (function () {
    var rg = new T.PlaneGeometry(11, 710, 16, 710); rg.rotateX(-Math.PI / 2); rg.translate(0, 2.7, (Z0 + Z1) / 2);
    var rp = rg.attributes.position, lado = new Float32Array(rp.count);
    for (var k = 0; k < rp.count; k++) { lado[k] = rp.getX(k) / 5.5; rp.setX(k, rp.getX(k) + Math.sin(rp.getZ(k) / 62) * 26 - 46 + Math.sin(rp.getZ(k) / 11) * 2); }
    rg.setAttribute('lado', new T.BufferAttribute(lado, 1));
    inca.add(new T.Mesh(rg, new T.ShaderMaterial({ uniforms: aguaU,
      vertexShader: 'attribute float lado; varying vec3 w; varying float l; void main(){ w=position; l=lado; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float t; uniform vec3 s; varying vec3 w; varying float l;' +
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
        'float alt(vec2 p){ return n(p*vec2(.7,.35)+vec2(0.,t*1.4))*.6+n(p*vec2(1.9,1.1)+vec2(t*.3,t*2.6))*.3+n(p*4.6+vec2(0.,t*4.))*.1; }' +
        'void main(){ vec2 p=w.xz; float e=.2; float a=alt(p); vec3 N=normalize(vec3(-(alt(p+vec2(e,0.))-a)/e*.7,1.,-(alt(p+vec2(0.,e))-a)/e*.7));' +
        ' vec3 v=normalize(cameraPosition-w); vec3 ref=reflect(-v,N); float fr=.18+.82*pow(1.-max(dot(N,v),0.),3.);' +
        ' vec3 cie=mix(vec3(.86,.66,.52),vec3(.30,.46,.72),clamp(ref.y*1.5-.1,0.,1.)); vec3 c=mix(vec3(.025,.12,.12),cie,fr);' +
        ' c+=vec3(1.,.72,.38)*min(pow(max(dot(ref,s),0.),30.),1.)*.55;' +
        ' float esp=smoothstep(.6,.86,n(p*vec2(1.3,.55)+vec2(0.,t*1.8))*.65+n(p*3.7+vec2(0.,t*3.))*.35+smoothstep(.6,1.,abs(l))*.22);' +
        ' c=mix(c,vec3(.82,.84,.86),esp*.85); c=mix(c,vec3(.16,.13,.08),smoothstep(.82,1.,abs(l))); gl_FragColor=vec4(c,1.); }' })));
  })();

  var lineaI = Linea3D(inca, camino, 1400, .42);
  var camI = new T.PerspectiveCamera(48, W / H, .8, 2000);
  // avance de la punta (fracción del camino) según el tiempo: siempre hacia adelante
  var AVANCE = [[15.6, .02], [17.0, .14], [19.2, .36], [21.2, .57], [23.0, .75], [24.9, 1], [31, 1]];
  function suave(u) { u = cl(u); var p = V(0, 0, 0), n = 0; for (var k = -5; k <= 5; k++) { var q = u + k * .022; p.add(camino.getPointAt(cl(q))); n++; } return p.multiplyScalar(1 / n); }
  function pose(t) {
    var f = claves(AVANCE, t), tip = camino.getPointAt(cl(Math.max(.0001, f)));
    var s = suave(f);
    var pos = V(s.x + 12, s.y + 36, s.z + 58);
    var mira = V(lerp(tip.x, s.x, .5), tip.y + 2, tip.z - 17);
    var abre = 1 - sm(16.3, 19.0, t); // entrada: cámara baja mirando el valle y la cordillera
    pos.lerp(V(s.x + 9, s.y + 21, s.z + 46), abre);
    mira.lerp(V(tip.x - 6, tip.y + 6, tip.z - 40), abre);
    var fin = sm(22.4, 24.7, t), entra = sm(25.0, 26.8, t);
    pos.lerp(V(6, 60, -262), fin); mira.lerp(V(-11, 37.5, -385), fin);
    pos.lerp(V(-3, 58, -296), entra);
    return { f: f, tip: tip, pos: pos, mira: mira, fin: fin };
  }
  var ALZA = (function () {
    var T0 = 15, n = 171, nec = [], a = [], b = [], i, j;
    for (i = 0; i < n; i++) {
      var p = pose(T0 + i * .1), m = 0;
      [0, -.035, -.07, .05].forEach(function (df) {
        var q = camino.getPointAt(cl(p.f + df));
        for (var k = 1; k < 24; k++) { var u = k / 25, x = lerp(p.pos.x, q.x, u), z = lerp(p.pos.z, q.z, u), falta = alt(x, z) + 3.5 - lerp(p.pos.y, q.y + 1, u); if (falta > 0) m = Math.max(m, falta / (1 - u)); }
      });
      nec.push(Math.min(m, 45) * (1 - sm(22.6, 24, T0 + i * .1)));
    }
    for (i = 0; i < n; i++) { var mx = 0; for (j = Math.max(0, i - 14); j <= Math.min(n - 1, i + 14); j++) { var d = Math.abs(i - j); mx = Math.max(mx, nec[j] * (d <= 5 ? 1 : 1 - sm(5, 15, d))); } a.push(mx); }
    for (i = 0; i < n; i++) { var s = 0, c = 0; for (j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) { s += a[j]; c++; } b.push(s / c); }
    return function (t) { var u = cl((t - T0) / 17) * 170, k = Math.min(169, u | 0); return lerp(b[k], b[k + 1], u - k); };
  })();
  function incaFrame(t) {
    var P = pose(t), f = P.f, pos = P.pos, mira = P.mira, fin = P.fin;
    lineaI(f); pos.y += ALZA(t);
    camI.position.copy(pos); camI.lookAt(mira);
    camI.fov = 48 - fin * 12; camI.updateProjectionMatrix(); camI.updateMatrixWorld();
    cieloI.position.copy(pos);
    luzT.uT.value = t; luzT.uF.value = f; aguaU.t.value = t;
  }

  /* =============================== MEDALLA =============================== */
  var med = new T.Scene(), camM = new T.PerspectiveCamera(30, W / H, .1, 100); camM.position.set(0, 0, 10);
  var auraF = sprite(0x3f7dff, 5.2, .34), auraC = sprite(0xff9a3c, 5.2, .34), nace = sprite(0xffd9a8, 1, 0);
  med.add(auraF); med.add(auraC); med.add(nace);
  var polvo = (function () {
    var q = azar(91), base = [], pos = new Float32Array(160 * 3);
    for (var i = 0; i < 160; i++) base.push([q() * 6 - 3, q() * 9 - 4.5, q() * 4 - 2, q()]);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    var p = new T.Points(g, new T.PointsMaterial({ map: COPO, size: .045, color: 0xffe2b8, transparent: true, opacity: .8, depthWrite: false, blending: T.AdditiveBlending })); med.add(p);
    return function (t) { for (var i = 0; i < 160; i++) { var b = base[i]; pos[i * 3] = b[0] + Math.sin(t * .4 + b[3] * 6) * .2; pos[i * 3 + 1] = ((b[1] + t * (.08 + b[3] * .12) + 4.5) % 9) - 4.5; pos[i * 3 + 2] = b[2]; } g.attributes.position.needsUpdate = true; };
  })();
  // la medalla es la imagen real de la app (compositions/img/inca.webp): acá solo se la mueve; la escena 3D pone auras y polvo
  var mCapa = document.getElementById('medalla'), mImg = mCapa.firstElementChild, mLuz = mCapa.lastElementChild;
  function medallaFrame(t) {
    var e = 1 - Math.pow(1 - cl((t - 26.15) / 1.25), 3), c = sm(29.85, 30.75, t);
    var s = lerp(lerp(1.5, .70, e) * (1 + Math.max(0, t - 27.4) * .006), .452, c);
    var y = lerp(lerp(-5.4, -.24, e), .166, c);
    var rx = Math.sin(t * .7) * .06 - .04 - (1 - e) * .5, ry = (1 - e) * -1.15 + Math.sin((t - 27.2) * .85) * lerp(.36, .24, c);
    // el disco de la medalla ocupa 872 de los 1024 px de la imagen, con centro en (512, 553)
    var lado = 1172 * s * 1024 / 872, tr = 'perspective(3600px) rotateY(' + ry + 'rad) rotateX(' + (-rx) + 'rad)';
    [mImg, mLuz].forEach(function (el) {
      el.style.width = el.style.height = lado + 'px';
      el.style.left = (540 - lado / 2) + 'px'; el.style.top = (960 - y * 358.3 - lado * .54) + 'px';
      el.style.transform = tr;
    });
    mLuz.style.backgroundPosition = (50 - Math.sin((t - 27.6) * .9) * 90) + '% 0';
    var k = sm(26.2, 27.2, t);
    auraF.material.opacity = auraC.material.opacity = .34 * k;
    var a = 5.2 * lerp(1, .68, c);
    auraF.scale.set(a, a, 1); auraC.scale.set(a, a, 1); auraF.position.set(-1.75 * s, y + .1, -1); auraC.position.set(1.75 * s, y + .1, -1);
    nace.material.opacity = sm(25.9, 26.3, t) * (1 - sm(26.4, 27.3, t)) * .7; nace.scale.setScalar(7); nace.position.set(0, -.6, -1.5);
    polvo(t);
  }

  /* =============================== POSPROCESO =============================== */
  var rt = new T.WebGLRenderTarget(W, H, { samples: 4 });
  var rtI = new T.WebGLRenderTarget(W, H, { samples: 4, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) });
  var rb = [new T.WebGLRenderTarget(W / 4, H / 4), new T.WebGLRenderTarget(W / 4, H / 4), new T.WebGLRenderTarget(W / 8, H / 8), new T.WebGLRenderTarget(W / 8, H / 8)];
  var cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), esc2 = new T.Scene(); esc2.add(quad);
  var VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
  function sh(f, u) { return new T.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }); }
  // niebla volumétrica y aire: se integra contra la profundidad, así nunca deja un borde
  var nu = { a: { value: rtI.texture }, z: { value: rtI.depthTexture }, ip: { value: new T.Matrix4() }, cw: { value: new T.Matrix4() }, uT: { value: 0 }, alba: { value: 0 }, lejania: { value: 0 }, sol: { value: SOL }, paso: { value: new T.Vector2(.8, 1.02) } };
  var niebla = sh('uniform sampler2D a,z; uniform mat4 ip,cw; uniform float uT, alba, lejania; uniform vec3 sol; uniform vec2 paso; varying vec2 v;' +
    'float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
    'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
    'float dens(vec3 p){ float rx=sin(p.z/62.)*26.-46.; float valle=exp(-pow((p.x-rx)/34.,2.)); float mp=exp(-(pow((p.x+12.)/75.,2.)+pow((p.z+380.)/80.,2.)))*(smoothstep(24.,40.,length(vec2(p.x+12.,p.z+372.))));' +
    ' vec3 q=p*.055+vec3(uT*.09,0.,uT*.03); float nn=n3(q)*.6+n3(q*2.6)*.28+n3(q*6.1)*.12; float cuerpo=smoothstep(.42,.72,nn);' +
    ' float tope=8.+9.*valle+9.*mp; return cuerpo*(1.-smoothstep(tope-8.,tope+4.,p.y))*clamp(valle*.9+mp+.06,0.,1.); }' +
    'float banco(vec3 p){ vec3 q=p*.045+vec3(uT*.12,0.,uT*.05); float nn=n3(q)*.65+n3(q*2.7)*.35; return smoothstep(.46,.78,nn)*(1.-smoothstep(10.,32.,p.y)); }' +
    'void main(){ vec3 c=texture2D(a,v).rgb; float zz=texture2D(z,v).x; vec4 vp=ip*vec4(v*2.-1.,zz*2.-1.,1.); vp/=vp.w; vec3 w=(cw*vp).xyz; vec3 o=cw[3].xyz; vec3 d=w-o; float L=length(d); d/=L; bool cielo=zz>.99999; if(cielo) L=900.;' +
    ' float s=pow(max(dot(d,normalize(vec3(sol.x,0.,sol.z))),0.),3.);' +
    ' if(!cielo){ float aire=(1.-exp(-max(L-55.,0.)*.0031))*.82; c=mix(c,mix(vec3(.40,.46,.66),vec3(.80,.56,.42),s),aire); }' +
    ' float t0=8., t1=min(L,460.); if(d.y<0.){ t0=max(t0,(o.y-30.)/(-d.y)); } if(t1>t0){ float st=(t1-t0)/44.; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); float tr=1.;' +
    '  for(int i=0;i<44;i++){ vec3 p=o+d*(t0+(float(i)+j)*st); if(p.y<30.) tr*=exp(-dens(p)*st*.075); }' +
    '  vec3 fc=mix(vec3(.47,.50,.66),vec3(.80,.62,.48),s); c=mix(c,fc,(1.-tr)*.86); }' +
    ' if(!cielo){ c=mix(c,vec3(.72,.62,.60),lejania*.1*smoothstep(62.,100.,L)); }' +
    ' if(alba>0.){ if(!cielo){ c*=1.+alba*vec3(.55,.38,.18); } float b0=35., b1=min(L,230.); if(b1>b0){ float bs=(b1-b0)/28.; float bt=1.; float bj=fract(sin(dot(gl_FragCoord.xy,vec2(39.35,11.13)))*24634.63);' +
    '  for(int i=0;i<28;i++){ bt*=exp(-banco(o+d*(b0+(float(i)+bj)*bs))*bs*.028*alba); } c=mix(c,mix(vec3(.66,.64,.76),vec3(.98,.76,.54),s),(1.-bt)*.8); } }' +
    // haces que entran por el paso, desde donde está el sol (sin disco ni estrella)
    ' vec2 r=(v-paso)*vec2(.5625,1.); float an=atan(r.y,r.x); float lr=length(r); float haz=smoothstep(.42,.8,n3(vec3(an*7.,uT*.12,1.))*.65+n3(vec3(an*17.,uT*.2,7.))*.35);' +
    ' float lejos=cielo?.5:smoothstep(40.,190.,L); c+=vec3(1.,.70,.40)*(haz*.2+.07)*exp(-lr*lr*1.25)*smoothstep(.18,.6,lr)*(.25+.75*lejos);' +
    ' gl_FragColor=vec4(c,1.); }', nu);
  var brillo = sh('uniform sampler2D a; varying vec2 v; void main(){ vec3 c=texture2D(a,v).rgb; float l=dot(c,vec3(.3,.6,.1)); float k=max(smoothstep(.8,1.,l)*.7, smoothstep(.44,.78,c.r-c.g)*smoothstep(.5,.2,c.b)); gl_FragColor=vec4(c*k,1.); }', { a: { value: null } });
  var borr = sh('uniform sampler2D a; uniform vec2 d; varying vec2 v; void main(){ vec3 c=texture2D(a,v).rgb*.227; c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316; c+=(texture2D(a,v+d*3.23).rgb+texture2D(a,v-d*3.23).rgb)*.07; gl_FragColor=vec4(c,1.); }', { a: { value: null }, d: { value: new T.Vector2() } });
  var u = { a: { value: rt.texture }, b: { value: rb[0].texture }, c: { value: rb[2].texture }, abre: { value: 0 }, partido: { value: 0 }, corte: { value: .5 }, banda: { value: 2 }, costura: { value: 0 }, dof: { value: 0 }, desen: { value: 0 }, apaga: { value: 0 } };
  var fin_ = sh('uniform sampler2D a,b,c; uniform float abre,partido,corte,banda,costura,dof,desen,apaga; varying vec2 v;' +
    'vec3 leer(vec2 p){ vec2 q=p-.5; float ab=dot(q,q)*.0026; return vec3(texture2D(a,p+q*ab).r, texture2D(a,p).g, texture2D(a,p-q*ab).b); }' +
    'void main(){ vec2 p=v; float vis=1.; if(partido>.5){ if(v.y>corte){ p.y=v.y-abre*.62; if(p.y<corte) vis=0.; } else { p.y=v.y+abre*.62; if(p.y>corte) vis=0.; } }' +
    ' float borroso=max(desen, dof*smoothstep(.3,.5,abs(v.y-.47)));' +
    ' vec3 col=leer(p); if(borroso>.001){ vec3 s=vec3(0.); float r=borroso*13.; for(int i=0;i<32;i++){ float an=float(i)*2.39996, rr=sqrt((float(i)+.5)/32.); s+=texture2D(a,p+vec2(cos(an),sin(an))*rr*r/vec2(1080.,1920.)).rgb; } col=mix(col,s/32.,smoothstep(0.,.25,borroso)); }' +
    ' col+=texture2D(b,p).rgb*.4+texture2D(c,p).rgb*.62; col*=vis;' +
    ' col*=1.-desen*.45;' +
    ' float y=(v.y-corte)*1920.; if(costura>0.){ float yy=abs(y)-abre*.62*1920.; float ancho=1.-smoothstep(.34,.5,abs(v.x-.5))*.7; col+=vec3(1.,.95,.84)*(smoothstep(4.,1.,abs(yy))+exp(-abs(yy)/16.)*.5+exp(-abs(yy)/80.)*.14)*costura*ancho; }' +
    ' if(banda<1.5){ float m=abs(v.y-.5)*2.; float borde=banda*1.15; float dentro=smoothstep(borde+.3,borde-.3,m); col=mix(vec3(.039,.039,.043),col,dentro); float yy=abs(m-borde)*960.; col+=vec3(1.,.82,.6)*exp(-yy/60.)*.22*max(1.-banda,0.)*step(.002,banda); }' +
    ' col=(col-.5)*1.04+.5; col=mix(col,vec3(.039,.039,.043),apaga); gl_FragColor=vec4(col,1.); }', u);
  function pasada(m, destino) { quad.material = m; R.setRenderTarget(destino); R.render(esc2, cam2); }

  window.lienzoCostura = function (t) { return Math.round(toma(t)[1]); };
  window.lienzoRender = function (t) {
    var partido = t < 10.95, camin = t >= 15.05 && t < 30.3;
    mCapa.style.visibility = t >= 26.15 ? 'visible' : 'hidden';
    R.setClearColor(0x0a0a0b, 1);
    if (!partido && !camin) {
      R.setRenderTarget(null); R.clear();
      if (t >= 30.3) { medallaFrame(t); R.render(med, camM); }
      return;
    }
    if (partido) {
      R.setRenderTarget(rt); R.clear();
      var c = partida(t);
      u.corte.value = 1 - c / H;
      rt.scissorTest = true;
      rt.viewport.set(0, H - c, W, c); rt.scissor.set(0, H - c, W, c); R.setRenderTarget(rt); R.render(norte, camN);
      rt.viewport.set(0, 0, W, H - c); rt.scissor.set(0, 0, W, H - c); R.setRenderTarget(rt); R.render(sur, camS);
      rt.viewport.set(0, 0, W, H); rt.scissor.set(0, 0, W, H); rt.scissorTest = false;
    } else {
      incaFrame(t);
      R.setRenderTarget(rtI); R.clear(); R.render(inca, camI);
      nu.ip.value.copy(camI.projectionMatrixInverse); nu.cw.value.copy(camI.matrixWorld); nu.uT.value = t; nu.alba.value = 1 - sm(17.4, 19.4, t); nu.lejania.value = sm(22.8, 24.4, t);
      nu.paso.value.set(lerp(.98, 1.05, sm(22.4, 25, t)), lerp(1.2, 1.16, sm(22.4, 25, t)));
      pasada(niebla, rt);
    }
    brillo.uniforms.a.value = rt.texture; pasada(brillo, rb[0]);
    function difu(a, b, w, h) { borr.uniforms.a.value = a.texture; borr.uniforms.d.value.set(1 / w, 0); pasada(borr, b); borr.uniforms.a.value = b.texture; borr.uniforms.d.value.set(0, 1 / h); pasada(borr, a); }
    difu(rb[0], rb[1], W / 4, H / 4); difu(rb[0], rb[1], W / 4, H / 4);
    borr.uniforms.a.value = rb[0].texture; borr.uniforms.d.value.set(0, 0); pasada(borr, rb[2]);
    difu(rb[2], rb[3], W / 8, H / 8); difu(rb[2], rb[3], W / 8, H / 8); difu(rb[2], rb[3], W / 8, H / 8);
    u.partido.value = partido ? 1 : 0;
    u.abre.value = partido ? Math.pow(sm(10.25, 10.95, t), 1.4) : 0;
    u.costura.value = partido ? 1 - sm(10.8, 10.95, t) : 0;
    u.banda.value = camin && t < 15.6 ? sm(15.0, 15.55, t) * 1.5 : 2;
    u.desen.value = camin ? sm(26.2, 27.3, t) * .85 : 0;
    u.dof.value = camin ? .3 * (1 - sm(22.6, 24, t)) : .2;
    u.apaga.value = camin ? sm(29.8, 30.3, t) : 0;
    pasada(fin_, null);
    if (camin && t > 25.9) { medallaFrame(t); R.setRenderTarget(null); R.autoClear = false; R.clearDepth(); R.render(med, camM); R.autoClear = true; }
  };
})();
