// Escenas 3D de «Tu barrio cabe aquí»: globo de nieve (refracción), barrio nevado, macizo del Sella (relieve y
// carretera reales) y medalla con ese mismo relieve. Todo es función pura de t: se puede hornear por partes.
(function () {
  var T = THREE, W = 1080, H = 1920;
  var cv = document.getElementById('lienzo');
  var R = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false;

  function azar(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var cl = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var sm = function (a, b, x) { var k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  var lerp = function (a, b, k) { return a + (b - a) * k; };
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };
  var col = function (h) { return new T.Color(h); };
  // interpolación monótona (no rebota: la línea nunca retrocede)
  function claves(k, t) {
    var n = k.length; if (t <= k[0][0]) return k[0][1]; if (t >= k[n - 1][0]) return k[n - 1][1];
    var i = 0; while (t > k[i + 1][0]) i++;
    function d(j) { return (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]); }
    function m(j) { if (j === 0) return d(0); if (j === n - 1) return d(n - 2); var a = d(j - 1), b = d(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }
    var h = k[i + 1][0] - k[i][0], u = (t - k[i][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * k[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * k[i + 1][1] + (u3 - u2) * h * m(i + 1);
  }
  var NOISE = 'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}' +
    'float fbm(vec2 p){return nz(p)*.5+nz(p*2.03+7.1)*.25+nz(p*4.01+3.3)*.15+nz(p*8.1)*.1;}\n';

  function lienzo2d(w, h, f, rep) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  function radial(st) { return lienzo2d(128, 128, function (g) { var r = g.createRadialGradient(64, 64, 0, 64, 64, 64); st.forEach(function (s) { r.addColorStop(s[0], 'rgba(255,255,255,' + s[1] + ')'); }); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); }
  var HALO = radial([[0, 1], [.12, .7], [.26, .34], [.45, .13], [.7, .03], [1, 0]]);
  function sprite(c, s, op) { var p = new T.Sprite(new T.SpriteMaterial({ map: HALO, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false })); p.scale.set(s, s, 1); return p; }

  /* ================= entorno de estudio para metales y vidrio ================= */
  var ENV = (function () {
    var s = new T.Scene(); s.background = col(0x07080a);
    function luz(w, h, c, k, x, y, z) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    luz(3, 9, 0xfff1de, 4, -8, 3, 5); luz(1.2, 9, 0xbcd2ff, 3.2, 9, 1, 1); luz(9, 2.4, 0xffffff, 2.4, 0, 9, 2); luz(8, .5, 0xff3b1f, 1.6, 2, -4, -8); luz(5, 4, 0x8ea4c8, .9, 3, 4, 9);
    var p = new T.PMREMGenerator(R); var t = p.fromScene(s, .02).texture; p.dispose(); return t;
  })();

  /* ================= la línea roja ================= */
  var MLINEA = new T.ShaderMaterial({
    uniforms: { k: { value: 1 }, clip: { value: 1000 } },
    vertexShader: 'varying vec3 n; varying vec3 w; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: 'uniform float k,clip; varying vec3 n; varying vec3 w; void main(){ if(length(w)>clip) discard; float f=abs(dot(normalize(n),normalize(cameraPosition-w))); vec3 c=mix(vec3(1.5,.13,.05),vec3(2.3,.34,.13),f); c=mix(c,vec3(2.4,1.3,.9),pow(f,8.)*.6); gl_FragColor=vec4(c*k,1.); }'
  });
  function Linea(padre, curva, segs, radio, mat) {
    var g = new T.TubeGeometry(curva, segs, radio, 10, false);
    var m = new T.Mesh(g, mat || MLINEA); m.renderOrder = 8; m.frustumCulled = false; padre.add(m);
    var p1 = sprite(0xff3b1f, radio * 16, .75), p2 = sprite(0xff8a6a, radio * 6, 1);
    p1.material.depthTest = p2.material.depthTest = false; p1.renderOrder = 30; p2.renderOrder = 31; padre.add(p1); padre.add(p2);
    function pone(f, esc) {
      f = cl(f); var n = Math.max(1, Math.floor(f * segs)); g.setDrawRange(0, n * 60);
      var p = curva.getPointAt(n / segs); p1.position.copy(p); p2.position.copy(p);
      esc = esc || 1; p1.scale.setScalar(radio * 16 * esc); p2.scale.setScalar(radio * 6 * esc); return p;
    }
    pone.geo = g;
    pone.brillo = function (v) { p1.material.opacity = .75 * v; p2.material.opacity = v; };
    return pone;
  }
  // ¿el relieve tapa este punto visto desde la cámara? (coordenadas del terreno)
  function seVe(p) {
    var d = cam.position.clone().sub(p), L = Math.min(d.length(), 14); d.normalize();
    for (var s = .08; s < L; s += .05) { var x = p.x + d.x * s, z = p.z + d.z * s; if (alto(x, z) > p.y + d.y * s + .005) return false; }
    return true;
  }

  /* ================= copos (globo, barrio y montaña) ================= */
  function Copos(n, semilla, forma) {
    var r = azar(semilla), a = new Float32Array(n * 3), b = new Float32Array(n * 4);
    for (var i = 0; i < n; i++) { a[i * 3] = r(); a[i * 3 + 1] = r(); a[i * 3 + 2] = r(); b[i * 4] = r(); b[i * 4 + 1] = r(); b[i * 4 + 2] = r(); b[i * 4 + 3] = r(); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('s', new T.BufferAttribute(b, 4));
    var m = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { t: { value: 0 }, giro: { value: 0 }, caida: { value: 0 }, op: { value: 1 }, tam: { value: 1 }, pix: { value: 2800 }, tip: { value: V(0, -99, 0) }, rad: { value: 9.5 }, centro: { value: V(0, 0, 0) } },
      vertexShader: 'attribute vec4 s; uniform float t,giro,caida,tam,pix,rad; uniform vec3 tip,centro; varying float a; varying float roj;' +
        (forma === 'globo'
          ? 'void main(){ float y=mix(-4.,9.6,fract(position.y-caida*(.6+s.x*.8)/13.6)); float rr=sqrt(max(rad*rad-y*y,0.))*sqrt(position.x)*.97;' +
            ' float an=position.z*6.2832+giro*(.6+s.y*.8)*(1.25-y/16.); vec3 p=vec3(cos(an)*rr,y,sin(an)*rr); p+=vec3(sin(t*1.7+s.z*30.),sin(t*2.3+s.x*30.)*.6,cos(t*1.3+s.w*30.))*.18; p+=centro;'
          : 'void main(){ vec3 p=position; p.y=fract(p.y-caida*(.6+s.x*.8)/14.); p=centro+(p-vec3(.5,.5,.5))*vec3(rad*2.,14.,rad*2.); p+=vec3(sin(t*1.1+s.z*30.),0.,cos(t*.9+s.w*30.))*.35;') +
        ' vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float d=-mv.z; float sz=(.035+pow(s.y,3.)*.085)*tam*pix/d; gl_PointSize=clamp(sz,1.5,110.);' +
        ' a=(.55+s.z*.45)*clamp(1.-(sz-12.)/90.,.14,1.)*smoothstep(.6,2.5,d); roj=exp(-dot(p-tip,p-tip)*1.4); }',
      fragmentShader: 'uniform float op; varying float a; varying float roj; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q)*2.; float k=smoothstep(1.,.25,d); vec3 c=mix(vec3(.9,.93,1.),vec3(1.5,.32,.18),clamp(roj,0.,1.)); gl_FragColor=vec4(c,k*a*op); }'
    });
    var p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = 15; return p;
  }

  /* ======================================================================= BARRIO */
  var SB = new T.Scene(), GB = new T.Group(); SB.add(GB);
  var UB = { cubre: { value: 0 }, clip: { value: 1000 }, tip: { value: V(0, -3.5, 0) }, luzL: { value: 1 } };
  var PISO = -3.5;
  function vestir(mat) { // recorte por la esfera, nieve que cubre y la línea tiñendo lo cercano
    mat.onBeforeCompile = function (s) {
      s.uniforms.cubre = UB.cubre; s.uniforms.clip = UB.clip; s.uniforms.tip = UB.tip;
      s.vertexShader = 'varying vec3 wP; varying vec3 wN;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n wP=(modelMatrix*vec4(transformed,1.)).xyz; wN=normalize(mat3(modelMatrix)*normal);');
      s.fragmentShader = 'uniform float cubre,clip; uniform vec3 tip; varying vec3 wP; varying vec3 wN;\n' + NOISE + s.fragmentShader.replace('#include <dithering_fragment>',
        '#include <dithering_fragment>\n if(length(wP)>clip) discard;' +
        ' float nn=fbm(wP.xz*2.3+wP.y); float up=clamp(wN.y,0.,1.);' +
        ' float k=smoothstep(0.,.22,cubre*1.55-(.55-up*.45)-nn*.45);' +
        ' vec3 nieve=vec3(.60,.67,.82)*(.72+.34*up+.16*fbm(wP.xz*.9)); gl_FragColor.rgb=mix(gl_FragColor.rgb,nieve,k);' +
        ' float dl=length(wP.xz-tip.xz); gl_FragColor.rgb+=vec3(.62,.055,.015)*exp(-dl*dl*1.6)*(.35+.65*up);');
    };
    return mat;
  }
  var lam = function (o) { return vestir(new T.MeshLambertMaterial(o)); };

  SB.add(new T.HemisphereLight(0x8ea6d8, 0x1a1d28, .62));
  var lunaB = new T.DirectionalLight(0xa9c2ff, .55); lunaB.position.set(-6, 9, 4); SB.add(lunaB);

  // cielo: domo que dentro del globo es el fondo de la noche
  var domoMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d;' + NOISE + 'void main(){ vec3 v=normalize(d); vec3 c=mix(vec3(.13,.19,.33),vec3(.012,.02,.05),smoothstep(-.1,.75,v.y)); c+=vec3(.05,.07,.11)*fbm(v.xy*4.+v.z*3.)*(1.-abs(v.y));' +
      ' vec2 q=vec2(atan(v.x,v.z)*60.,v.y*90.); float s=step(.985,hs(floor(q)))*smoothstep(.35,.0,length(fract(q)-.5)); c+=vec3(.8,.85,1.)*s*smoothstep(.0,.25,v.y); gl_FragColor=vec4(c,1.); }' });
  var domo = new T.Mesh(new T.SphereGeometry(1, 64, 40), domoMat); domo.renderOrder = -5; SB.add(domo);

  var texNieve = lienzo2d(512, 512, function (g) { var r = azar(5); g.fillStyle = '#b9c3da'; g.fillRect(0, 0, 512, 512); for (var i = 0; i < 2600; i++) { var x = r() * 512, y = r() * 512, s = 2 + r() * 16; g.fillStyle = r() > .5 ? 'rgba(255,255,255,' + r() * .16 + ')' : 'rgba(110,128,170,' + r() * .14 + ')'; g.beginPath(); g.ellipse(x, y, s, s * .7, r() * 3, 0, 7); g.fill(); } }, true);
  texNieve.repeat.set(9, 9);
  var suelo = new T.Mesh(new T.CircleGeometry(28, 90), lam({ map: texNieve })); suelo.rotation.x = -Math.PI / 2; suelo.position.y = PISO; GB.add(suelo);

  // calles: nieve pisada con dos huellas de rueda hundidas y nieve removida a los lados (color + relieve)
  var TC = (function () {
    var w = 384, h = 1536, r = azar(8), tab = new Float32Array(65536), i;
    for (i = 0; i < 65536; i++) tab[i] = r();
    function vn(x, y, fx, fy, k) { // ruido periódico a lo largo de la calle
      var X = x * fx, Y = y * fy, i0 = Math.floor(X), j0 = Math.floor(Y), u = X - i0, v = Y - j0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      var at = function (a, b) { return tab[((((b % fy) + fy) % fy) * 131 + a * 17 + k * 7919) & 65535]; };
      return lerp(lerp(at(i0, j0), at(i0 + 1, j0), u), lerp(at(i0, j0 + 1), at(i0 + 1, j0 + 1), u), v);
    }
    var ca = document.createElement('canvas'), cb = document.createElement('canvas'); ca.width = cb.width = w; ca.height = cb.height = h;
    var ga = ca.getContext('2d'), gb = cb.getContext('2d'), A = ga.createImageData(w, h), B = gb.createImageData(w, h);
    for (var py = 0; py < h; py++) for (var px = 0; px < w; px++) {
      var x = px / w, y = py / h, gr = tab[(px * 7 + py * 389) & 65535], n1 = vn(x, y, 12, 48, 1), n2 = vn(x, y, 40, 160, 2), n3 = vn(x, y, 5, 14, 3);
      var huella = 0, lomo = 0;
      for (var q = 0; q < 2; q++) {
        var cx = (q ? .69 : .31) + (vn(.5, y, 1, 5, 4 + q) - .5) * .05, d = Math.abs(x - cx) + (n2 - .5) * .03;
        huella = Math.max(huella, 1 - sm(.045, .085, d));
        lomo = Math.max(lomo, Math.exp(-Math.pow((d - .108) / .03, 2)) * (.35 + n1));
      }
      var borde = sm(.33, .47, Math.abs(x - .5) + (n3 - .5) * .12 + (n2 - .5) * .05);
      var c = [66 + 22 * n1 + 14 * n3, 75 + 23 * n1 + 14 * n3, 103 + 26 * n1 + 15 * n3];
      var banda = .5 + .5 * Math.sin(y * 6.2832 * 46 + Math.abs(x - (x < .5 ? .31 : .69)) * 90);
      var oscura = [31 + 16 * banda + 12 * n2, 38 + 17 * banda + 12 * n2, 60 + 20 * banda + 13 * n2];
      var nieve = [172 + 26 * n1, 184 + 24 * n1, 213 + 20 * n1];
      var grumo = lomo > .2 ? sm(.62, .8, n2) : 0;
      for (var k = 0; k < 3; k++) {
        var v = lerp(c[k], oscura[k], huella); v = lerp(v, nieve[k], cl(lomo * .55 + grumo * .6)); v = lerp(v, nieve[k], borde);
        A.data[(py * w + px) * 4 + k] = v + (gr - .5) * 16;
      }
      var alt = 120 - 85 * huella * (.85 + .15 * banda) + 70 * cl(lomo) + 40 * grumo + 75 * borde + (n2 - .5) * 34 + (gr - .5) * 14;
      B.data[(py * w + px) * 4] = B.data[(py * w + px) * 4 + 1] = B.data[(py * w + px) * 4 + 2] = alt;
      A.data[(py * w + px) * 4 + 3] = B.data[(py * w + px) * 4 + 3] = 255;
    }
    ga.putImageData(A, 0, 0); gb.putImageData(B, 0, 0);
    return [ca, cb].map(function (cv2) { var t = new T.CanvasTexture(cv2); t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; return t; });
  })();
  var matCalle = vestir(new T.MeshPhongMaterial({ map: TC[0], bumpMap: TC[1], bumpScale: .09, shininess: 14, specular: 0x10131c }));
  var XS = [-6, 0, 6, 12.4, -12.4], ZS = [-6.5, -.4, 6.6, 12.8, -12.8];
  function tira(w, l, x, z, rot, dy) { var g = new T.PlaneGeometry(w, l); var uv = g.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * l / 5); var m = new T.Mesh(g, matCalle); m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, PISO + dy, z); GB.add(m); }
  XS.forEach(function (x) { tira(1.5, 30, x, 0, 0, .012); });
  ZS.forEach(function (z) { tira(1.5, 30, 0, z, Math.PI / 2, .016); });
  function cerca(v, L, d) { return L.some(function (c) { return Math.abs(v - c) < d; }); }
  // cordones: montículos continuos de nieve, de borde irregular y grano fino
  var texGrano = lienzo2d(256, 256, function (g) { var r = azar(12); g.fillStyle = '#e4e8f2'; g.fillRect(0, 0, 256, 256); for (var i = 0; i < 9000; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,' + r() * .5 + ')' : 'rgba(150,165,200,' + r() * .3 + ')'; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); } }, true);
  var matMonton = vestir(new T.MeshPhongMaterial({ color: 0xbcc7de, map: texGrano, bumpMap: texGrano, bumpScale: .018, shininess: 3, specular: 0x080a12 }));
  (function () {
    var rc = azar(21), tab = [], i; for (i = 0; i < 1024; i++) tab.push(rc());
    function n1(x) { var a = Math.floor(x), f = x - a; f = f * f * (3 - 2 * f); return lerp(tab[a & 1023], tab[(a + 1) & 1023], f); }
    var PASO = .045, NU = Math.round(26 / PASO), NV = 14, fila = 0;
    [[XS, ZS, true], [ZS, XS, false]].forEach(function (grupo) {
      grupo[0].forEach(function (c) {
        [-1, 1].forEach(function (s) {
          var pos = [], uv = [], idx = [], alt = [], o = (fila++) * 71.3;
          for (var a = 0; a <= NU; a++) {
            var u = -13 + a * PASO, d = 9; grupo[1].forEach(function (z) { d = Math.min(d, Math.abs(u - z)); });
            var g = sm(.74, 1.12, d);
            var an = (.27 + .2 * n1(u * 2.1 + o) + .07 * n1(u * 7 + o)) * (.45 + .55 * g);
            var hh = (.075 + .1 * n1(u * 1.5 + o + 40) + .035 * n1(u * 6 + o)) * g;
            var dentro = .64 + .1 * n1(u * 3.3 + o + 9) + .04 * n1(u * 11 + o);
            alt.push(g);
            for (var j = 0; j <= NV; j++) {
              var v = j / NV, off = c + s * (dentro + v * an);
              var y = PISO + .006 + hh * Math.pow(Math.max(0, Math.sin(Math.PI * v)), .72) * (.86 + .28 * n1(u * 5 + j * 3.7 + o));
              pos.push(grupo[2] ? off : u, y, grupo[2] ? u : off); uv.push(u * 1.3, v * .6);
            }
          }
          var giro = (grupo[2] ? s > 0 : s < 0);
          for (a = 0; a < NU; a++) {
            if (alt[a] < .02 && alt[a + 1] < .02) continue;
            for (j = 0; j < NV; j++) {
              var p0 = a * (NV + 1) + j, p1 = p0 + 1, p2 = p0 + NV + 1, p3 = p2 + 1;
              if (giro) idx.push(p0, p2, p1, p1, p2, p3); else idx.push(p0, p1, p2, p1, p3, p2);
            }
          }
          var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
          GB.add(new T.Mesh(geo, matMonton));
        });
      });
    });
  })();

  // casas
  var casas = [];
  function fachada(semilla, base, ancho) {
    var r = azar(semilla), luces = [];
    var W2 = 256, H2 = 192, cols = ancho > 1.5 ? 3 : 2;
    for (var f = 0; f < 2; f++) for (var c2 = 0; c2 < cols; c2++) luces.push({ x: 26 + c2 * (W2 - 52) / cols + 8, y: 26 + f * 84, w: (W2 - 52) / cols - 16, h: 52, on: r() < .72, puerta: f === 1 && c2 === 0 && r() < .7 });
    function pinta(g, emis) {
      g.fillStyle = emis ? '#000' : base; g.fillRect(0, 0, W2, H2);
      if (!emis) { for (var i = 0; i < 500; i++) { g.fillStyle = 'rgba(0,0,0,' + r() * .12 + ')'; g.fillRect(r() * W2, r() * H2, 14, 3); } }
      luces.forEach(function (l) {
        var h = l.puerta ? l.h + 24 : l.h;
        if (!emis) { g.fillStyle = '#d9dde8'; g.fillRect(l.x - 5, l.y - 5, l.w + 10, h + 10); }
        g.fillStyle = l.on ? (emis ? '#d99240' : '#ffca74') : (emis ? '#000' : '#1b2438'); g.fillRect(l.x, l.y, l.w, h);
        g.fillStyle = emis ? '#241205' : '#3b2a1c'; g.fillRect(l.x + l.w / 2 - 2, l.y, 4, h); g.fillRect(l.x, l.y + h * .45, l.w, 4);
        if (l.on) { g.fillStyle = emis ? 'rgba(60,20,0,.55)' : 'rgba(160,70,30,.5)'; g.fillRect(l.x, l.y, l.w * .22, h); }
        if (!emis) { g.fillStyle = '#eef1fa'; g.fillRect(l.x - 7, l.y + h + 3, l.w + 14, 7); }
      });
    }
    return { a: lienzo2d(W2, H2, function (g) { pinta(g, false); }), e: lienzo2d(W2, H2, function (g) { pinta(g, true); }) };
  }
  var COLORES = ['#8a5446', '#5d6b86', '#9a8468', '#4f6a66', '#77566a', '#a27a52', '#6c6f7a'];
  var FACH = COLORES.map(function (c, i) { var t = fachada(100 + i * 7, c, i % 2 ? 2 : 1.4); return [lam({ map: t.a, emissiveMap: t.e, emissive: 0xffffff }), lam({ color: col(c).multiplyScalar(.85) })]; });
  var texTejado = lienzo2d(256, 256, function (g) { var r = azar(31); g.fillStyle = '#c7d0e6'; g.fillRect(0, 0, 256, 256); for (var y = 0; y < 256; y += 18) { g.fillStyle = 'rgba(90,105,145,.22)'; g.fillRect(0, y, 256, 3); } for (var i = 0; i < 700; i++) { g.fillStyle = 'rgba(255,255,255,' + r() * .3 + ')'; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 9, 0, 7); g.fill(); } });
  var matTecho = lam({ map: texTejado }), matAlero = lam({ color: 0x2c2430 }), matLadrillo = lam({ color: 0x6b3d36 }), matBlanco = lam({ color: 0xd4dcef });
  function casa(x, z, rot, w, d, h, tipo, rr) {
    var g = new T.Group(); g.position.set(x, PISO, z); g.rotation.y = rot;
    var f = FACH[tipo];
    var cuerpo = new T.Mesh(new T.BoxGeometry(w, h, d), [f[0], f[0], f[1], f[1], f[0], f[0]]); cuerpo.position.y = h / 2; g.add(cuerpo);
    var alto = .42 + rr() * .3, sh = new T.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, alto); sh.closePath();
    var hast = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), f[1]); hast.position.set(0, h, -d / 2); g.add(hast);
    var largo = Math.hypot(w / 2, alto) + .16, ang = Math.atan2(alto, w / 2);
    [-1, 1].forEach(function (s) {
      var a = new T.Mesh(new T.BoxGeometry(largo, .05, d + .22), matAlero); a.position.set(s * w / 4, h + alto / 2 + .02, 0); a.rotation.z = -s * ang; a.position.x += s * .06; a.position.y -= .03; g.add(a);
      var n = new T.Mesh(new T.BoxGeometry(largo, .11, d + .24), matTecho); n.position.copy(a.position); n.position.y += .08; n.rotation.z = a.rotation.z; g.add(n);
    });
    var cum = new T.Mesh(new T.CylinderGeometry(.085, .085, d + .24, 10), matBlanco); cum.rotation.x = Math.PI / 2; cum.position.y = h + alto + .07; g.add(cum);
    var ch = new T.Mesh(new T.BoxGeometry(.18, .42, .18), matLadrillo); ch.position.set(w * .24, h + alto * .7 + .1, -d * .2); g.add(ch);
    var cn = new T.Mesh(new T.BoxGeometry(.23, .08, .23), matBlanco); cn.position.copy(ch.position); cn.position.y += .25; g.add(cn);
    // luz que sale por la puerta a la nieve
    var pool = new T.Mesh(new T.PlaneGeometry(w * 1.3, .9), new T.MeshBasicMaterial({ map: HALO, color: 0x7a4a18, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, .03, d / 2 + .3); g.add(pool);
    g.userData.pool = pool; GB.add(g); casas.push(g);
  }
  var rh = azar(77);
  var bx = [-12.4, -6, 0, 6, 12.4], bz = [-12.8, -6.5, -.4, 6.6, 12.8];
  function manzana(x0, x1, z0, z1) {
    var ax = x0 + 1.05, bx1 = x1 - 1.05, az = z0 + 1.05, bz1 = z1 - 1.05;
    var nx = Math.max(1, Math.floor((bx1 - ax) / 1.75)), nz = Math.max(1, Math.floor((bz1 - az) / 1.7));
    for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
      var x = ax + (i + .5) * (bx1 - ax) / nx, z = az + (j + .5) * (bz1 - az) / nz;
      var borde = i === 0 || i === nx - 1 || j === 0 || j === nz - 1; if (!borde) continue;
      var rot = j === nz - 1 ? 0 : j === 0 ? Math.PI : i === 0 ? -Math.PI / 2 : Math.PI / 2;
      casa(x, z, rot + (rh() - .5) * .08, 1.15 + rh() * .35, 1.05 + rh() * .3, .72 + rh() * .5, Math.floor(rh() * 7), rh);
    }
  }
  for (var a = 0; a < 4; a++) for (var b2 = 0; b2 < 4; b2++) manzana(bx[a], bx[a + 1], bz[b2], bz[b2 + 1]);

  // abetos con ramas de verdad (textura con transparencia)
  var texAbeto = lienzo2d(256, 384, function (g) {
    var r = azar(44); g.lineCap = 'round';
    g.fillStyle = '#241a14'; g.fillRect(122, 320, 12, 64);
    for (var i = 0; i < 1500; i++) {
      var u = Math.pow(r(), .8), y = 14 + u * 322, an = 8 + u * 112, x = 128 + (r() - .5) * 2 * an, dir = x < 128 ? -1 : 1;
      g.strokeStyle = ['#143228', '#1d4235', '#0f2620', '#27503f'][Math.floor(r() * 4)]; g.lineWidth = 3 + r() * 3;
      g.beginPath(); g.moveTo(x - dir * 14, y - 9); g.lineTo(x + dir * 6, y + 6 + r() * 7); g.stroke();
      if (r() < .24) { g.strokeStyle = 'rgba(222,232,252,.95)'; g.lineWidth = 3 + r() * 4; g.beginPath(); g.moveTo(x - dir * 12, y - 10); g.lineTo(x + dir * 3, y - 1); g.stroke(); }
    }
  });
  var matAbeto = lam({ map: texAbeto, alphaTest: .45, side: T.DoubleSide, emissive: 0x070d0c });
  function abeto(x, z, s) { var g = new T.Group(); g.position.set(x, PISO, z); for (var k = 0; k < 3; k++) { var p = new T.Mesh(new T.PlaneGeometry(s * .66, s), matAbeto); p.position.y = s / 2; p.rotation.y = k * Math.PI / 3; g.add(p); } GB.add(g); casas.push(g); }
  var ra = azar(55);
  for (i = 0; i < 340; i++) {
    var x = -13 + ra() * 26, z = -13 + ra() * 26;
    if (cerca(x, XS, 1.05) || cerca(z, ZS, 1.05)) continue;
    var dentro = XS.every(function (c) { return Math.abs(x - c) > 2.3; }) && ZS.every(function (c) { return Math.abs(z - c) > 2.2; });
    abeto(x, z, dentro ? 1.1 + ra() * .9 : .5 + ra() * .45);
  }
  // más casas y abetos hasta el vidrio: el fondo del barrio queda completo dentro del globo
  var rx = azar(91);
  for (i = 0; i < 40; i++) {
    var ang = i / 40 * Math.PI * 2 + .07, rad = i % 2 ? 6.75 : 5.6, ex = Math.cos(ang) * rad, ez = Math.sin(ang) * rad;
    if (cerca(ex, XS, 1.2) || cerca(ez, ZS, 1.2)) continue;
    if (casas.some(function (c) { return Math.hypot(c.position.x - ex, c.position.z - ez) < 1.25; })) continue;
    casa(ex, ez, (rx() - .5) * .5, .8 + rx() * .2, .75 + rx() * .15, .5 + rx() * .25, Math.floor(rx() * 7), rx);
  }
  for (i = 0; i < 1400; i++) {
    var a5 = rx() * Math.PI * 2, d5 = 4.6 + rx() * 3.2, tx = Math.cos(a5) * d5, tz = Math.sin(a5) * d5;
    if (cerca(tx, XS, 1.1) || cerca(tz, ZS, 1.1)) continue;
    if (casas.some(function (c) { return Math.hypot(c.position.x - tx, c.position.z - tz) < (c.userData.pool ? 1 : .34); })) continue;
    abeto(tx, tz, .5 + rx() * .6);
  }
  // faroles
  var matHierro = lam({ color: 0x17181a });
  var rf = azar(66);
  [-6, 0, 6].forEach(function (x) {
    for (var z = -11; z <= 11; z += 2.6) {
      if (cerca(z, ZS, 1.1)) continue;
      var lado = rf() < .5 ? -.9 : .9, g = new T.Group(); g.position.set(x + lado, PISO, z);
      var poste = new T.Mesh(new T.CylinderGeometry(.022, .035, 1.15, 8), matHierro); poste.position.y = .575; g.add(poste);
      var faro = new T.Mesh(new T.BoxGeometry(.13, .17, .13), new T.MeshBasicMaterial({ color: col(0xffd394) })); faro.position.y = 1.2; g.add(faro);
      var tapa = new T.Mesh(new T.ConeGeometry(.14, .1, 4), matBlanco); tapa.position.y = 1.34; tapa.rotation.y = Math.PI / 4; g.add(tapa);
      var h = sprite(0xffa850, 1.15, .55); h.position.y = 1.2; g.add(h);
      var pool = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), new T.MeshBasicMaterial({ map: HALO, color: 0x8a551f, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.y = .04; g.add(pool);
      g.userData.pool = pool; g.userData.halo = h; GB.add(g); casas.push(g);
    }
  });
  // montículo de nieve que se ve dentro del globo
  var mont = new T.Mesh(new T.CylinderGeometry(9.25, 6.6, 4.2, 90, 1, true), new T.MeshLambertMaterial({ map: texNieve, color: 0xc8d2ea, emissive: 0x25345c, emissiveMap: texNieve })); mont.position.y = PISO - 2.1; SB.add(mont);

  // recorrido de la salida por las calles
  var RUTA_B = (function () {
    var p = [[0, 9.5], [0, -.4], [6, -.4], [6, -6.5], [-12, -6.5]], out = [], r = .65;
    out.push(V(p[0][0], PISO + .09, p[0][1]));
    for (var i = 1; i < p.length; i++) {
      var A = out[out.length - 1], B = V(p[i][0], PISO + .09, p[i][1]);
      if (i < p.length - 1) {
        var C = V(p[i + 1][0], PISO + .09, p[i + 1][1]);
        var e = B.clone().addScaledVector(A.clone().sub(B).normalize(), r), s = B.clone().addScaledVector(C.sub(B).normalize(), r);
        var n = Math.ceil(A.distanceTo(e) / .4); for (var k = 1; k <= n; k++) out.push(A.clone().lerp(e, k / n));
        for (k = 1; k <= 6; k++) { var u = k / 6; out.push(e.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(B, 2 * u * (1 - u)).addScaledVector(s, u * u)); }
      } else { var m2 = Math.ceil(A.distanceTo(B) / .4); for (k = 1; k <= m2; k++) out.push(A.clone().lerp(B, k / m2)); }
    }
    return new T.CatmullRomCurve3(out, false, 'centripetal');
  })();
  var LB = RUTA_B.getLength();
  var lineaB = Linea(GB, RUTA_B, 1400, .07);
  var largoB = function (t) { return claves([[0, 7.2], [3, 12.4], [6.5, 21.2], [11, 29.2], [12, 30.8]], t); }; // en unidades de calle

  var coposG = Copos(3600, 3, 'globo'); SB.add(coposG);
  var coposB = Copos(5200, 4, 'campo'); SB.add(coposB);

  /* ======================================================================= MONTAÑA */
  var D = window.TERRENO, N = D.n, KM = D.km;
  var HH = (function () { var s = atob(D.h), a = new Int16Array(N * N), i; for (i = 0; i < N * N; i++) a[i] = (s.charCodeAt(2 * i) | s.charCodeAt(2 * i + 1) << 8); return a; })();
  function metros(x, z) {
    var u = cl((x / KM + .5)) * (N - 1.001), v = cl((z / KM + .5)) * (N - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j;
    return lerp(lerp(HH[j * N + i], HH[j * N + i + 1], f), lerp(HH[(j + 1) * N + i], HH[(j + 1) * N + i + 1], f), g);
  }
  var EX = 1.9, alto = function (x, z) { return (metros(x, z) - 1800) / 1000 * EX; };
  var LUNA = V(-.62, .52, .58).normalize();
  var SM = new T.Scene(), GM = new T.Group(); SM.add(GM);
  var UM = { cam: { value: V(0, 0, 0) }, tip: { value: V(0, -9, 0) }, clip: { value: 1000 }, centro: { value: V(0, 0, 0) }, niebla: { value: 1 }, luna: { value: LUNA }, t: { value: 0 }, tinte: { value: .9 }, expo: { value: 1 }, esc: { value: V(1, 1, 1) } };
  // roca fracturada precalculada: R,G = pendiente del relieve; B = tono con grietas; A = ruido ancho
  UM.rk = { value: (function () {
    var n = 512, r = azar(907), H = new Float32Array(n * n), C = new Float32Array(n * n), A = new Float32Array(n * n), i, x, y;
    function tabla(m) { var a = []; for (var k = 0; k < m * m; k++) a.push(r()); return a; }
    function ruido(tb, m, u, v) { var i0 = Math.floor(u * m), j0 = Math.floor(v * m), f = u * m - i0, g = v * m - j0; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
      var at = function (a, b) { return tb[(((b % m) + m) % m) * m + (((a % m) + m) % m)]; };
      return lerp(lerp(at(i0, j0), at(i0 + 1, j0), f), lerp(at(i0, j0 + 1), at(i0 + 1, j0 + 1), f), g); }
    function celdas(tx, ty, to, mx, my, u, v) { // Worley periódico: borde entre bloques y tono del bloque
      var X = u * mx, Y = v * my, ix = Math.floor(X), iy = Math.floor(Y), d1 = 9, d2 = 9, t = 0;
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var cx = ((ix + a) % mx + mx) % mx, cy = ((iy + b) % my + my) % my, k = cy * mx + cx, d = Math.hypot(ix + a + tx[k] - X, iy + b + ty[k] - Y); if (d < d1) { d2 = d1; d1 = d; t = to[k]; } else if (d < d2) d2 = d; }
      return [d2 - d1, t]; }
    var n1 = tabla(6), n2 = tabla(14), n3 = tabla(36), n4 = tabla(96), wa = tabla(9), wb = tabla(9);
    var ax = tabla(9), ay = tabla(9), at1 = tabla(9), bx = tabla(26), by = tabla(26), bt = tabla(26);
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      var u = x / n, v = y / n, du = (ruido(wa, 9, u, v) - .5) * .09 + (ruido(n3, 36, u, v) - .5) * .02, dv = (ruido(wb, 9, u, v) - .5) * .09;
      var g = celdas(ax, ay, at1, 9, 7, (u + du + 1) % 1, (v + dv + 1) % 1), c = celdas(bx, by, bt, 26, 22, (u + du * .6 + 1) % 1, (v + dv * .6 + 1) % 1);
      var f = ruido(n1, 6, u, v) * .45 + ruido(n2, 14, u, v) * .3 + ruido(n3, 36, u, v) * .17 + ruido(n4, 96, u, v) * .08;
      var g1 = 1 - sm(0, .11, g[0]), g2 = 1 - sm(0, .13, c[0]);
      i = y * n + x;
      H[i] = f * .8 + g[1] * .34 + c[1] * .1 - g1 * .3 - g2 * .09;
      C[i] = cl(.5 + (f - .5) * .7 + (g[1] - .5) * .34 + (c[1] - .5) * .14 - g1 * .3 - g2 * .1);
      A[i] = ruido(n1, 6, v, u) * .6 + ruido(n2, 14, v, u) * .4;
    }
    var px = new Uint8Array(n * n * 4);
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      i = y * n + x;
      px[i * 4] = 255 * cl(.5 + (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * 3.2);
      px[i * 4 + 1] = 255 * cl(.5 + (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * 3.2);
      px[i * 4 + 2] = 255 * C[i]; px[i * 4 + 3] = 255 * A[i];
    }
    var t = new T.DataTexture(px, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })() };
  var matTerr = new T.ShaderMaterial({
    uniforms: UM,
    vertexShader: 'attribute float som; attribute float cav; attribute float llano; varying vec3 p; varying vec3 n; varying vec3 w; varying float s; varying float cv; varying float ll; void main(){ p=position; n=normal; s=som; cv=cav; ll=llano; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: 'uniform vec3 cam,tip,centro,luna,esc; uniform sampler2D rk; uniform float clip,niebla,t,tinte,expo; varying vec3 p; varying vec3 n; varying vec3 w; varying float s; varying float cv; varying float ll;' + NOISE +
      'void main(){ if(length(w-centro)>clip) discard; float m=p.y/' + EX.toFixed(2) + '*1000.+1800.;' +
      // triplanar: cada pared toma la textura de frente, sin estirarla
      ' vec3 q=p*esc; vec3 gn=normalize(n); vec3 k=pow(abs(normalize(n/esc)),vec3(6.)); k/=k.x+k.y+k.z;' +
      ' vec4 tx=texture2D(rk,q.zy*.62), ty=texture2D(rk,q.xz*.62+.31), tz=texture2D(rk,q.xy*.62+.17);' +
      ' vec4 fx=texture2D(rk,q.zy*2.3+.5), fy=texture2D(rk,q.xz*2.3+.7), fz=texture2D(rk,q.xy*2.3+.9);' +
      ' vec2 ax=(tx.rg-.5)+(fx.rg-.5)*.45, ay=(ty.rg-.5)+(fy.rg-.5)*.45, az=(tz.rg-.5)+(fz.rg-.5)*.45;' +
      ' vec3 gr=vec3(0.,ax.y,ax.x)*k.x+vec3(ay.x,0.,ay.y)*k.y+vec3(az.x,az.y,0.)*k.z; gr-=gn*dot(gr,gn);' +
      ' float tono=dot(vec3(tx.b,ty.b,tz.b),k)*.7+dot(vec3(fx.b,fy.b,fz.b),k)*.3;' +
      ' float ancho=dot(vec3(tx.a,ty.a,tz.a),k);' +
      // nieve solo donde la pendiente es suave (pendiente suavizada), con transición amplia
      ' float nv=smoothstep(.40,.86,ll+(ancho-.5)*.16+(tono-.5)*.10);' +
      ' float repisa=smoothstep(.1,1.,sin(m*.022+ancho*13.+tono*3.))*smoothstep(.34,.60,ll)*smoothstep(.45,.75,ty.a); nv=max(nv,repisa*.4);' +
      ' vec3 N=normalize(gn-gr*mix(1.5,.3,nv));' +
      ' float veta=.5+.5*sin(m*.021+ancho*9.);' +
      ' vec3 roca=vec3(.255,.265,.295)*(.90+.18*veta)*clamp(.25+tono*1.5,.5,1.4);' +
      ' vec3 nieve=vec3(.90,.94,1.0)*(.95+.10*(tono-.5));' +
      ' vec3 alb=mix(roca,nieve,nv);' +
      ' float ru=ancho;' +
      ' float bosque=(1.-smoothstep(1980.,2120.,m+(ru-.5)*420.))*smoothstep(.52,.68,gn.y)*smoothstep(.38,.56,fbm(p.xz*2.4+4.));' +
      ' float puntos=nz(p.xz*46.); alb=mix(alb,mix(vec3(.05,.10,.12),vec3(.34,.41,.52),smoothstep(.55,.8,puntos)),bosque*.92);' +
      // una sola luz de luna fría, siempre desde el mismo lado del cuadro; la sombra es azul
      ' vec3 ver=normalize(cam-p);' +
      ' float dif=max((dot(N,luna)+.18)/1.18,0.)*mix(.72,1.,s);' +
      ' vec3 amb=mix(vec3(.18,.22,.33),vec3(.28,.34,.47),gn.y*.5+.5);' +
      ' vec3 c=alb*(amb*(.95+cv*.3)+vec3(.95,.97,1.0)*dif*.72);' +
      ' float borde=pow(1.-max(dot(N,ver),0.),3.); c+=vec3(.05,.09,.18)*borde*(.15+nv*.35);' +
      ' float dl=length(p.xz-tip.xz); c+=vec3(.85,.08,.02)*exp(-dl*dl*9.)*tinte*(.2+alb.r*.4);' +
      ' float pico=max(c.r,max(c.g,c.b)); if(pico>.66) c*=(.66+.24*(1.-exp(-(pico-.66)/.3)))/pico;' +
      ' float dist=length(cam-p); float bajo=1.-smoothstep(1350.,1850.,m+(fbm(p.xz*.8+vec2(t*.03,0.))-.5)*500.);' +
      ' c=mix(c,vec3(.20,.27,.43),bajo*.55*niebla);' +
      ' c=mix(c,vec3(.075,.11,.21),(1.-exp(-max(dist-18.,0.)*.035))*niebla);' +
      ' c=mix(c,vec3(.075,.11,.21),smoothstep(9.5,13.,max(abs(p.x),abs(p.z)))*niebla);' +
      ' gl_FragColor=vec4(c*expo,1.); }'
  });
  (function () {
    var G = 640, g = new T.PlaneGeometry(KM, KM, G, G); g.rotateX(-Math.PI / 2);
    var p = g.attributes.position, n = p.count, som = new Float32Array(n), cav = new Float32Array(n), llano = new Float32Array(n), i;
    for (i = 0; i < n; i++) p.setY(i, alto(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    var hx = LUNA.x / Math.hypot(LUNA.x, LUNA.z), hz = LUNA.z / Math.hypot(LUNA.x, LUNA.z), tg = LUNA.y / Math.hypot(LUNA.x, LUNA.z);
    for (i = 0; i < n; i++) {
      var x = p.getX(i), z = p.getZ(i), y = p.getY(i), s = 1, d = .05;
      for (var k = 0; k < 34 && s > 0; k++) { var dif = y + d * tg + .015 - alto(x + hx * d, z + hz * d); s = Math.min(s, cl(.5 + dif * 14 / (1 + d * 3))); d *= 1.14; d += .015; }
      som[i] = s;
      var e = .14; cav[i] = Math.max(-.4, Math.min(.4, ((alto(x + e, z) + alto(x - e, z) + alto(x, z + e) + alto(x, z - e)) / 4 - y) * 9));
      cav[i] = -cav[i];
      var f = .07; llano[i] = 1 / Math.sqrt(1 + Math.pow((alto(x + f, z) - alto(x - f, z)) / (2 * f), 2) + Math.pow((alto(x, z + f) - alto(x, z - f)) / (2 * f), 2));
    }
    g.setAttribute('som', new T.BufferAttribute(som, 1)); g.setAttribute('cav', new T.BufferAttribute(cav, 1)); g.setAttribute('llano', new T.BufferAttribute(llano, 1));
    GM.add(new T.Mesh(g, matTerr));
  })();
  // bosque: miles de abetos en los valles
  (function () {
    var cono = [];
    [0, Math.PI / 2].forEach(function (a) { var p = new T.PlaneGeometry(.075, .125); p.translate(0, .062, 0); p.rotateY(a); cono.push(p); });
    var mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: texAbeto }, cam: UM.cam, clip: UM.clip, centro: UM.centro, niebla: UM.niebla },
      vertexShader: 'varying vec2 u; varying vec3 p; varying vec3 w; void main(){ u=uv; vec4 l=instanceMatrix*vec4(position,1.); p=l.xyz; vec4 q=modelMatrix*l; w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 cam,centro; uniform float clip,niebla; varying vec2 u; varying vec3 p; varying vec3 w; void main(){ if(length(w-centro)>clip) discard; vec4 c=texture2D(map,u); if(c.a<.4) discard; vec3 k=c.rgb*vec3(.55,.72,1.05)*(.55+.55*u.y); float d=length(cam-p); k=mix(k,vec3(.075,.11,.21),(1.-exp(-max(d-18.,0.)*.035))*niebla); gl_FragColor=vec4(k,1.); }' });
    var r = azar(123), M = 26000, m = new T.Matrix4(), qq = new T.Quaternion();
    var ims = cono.map(function (g) { var x = new T.InstancedMesh(g, mat, M); x.frustumCulled = false; GM.add(x); return x; });
    var k = 0;
    for (var i = 0; i < 400000 && k < M; i++) {
      var x = (r() - .5) * 17, z = (r() - .5) * 17, h = metros(x, z); if (h > 2040 + r() * 120) continue;
      if (Math.hypot(metros(x + .05, z) - h, metros(x, z + .05) - h) > 42) continue;
      var mancha = Math.sin(x * 3.1 + Math.sin(z * 2.3) * 2) + Math.sin(z * 4.3 + x * 1.7); if (mancha < .1) continue;
      var s = .65 + r() * .75; m.compose(V(x, alto(x, z) - .008, z), qq, V(s, s, s));
      ims.forEach(function (im) { im.setMatrixAt(k, m); }); k++;
    }
    ims.forEach(function (im) { im.count = k; });
  })();
  // pueblos encendidos
  var pueblos = new T.Group(); GM.add(pueblos);
  (function () {
    var r = azar(321), pos = [], c = [];
    D.pueblos.forEach(function (p, j) {
      for (var i = 0; i < (j < 4 ? 130 : 60); i++) { var rr = Math.pow(r(), 1.4) * .55, a = r() * 7, x = p[0] + Math.cos(a) * rr * 1.5, z = p[1] + Math.sin(a) * rr * .8; pos.push(x, alto(x, z) + .03, z); var k = .7 + r() * .8; c.push(1.5 * k, .88 * k, .38 * k); }
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    pueblos.add(new T.Points(g, new T.PointsMaterial({ size: .055, vertexColors: true, map: HALO, transparent: true, depthWrite: false, blending: T.AdditiveBlending })));
  })();
  // carretera real de los cuatro pasos, apoyada en el relieve
  var pts = [];
  D.ruta.forEach(function (p, i) {
    var v = V(p[0], 0, p[1]); if (i && pts.length && Math.hypot(v.x - pts[pts.length - 1].x, v.z - pts[pts.length - 1].z) < .09) return; pts.push(v);
  });
  pts.forEach(function (v) { var h = -9; for (var a = -1; a <= 1; a++) for (var b3 = -1; b3 <= 1; b3++) h = Math.max(h, alto(v.x + a * .03, v.z + b3 * .03)); v.y = h + .07; });
  (function () { // se remuestrea a paso parejo y se suaviza: sin quiebres ni horquillas más cerradas que el grosor del tubo
    var c = new T.CatmullRomCurve3(pts.map(function (v) { return V(v.x, 0, v.z); }), false, 'centripetal'); c.arcLengthDivisions = 6000;
    var M = Math.ceil(c.getLength() / .03), a = c.getSpacedPoints(M);
    function gauss(lista, campo, sig) { var R2 = Math.ceil(sig * 3); return lista.map(function (v, i) { var s2 = 0, ws = 0, r = Math.min(R2, i, lista.length - 1 - i); for (var k = -r; k <= r; k++) { var g = Math.exp(-k * k / (2 * sig * sig)); s2 += lista[i + k][campo] * g; ws += g; } return s2 / ws; }); }
    var xs = gauss(a, 'x', 4.5), zs = gauss(a, 'z', 4.5);
    a.forEach(function (v, i) { v.x = xs[i]; v.z = zs[i]; var h = -9; for (var p = -1; p <= 1; p++) for (var q = -1; q <= 1; q++) h = Math.max(h, alto(v.x + p * .05, v.z + q * .05)); v.y = h + .07; });
    var ys = gauss(a, 'y', 6); a.forEach(function (v, i) { v.y = Math.max(ys[i], alto(v.x, v.z) + .075); });
    ys = gauss(a, 'y', 3); a.forEach(function (v, i) { v.y = ys[i]; });
    pts = a.filter(function (v, i) { return i % 3 === 0 || i === a.length - 1; });
  })();
  var RUTA_M = new T.CatmullRomCurve3(pts, false, 'centripetal'); RUTA_M.arcLengthDivisions = 4000;
  var MLINEAM = new T.ShaderMaterial({ uniforms: { k: MLINEA.uniforms.k, clip: { value: 1000 } }, vertexShader: MLINEA.vertexShader,
    fragmentShader: 'uniform float k,clip; varying vec3 n; varying vec3 w; void main(){ if(length(w)>clip) discard; gl_FragColor=vec4(vec3(2.1,.30,.11)*k,1.); }' });
  var lineaM = Linea(GM, RUTA_M, 2400, .066, MLINEAM);
  // el trazo se pinta después de los copos: ninguno le queda encima como una cuenta
  MLINEAM.transparent = true; GM.children[GM.children.length - 3].renderOrder = 16;
  // donde un cerro del fondo se cruza, el trazo sigue viéndose a través: la ruta nunca se corta
  var fantasma = new T.Mesh(lineaM.geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: T.GreaterDepth, vertexShader: MLINEA.vertexShader,
    fragmentShader: 'varying vec3 n; varying vec3 w; void main(){ gl_FragColor=vec4(2.1,.30,.11,.93); }' }));
  fantasma.renderOrder = 17; fantasma.frustumCulled = false; GM.add(fantasma);
  // fracción recorrida: cada paso llega en su momento (más rápido en las subidas)
  function fracDe(p) { var best = 0, bd = 1e9; for (var i = 0; i <= 2400; i++) { var v = RUTA_M.getPointAt(i / 2400), d = Math.hypot(v.x - p[0], v.z - p[1]); if (d < bd) { bd = d; best = i / 2400; } } return best; }
  var FG = fracDe(D.pasos.gardena), FS = fracDe(D.pasos.sella), FP = fracDe(D.pasos.pordoi), FC = fracDe(D.pasos.campolongo);
  var FR = function (t) { return claves([[10.6, .035], [14.3, FG], [17.1, FS], [20, FP], [22.6, FC], [24, 1]], t); };

  // cielo de la montaña con luna y estrellas
  var cieloM = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ld: { value: V(0, .1, -1) } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); gl_Position=p; }',
    fragmentShader: 'uniform vec3 ld; varying vec3 d;' + NOISE + 'void main(){ vec3 v=normalize(d); float y=v.y; vec3 c=mix(vec3(.10,.15,.29),vec3(.018,.028,.07),smoothstep(-.02,.22,y)); c=mix(c,vec3(.075,.11,.21),smoothstep(.0,-.12,y));' +
      ' vec2 q=vec2(atan(v.x,v.z)*150.,y*150.); vec2 id=floor(q); float h=hs(id); float s=step(.965,h)*smoothstep(.45,.0,length(fract(q)-vec2(.3+.4*hs(id+3.),.3+.4*hs(id+9.)))); c+=vec3(.85,.9,1.)*s*(.35+1.3*hs(id+5.))*smoothstep(-.06,.02,y);' +
      ' c+=vec3(.08,.11,.2)*smoothstep(.45,.8,fbm(vec2(atan(v.x,v.z)*7.,y*40.)))*smoothstep(.2,.02,y);' +
      ' float a=acos(clamp(dot(v,normalize(ld)),-1.,1.)); float disco=smoothstep(.019,.0172,a); c=mix(c,vec3(1.15,1.13,1.05)*(.34+.62*smoothstep(.25,.75,fbm(v.xy*210.))),disco); c+=vec3(.35,.45,.7)*exp(-a*22.)*.55+vec3(.3,.4,.65)*exp(-a*6.)*.14; gl_FragColor=vec4(c,1.); }' }));
  cieloM.scale.setScalar(300); cieloM.renderOrder = -5; SM.add(cieloM);
  var coposM = Copos(1500, 9, 'campo'); SM.add(coposM);
  // haces de luna entre las cumbres
  var haces = new T.Group(); SM.add(haces);
  var texHaz = lienzo2d(128, 512, function (g) { var lg = g.createLinearGradient(0, 0, 128, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(0, 0, 128, 512); g.globalCompositeOperation = 'destination-in'; var v = g.createLinearGradient(0, 0, 0, 512); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.3, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 512); });
  [[-1.6, .5, .5, -.42], [1.1, -.8, .32, -.5], [-.2, 1.4, .7, -.36]].forEach(function (h) {
    var s = new T.Sprite(new T.SpriteMaterial({ map: texHaz, color: 0x6f8fd6, blending: T.AdditiveBlending, transparent: true, opacity: .085, depthTest: false, depthWrite: false, rotation: h[3] })); s.position.set(h[0], 2.2, h[1]); s.scale.set(h[2] * 2.4, 6.5, 1); haces.add(s);
  });

  /* ======================================================================= MEDALLA (relieve real del Sella) */
  var medalla = new T.Group();
  (function () {
    function suave(x, z) { var s = 0, w = 0; for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) { var k = (3 - Math.abs(a)) * (3 - Math.abs(b)); s += metros(x + a * .13, z + b * .13) * k; w += k; } return s / w; }
    function escalon(v) { var q = v * 9, i = Math.floor(q); return (i + sm(.55, 1, q - i)) / 9; }
    // el disco se centra en la vuelta y se escala para que la ruta entre entera (radio máximo .79; el aro interno está en .871)
    var R5 = []; for (var i5 = 0; i5 < 900; i5++) R5.push(RUTA_M.getPointAt(i5 / 900));
    var CX = 0, CZ = 0; R5.forEach(function (q) { CX += q.x / 900; CZ += q.z / 900; });
    for (var it5 = 1; it5 < 4000; it5++) { var lejos = R5[0], md = 0; R5.forEach(function (q) { var d = Math.hypot(q.x - CX, q.z - CZ); if (d > md) { md = d; lejos = q; } }); CX += (lejos.x - CX) / (it5 + 1); CZ += (lejos.z - CZ) / (it5 + 1); }
    var maxd = 0; R5.forEach(function (q) { maxd = Math.max(maxd, Math.hypot(q.x - CX, q.z - CZ)); });
    var RAD = maxd / .78, G = 420;
    var g = new T.PlaneGeometry(2, 2, G, G), p = g.attributes.position, n = p.count, cols = new Float32Array(n * 3), i;
    for (i = 0; i < n; i++) {
      var x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), k = r > .9 ? .9 / r : 1; x *= k; y *= k;
      var wx = CX + x * RAD, wz = CZ - y * RAD, h = suave(wx, wz);
      var rel = cl((h - 1450) / 1750), borde = 1 - sm(.76, .895, r);
      var z = .03 + escalon(rel) * .15 * borde;
      p.setXYZ(i, x, y, z);
      var hx = (suave(wx - .22, wz) + suave(wx + .22, wz) + suave(wx, wz - .22) + suave(wx, wz + .22)) / 4 - h;
      var fr = rel * 9 - Math.floor(rel * 9); var pat = cl(.34 + escalon(rel) * .75 - (fr > .7 ? .2 : 0)); cols[i * 3] = pat; cols[i * 3 + 1] = pat; cols[i * 3 + 2] = pat;
    }
    g.setAttribute('color', new T.BufferAttribute(cols, 3)); g.computeVertexNormals();
    var oro = new T.MeshStandardMaterial({ color: 0xc4955a, metalness: .86, roughness: .46, envMap: ENV, envMapIntensity: 1.05, vertexColors: true });
    var oro2 = new T.MeshStandardMaterial({ color: 0xc79a5c, metalness: 1, roughness: .24, envMap: ENV, envMapIntensity: 1.3 });
    var UO = { calor: { value: 0 }, barrido: { value: -3 } }; medalla.userData.oro = UO;
    oro.onBeforeCompile = function (sh) {
      sh.uniforms.calor = UO.calor; sh.uniforms.barrido = UO.barrido;
      sh.vertexShader = 'varying vec3 lp;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n lp=position;');
      sh.fragmentShader = 'uniform float calor,barrido; varying vec3 lp;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float bb=exp(-pow((lp.x+lp.y*.6-barrido)*3.,2.)); gl_FragColor.rgb+=diffuseColor.rgb*vec3(1.1,.82,.44)*calor*.2; gl_FragColor.rgb+=(diffuseColor.rgb+.08)*vec3(1.,.8,.48)*bb*calor*.45;');
    };
    medalla.add(new T.Mesh(g, oro));
    var canto = new T.Mesh(new T.CylinderGeometry(1, 1, .16, 160, 1, true), oro2); canto.rotation.x = Math.PI / 2; canto.position.z = -.04; medalla.add(canto);
    var dorso = new T.Mesh(new T.CircleGeometry(1, 160), oro2); dorso.rotation.y = Math.PI; dorso.position.z = -.12; medalla.add(dorso);
    var aro = new T.Mesh(new T.RingGeometry(.895, 1, 200, 1), oro2); aro.position.z = .035; medalla.add(aro);
    [[.99, .045], [.895, .024]].forEach(function (a) { var t = new T.Mesh(new T.TorusGeometry(a[0], a[1], 16, 220), oro2); t.position.z = .05; medalla.add(t); });
    for (i = 0; i < 90; i++) { var an = i / 90 * Math.PI * 2, b = new T.Mesh(new T.SphereGeometry(.014, 10, 8), oro2); b.position.set(Math.cos(an) * .945, Math.sin(an) * .945, .05); medalla.add(b); }
    var arg = new T.Mesh(new T.TorusGeometry(.14, .037, 16, 60), oro2); arg.position.set(0, 1.11, -.03); medalla.add(arg);
    // la vuelta, en esmalte rojo sobre el relieve
    var v = [];
    R5.forEach(function (q2) { var mx = (q2.x - CX) / RAD, my = -(q2.z - CZ) / RAD, rr = Math.hypot(mx, my); v.push(V(mx, my, .048 + escalon(cl((suave(q2.x, q2.z) - 1450) / 1750)) * .15 * (1 - sm(.76, .895, rr)))); });
    medalla.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(v, true, 'centripetal'), 1400, .015, 10, true), new T.MeshStandardMaterial({ color: 0xff2a10, emissive: 0xc01803, metalness: .3, roughness: .3, envMap: ENV, envMapIntensity: .7 })));
  })();
  var SMed = new T.Scene(); SMed.add(medalla);
  SMed.add(new T.HemisphereLight(0xb8c6ea, 0x3a2414, .55));
  var k1 = new T.DirectionalLight(0xffe2b4, 1.5); k1.position.set(-3, 2.2, 1.6); SMed.add(k1);
  var k2 = new T.DirectionalLight(0x86a8ff, .9); k2.position.set(3, -.6, 1); SMed.add(k2);
  var k3 = new T.DirectionalLight(0xffc77e, 0); k3.position.set(-.25, .2, 1); SMed.add(k3);

  /* ======================================================================= GLOBO (estudio) */
  var SE = new T.Scene();
  var rtOpts = function (ms) { return { type: T.HalfFloatType, samples: ms || 0, depthBuffer: !!ms }; };
  var rtIn = new T.WebGLRenderTarget(W, H, rtOpts(4));
  var rtA = new T.WebGLRenderTarget(W, H, rtOpts(4));
  var UG = { map: { value: rtIn.texture }, k: { value: 1 }, c: { value: new T.Vector2(.5, .5) }, r: { value: new T.Vector2(.3, .2) }, expo: { value: 1 } };
  var vidrio = new T.Mesh(new T.SphereGeometry(10, 160, 120), new T.ShaderMaterial({
    uniforms: UG,
    vertexShader: 'varying vec3 n; varying vec3 v; varying vec3 wn; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=-p.xyz; wn=normalize(position); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform sampler2D map; uniform float k,expo; varying vec3 n; varying vec3 v; varying vec3 wn;' +
      'float caja(vec2 p, vec2 b, float s){ vec2 d=abs(p)-b; return 1.-smoothstep(0.,s,length(max(d,0.))+min(max(d.x,d.y),0.)); }' +
      'void main(){ vec3 N=normalize(n), V=normalize(v); float nv=clamp(dot(N,V),0.,1.); vec2 uv=gl_FragCoord.xy/vec2(1080.,1920.);' +
      ' float e=pow(1.-nv,1.6); vec2 off=N.xy*vec2(1.,.5625)*(e*.14-.022*nv)*k;' +
      ' vec3 c; c.r=texture2D(map,uv+off*1.05).r; c.g=texture2D(map,uv+off).g; c.b=texture2D(map,uv+off*.95).b;' +
      ' c*=1.-pow(1.-nv,2.4)*.35*k;' +
      ' float fr=pow(1.-nv,3.2); c+=vec3(.55,.68,.95)*fr*.9*k;' +
      ' vec3 rf=reflect(-V,N);' +
      ' float a=atan(rf.x,rf.z), b=asin(clamp(rf.y,-1.,1.));' +
      ' float l1=caja(vec2(a+1.08,b-.42),vec2(.10,.42),.14); float l2=caja(vec2(a-1.35,b-.1),vec2(.025,.6),.06); float l3=caja(vec2(a+.62,b-.78),vec2(.09,.05),.1);' +
      ' c+=(vec3(1.,.95,.86)*l1*.34+vec3(.75,.84,1.)*l2*.5+vec3(1.)*l3*.75)*k;' +
      ' c+=vec3(.9,.95,1.)*smoothstep(.09,.0,abs(nv-.11))*smoothstep(-.2,.7,N.y-N.x*.3)*.34*k;' +
      ' gl_FragColor=vec4(c*expo,1.); }'
  }));
  SE.add(vidrio);
  var base = new T.Group(); SE.add(base);
  var matBase = new T.MeshStandardMaterial({ color: 0x3a3c41, metalness: .92, roughness: .27, envMap: ENV, envMapIntensity: 1.15 });
  var perfil = [[0, -16.2], [8.4, -16.2], [9.0, -15.9], [9.15, -15.3], [8.8, -14.8], [8.9, -14.4], [8.35, -13.9], [7.9, -12.4], [7.75, -10.8], [8.05, -10.1], [8.45, -9.8], [8.5, -9.2], [8.1, -8.75], [7.55, -8.4], [7.35, -7.6], [7.05, -7.15], [6.7, -7.2], [6.55, -7.6]].map(function (a) { return new T.Vector2(a[0], a[1]); });
  base.add(new T.Mesh(new T.LatheGeometry(perfil, 160), matBase));
  var matAro = new T.MeshBasicMaterial({ color: 0x000000 });
  var aroLuz = new T.Mesh(new T.TorusGeometry(7.08, .06, 10, 200), matAro); aroLuz.rotation.x = Math.PI / 2; aroLuz.position.y = -7.1; base.add(aroLuz);
  var filete = new T.Mesh(new T.TorusGeometry(8.52, .09, 12, 200), new T.MeshStandardMaterial({ color: 0xecece8, metalness: 1, roughness: .2, envMap: ENV })); filete.rotation.x = Math.PI / 2; filete.position.y = -9.5; base.add(filete);
  var sombraB = new T.Mesh(new T.PlaneGeometry(46, 46), new T.MeshBasicMaterial({ map: HALO, color: 0x2a2320, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sombraB.rotation.x = -Math.PI / 2; sombraB.position.y = -16.3; SE.add(sombraB);
  SE.add(new T.HemisphereLight(0x8fa0c0, 0x0a0a0b, .3));
  var lb1 = new T.DirectionalLight(0xffe6c8, .9); lb1.position.set(-8, 4, 8); SE.add(lb1);

  /* ======================================================================= POSPROCESO */
  var camP = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sP = new T.Scene();
  var quad = new T.Mesh(new T.PlaneGeometry(2, 2)); sP.add(quad);
  var VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
  function paso(mat, dest) { quad.material = mat; R.setRenderTarget(dest); R.render(sP, camP); }
  var niveles = [2, 4, 8, 16, 32].map(function (d) { var o = { type: T.HalfFloatType, depthBuffer: false }; return { a: new T.WebGLRenderTarget(W / d, Math.round(H / d), o), b: new T.WebGLRenderTarget(W / d, Math.round(H / d), o) }; });
  var mBaja = new T.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new T.Vector2() }, um: { value: 0 } }, vertexShader: VS, depthTest: false,
    fragmentShader: 'uniform sampler2D t; uniform vec2 px; uniform float um; varying vec2 u; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec3 s=texture2D(t,u+vec2(i,j)*px).rgb; float l=max(s.r,max(s.g,s.b)); s*=um>0.?smoothstep(um,um+.5,l):1.; c+=s*(i==0?2.:1.)*(j==0?2.:1.);} gl_FragColor=vec4(c/16.,1.); }' });
  function desenfoque(src, um) { niveles.forEach(function (n, i) { mBaja.uniforms.t.value = src; mBaja.uniforms.px.value.set(1.3 / n.a.width, 1.3 / n.a.height); mBaja.uniforms.um.value = i ? 0 : um; paso(mBaja, n.a); mBaja.uniforms.t.value = n.a.texture; mBaja.uniforms.um.value = 0; paso(mBaja, n.b); src = n.b.texture; }); }
  var rtFondo = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: true });
  var mFondo = new T.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, n: { value: null }, f: { value: 0 }, k: { value: .55 }, dy: { value: 0 } }, vertexShader: VS, depthTest: false,
    fragmentShader: 'uniform sampler2D a,b,n; uniform float f,k,dy; varying vec2 u; void main(){ float yy=u.y+dy; vec2 s=vec2(u.x,yy>1.?2.-yy:yy); vec3 c=mix(mix(texture2D(a,s).rgb,texture2D(b,s).rgb,.4)*k,texture2D(n,s).rgb,f); float d=length((u-vec2(.5,.54))*vec2(1.,1.5)); c+=vec3(.5,.28,.1)*exp(-d*d*9.)*.22*(1.-f); gl_FragColor=vec4(c,1.); }' });
  var mFin = new T.ShaderMaterial({ depthTest: false, vertexShader: VS,
    uniforms: { t: { value: rtA.texture }, b0: { value: niveles[0].b.texture }, b1: { value: niveles[1].b.texture }, b2: { value: niveles[2].b.texture }, b3: { value: niveles[3].b.texture }, b4: { value: niveles[4].b.texture }, velo: { value: 0 }, abre: { value: 0 }, atenua: { value: 1 }, flash: { value: 0 }, fc: { value: new T.Vector2(.5, .5) }, tt: { value: 0 }, expo: { value: 1 } },
    fragmentShader: 'uniform sampler2D t,b0,b1,b2,b3,b4; uniform float velo,abre,atenua,flash,tt,expo; uniform vec2 fc; varying vec2 u;' + NOISE +
      'void main(){ vec2 q=u-.5; vec2 d=q*dot(q,q)*.006; vec3 c=vec3(texture2D(t,u+d).r,texture2D(t,u).g,texture2D(t,u-d).b);' +
      ' float linea=smoothstep(.45,.9,c.r-c.g);' +
      ' c*=mix(atenua,1.,linea);' +
      ' vec3 bl=texture2D(b0,u).rgb*.42+texture2D(b1,u).rgb*.34+texture2D(b2,u).rgb*.28+texture2D(b3,u).rgb*.22+texture2D(b4,u).rgb*.2; c+=bl*.62*mix(.75,1.,atenua);' +
      ' vec2 p=vec2(u.x,u.y*1.7778); float n=fbm(p*3.2+vec2(tt*.21,-tt*.11))*.65+fbm(p*9.+vec2(-tt*.3,tt*.2))*.35;' +
      ' float m=velo*smoothstep(abre*1.25-.35,abre*1.25+.05,n+length((u-.5)*vec2(1.,1.4))*.35);' +
      ' vec3 niebla=vec3(.50,.57,.73)*(.55+.75*n); c=mix(c,niebla,clamp(m,0.,1.)*.9);' +
      ' vec2 f=(u-fc)*vec2(1.,1.7778); c+=vec3(1.9,.75,.45)*flash*exp(-dot(f,f)*26.)+vec3(1.,.8,.6)*flash*exp(-dot(f,f)*2.5)*.3;' +
      ' c*=expo; c=mix(c,.82+.18*(1.-exp(-(c-.82)/.3)),step(.82,c));' +
      ' c+=(hs(u*vec2(1080.,1920.)+fract(tt))-.5)/255.; gl_FragColor=vec4(c,1.); }' });

  /* ======================================================================= CÁMARA Y TOMAS */
  var cam = new T.PerspectiveCamera(36, W / H, .1, 900);
  function poner(pos, mira, fov, cx, cy) { // cx,cy: píxel donde cae el punto mirado
    cam.position.copy(pos); cam.up.set(0, 1, 0); cam.fov = fov; cam.lookAt(mira);
    cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); cam.updateMatrixWorld();
  }
  function orbita(mira, dist, el, az) { return V(mira.x + dist * Math.cos(el) * Math.sin(az), mira.y + dist * Math.sin(el), mira.z + dist * Math.cos(el) * Math.cos(az)); }
  function proyectar(p) { var v = p.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
  var GR = Math.PI / 180;

  function tipBarrio(t) { return RUTA_B.getPointAt(cl(largoB(t) / LB)); }
  function prepararBarrio(t, enGlobo) {
    GB.visible = true;
    var eg = lerp(1.2, 1, sm(2.15, 3.5, t)); GB.scale.set(eg, eg, eg); GB.position.set(0, PISO * (1 - eg), -.6 * (eg - 1)); GB.updateMatrixWorld(true);
    var tip = lineaB(largoB(t) / LB, enGlobo ? 1.3 : 1 + .6 * sm(6.3, 7.3, t)).clone(); GB.localToWorld(tip); UB.tip.value.copy(tip);
    UB.cubre.value = sm(6.9, 10.6, t); MLINEA.depthTest = !(t > 6.6 && !enGlobo); /* bajo la nieve solo queda la línea, entera */ UB.clip.value = enGlobo ? 9.98 : 1000; MLINEA.uniforms.clip.value = enGlobo ? 9.8 : 1000;
    casas.forEach(function (c) {
      c.visible = !enGlobo || Math.hypot(c.position.x * eg, c.position.z * eg - .6 * (eg - 1)) < 8.5;
      if (c.userData.pool) c.userData.pool.material.opacity = 1 - sm(7.2, 9.8, t);
      if (c.userData.halo) c.userData.halo.material.opacity = .55 * (1 - sm(7.6, 10.4, t));
    });
    mont.visible = enGlobo; domo.scale.setScalar(enGlobo ? 9.9 : 90); domo.position.set(0, 0, 0);
    if (!enGlobo) domo.position.copy(cam.position);
    var cg = coposG.material.uniforms, giro = 8.5 * (1 - Math.exp(-t / 1.7)) + .22 * t, caida = 7 * (1 - Math.exp(-t / 2)) + .9 * t;
    cg.t.value = t; cg.giro.value = giro; cg.caida.value = caida; cg.tip.value.copy(tip); cg.pix.value = H / 2 / Math.tan(cam.fov * GR / 2); cg.tam.value = enGlobo ? 2.0 : 1; cg.op.value = enGlobo ? 1 : 1 - sm(3.6, 5, t);
    var cb = coposB.material.uniforms; coposB.visible = !enGlobo;
    cb.t.value = t; cb.caida.value = t * 1.5 + sm(6.5, 11, t) * 3; cb.tip.value.copy(tip); cb.pix.value = cg.pix.value; cb.centro.value.set(tip.x, PISO + 7, tip.z); cb.rad.value = 9; cb.op.value = enGlobo ? 0 : sm(3.3, 4.4, t); cb.tam.value = 1 + sm(7, 10.5, t) * .9;
    coposB.geometry.setDrawRange(0, Math.round(lerp(2100, 5200, sm(6.5, 9.8, t))));
    return tip;
  }

  // --- cámara del gancho y entrada al vidrio (0 - 3.7 s) y del barrio (3.7 - 11 s)
  function camaraGlobo(dist, el, az, miraY, cy, fov) { var m = V(0, miraY, 0); poner(orbita(m, dist, el, az), m, fov || 34, 540, cy); }
  function camaraBarrio(t) {
    var tip = tipBarrio(t - .25), tip2 = tipBarrio(t + .25), c = tip.clone().add(tip2).multiplyScalar(.5);
    var m, dist, el, az, cy;
    // sigue la punta desde arriba y, cuando entra el celular, se pone de costado a la calle
    var lado = sm(5.6, 7.1, t);
    m = V(c.x + lerp(0, .9, lado), PISO + .2, lerp(c.z - .5, -6.5, lado));
    dist = claves([[3.7, 13.5], [6, 12], [7.2, 13], [11, 15]], t); el = claves([[3.7, 40], [6, 45], [7.2, 36], [11, 42]], t) * GR;
    az = claves([[3.7, -10], [5, 16], [6, 6], [7.2, 0], [11, -5]], t) * GR;
    cy = claves([[3.7, 900], [5.6, 960], [6.9, 370], [11, 370]], t);
    return { pos: orbita(m, dist, el, az), mira: m, fov: 38, cy: cy };
  }
  var E0 = 2.0, E1 = 3.75;
  function tomaBarrio(t) {
    var interior = t >= E1 - .35;
    var g = { dist: claves([[0, 74], [1, 69], [2, 63]], t), el: 24 * GR, az: (-14 + t * 4) * GR };
    if (t < E0) { camaraGlobo(g.dist, g.el, g.az, -2.4, 870); }
    else {
      var b = camaraBarrio(t), k = sm(E0, E1 + .55, t), kk = k * k * (3 - 2 * k);
      var m0 = V(0, -2.4, 0), p0 = orbita(m0, 63, 24 * GR, -6 * GR);
      var mira = m0.clone().lerp(b.mira, sm(E0, E1, t));
      // interpolación en distancia logarítmica: avance con peso, sin saltos
      var v0 = p0.clone().sub(m0), v1 = b.pos.clone().sub(b.mira), d = Math.exp(lerp(Math.log(v0.length()), Math.log(v1.length()), kk));
      var dir = v0.normalize().lerp(v1.normalize(), kk).normalize();
      poner(mira.clone().addScaledVector(dir, d), mira, lerp(34, b.fov, kk), 540, lerp(870, b.cy, kk));
    }
    var dCentro = cam.position.length();
    return { globo: dCentro > 12.5 && t < 5, k: sm(17, 46, dCentro) };
  }

  // --- montaña (11 - 24.5 s)
  var CM = V(-.55, .25, .2);
  function azDeTip(t) { var sx = 0, sz = 0; for (var k = -6; k <= 6; k++) { var p = RUTA_M.getPointAt(cl(FR(t + k * .22))); var x = p.x - CM.x, z = p.z - CM.z, l = Math.hypot(x, z) || 1; sx += x / l; sz += z / l; } return Math.atan2(sx, sz); }
  var EXPO = [[11, 1.04], [13, 1.04], [15, 1.17], [17.2, 1.02], [19.75, 1.09], [20.75, 1.03], [21.5, 1.07], [22, 1.11], [23, 1.14], [24.5, 1.2]];
  function camaraMont(t) {
    var az = azDeTip(t);
    var dist = claves([[11, 29], [13.5, 22.5], [18, 23], [22, 24], [24, 21], [24.8, 13]], t), el = claves([[11, 46], [13.6, 42], [16.5, 32], [18, 32], [19.4, 41], [20.3, 48], [21.2, 47], [22.4, 32], [24.8, 24]], t) * GR;
    var m = CM.clone(), tip = RUTA_M.getPointAt(cl(FR(t)));
    var k = sm(23.6, 24.9, t); m.lerp(tip, k);
    poner(orbita(m, dist, el, az), m, 40, 540, lerp(1000, 900, k));
    return az;
  }
  function prepararMont(t, mini) {
    var u = UM; u.t.value = t;
    var tip = lineaM(mini ? 1 : FR(t), mini ? 1.3 : 1); u.tip.value.copy(tip);
    fantasma.visible = !mini; u.tinte.value = mini ? .25 : .9; u.expo.value = mini ? 1 : claves(EXPO, t); u.esc.value.set(1, 1, 1);
    if (!mini) {
      GM.position.set(0, 0, 0); GM.scale.set(1, 1, 1); GM.updateMatrixWorld(true);
      faldon.visible = false; alumbrar(); u.cam.value.copy(cam.position); u.clip.value = 1000; u.niebla.value = 1; u.centro.value.set(0, 0, 0);
      cieloM.visible = true; cieloM.position.copy(cam.position);
      // la luna queda siempre arriba a la derecha del cuadro, sobre las cumbres
      var v = V(.5, .555, .5).unproject(cam).sub(cam.position).normalize(); cieloM.material.uniforms.ld.value.copy(v);
      haces.visible = true; coposM.visible = true; MLINEA.uniforms.k.value = 1;
      var nv = 0; [[0, 0], [.05, 0], [-.05, 0], [0, .05], [0, -.05]].forEach(function (o) { if (seVe(tip.clone().add(V(o[0], .06, o[1])))) nv++; }); lineaM.brillo(nv / 5);
      var c = coposM.material.uniforms, f = V(0, 0, -1).applyQuaternion(cam.quaternion);
      c.t.value = t; c.caida.value = t * 1.1; c.centro.value.copy(cam.position).addScaledVector(f, 7); c.rad.value = 5; c.pix.value = H / 2 / Math.tan(cam.fov * GR / 2); c.op.value = .85; c.tam.value = .9; c.tip.value.set(0, -99, 0);
    }
  }
  // la luna alumbra siempre desde arriba a la derecha del cuadro: la exposición no cambia al girar
  function alumbrar() { UM.luna.value.set(.66, .60, .28).normalize().applyQuaternion(cam.quaternion); }
  var S = 1.28, SY = 2.3;
  // faldón de nieve y roca: cierra el borde recortado del relieve hasta el piso del globo, con el mismo material y luz
  var faldon = (function () {
    var NA = 900, NF = 40, RV = 9.83, YQ = -5.1, RQ = 8.3, r = azar(515), tab = [], i, j;
    for (i = 0; i < 4096; i++) tab.push(r());
    function nz2(x, y) { var i0 = Math.floor(x), j0 = Math.floor(y), f = x - i0, g = y - j0; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
      var at = function (a, b) { return tab[((b & 63) * 64 + (a & 63))]; };
      return lerp(lerp(at(i0, j0), at(i0 + 1, j0), f), lerp(at(i0, j0 + 1), at(i0 + 1, j0 + 1), f), g); }
    function suelo2(d, a) { // altura del relieve en coordenadas del globo (null fuera del mapa)
      var lx = d * Math.cos(a) / S + CM.x, lz = d * Math.sin(a) / S + CM.z;
      return Math.abs(lx) > KM / 2 || Math.abs(lz) > KM / 2 ? null : -2.7 + SY * alto(lx, lz);
    }
    var pos = [], fin = [], idx = [];
    for (i = 0; i <= NA; i++) {
      var an = (i % NA) / NA * Math.PI * 2, R0 = 5, y0 = -3.5;
      for (var d = 5; d < 10; d += .01) { var y = suelo2(d, an); if (y === null) break; if (d * d + y * y < 9.85 * 9.85) { R0 = d; y0 = y; } }
      for (j = 0; j <= NF; j++) {
        var v = j / NF, yq = Math.min(YQ, y0 - .6), y1 = lerp(y0, yq, v), rr = lerp(R0, RQ, v);
        // contrafuertes y canales
        var onda = (Math.abs(nz2(an * 11, v * 2) - .5) - .22) * 1.6 + (nz2(an * 33, v * 7) - .5) * .5;
        rr += onda * Math.sin(Math.PI * Math.min(1, v * 1.15));
        rr = Math.min(rr, Math.sqrt(Math.max(1, RV * RV - y1 * y1)));
        var t2 = suelo2(rr, an); if (j && t2 !== null) y1 = Math.min(y1, t2 - .04); // nunca asoma por encima del relieve
        pos.push(rr * Math.cos(an) / S + CM.x, (y1 + 2.7) / SY, rr * Math.sin(an) / S + CM.z); fin.push(v);
      }
    }
    for (i = 0; i < NA; i++) for (j = 0; j < NF; j++) { var p0 = i * (NF + 1) + j, p1 = p0 + 1, p2 = p0 + NF + 1, p3 = p2 + 1; idx.push(p0, p2, p1, p1, p2, p3); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    var n = g.attributes.position.count, nn = g.attributes.normal, som = new Float32Array(n), cav = new Float32Array(n), llano = new Float32Array(n);
    for (i = 0; i < n; i++) { som[i] = 1; llano[i] = cl(Math.abs(nn.getY(i)) * .5 + .46 + (nz2(pos[i * 3] * 3, pos[i * 3 + 2] * 3) - .5) * .5); if (nn.getY(i) < 0) nn.setXYZ(i, nn.getX(i), -nn.getY(i), nn.getZ(i)); }
    g.setAttribute('som', new T.BufferAttribute(som, 1)); g.setAttribute('cav', new T.BufferAttribute(cav, 1)); g.setAttribute('llano', new T.BufferAttribute(llano, 1)); g.setAttribute('fin', new T.Float32BufferAttribute(fin, 1));
    var m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: UM, side: T.DoubleSide,
      vertexShader: 'attribute float fin; varying float fn; ' + matTerr.vertexShader.replace('void main(){', 'void main(){ fn=fin;'),
      fragmentShader: 'varying float fn; ' + matTerr.fragmentShader.replace('gl_FragColor=vec4(c*expo,1.);', 'gl_FragColor=vec4(mix(c*expo,vec3(.2,.247,.372),smoothstep(.45,.97,fn)),1.);') }));
    m.visible = false; GM.add(m); return m;
  })();
  // miniatura dentro del globo: 1 km = S unidades; recorte esférico
  function miniatura(t) {
    GM.scale.set(S, SY, S); GM.position.set(-CM.x * S, -2.7, -CM.z * S); GM.updateMatrixWorld(true);
    UM.centro.value.set(0, 0, 0); UM.clip.value = 9.85; UM.niebla.value = 0; UM.esc.value.set(1, SY / S, 1); lineaM.brillo(1); fantasma.visible = false;
    alumbrar();
    // la cámara en coordenadas del relieve (para el borde de luz)
    UM.cam.value.set((cam.position.x - GM.position.x) / S, (cam.position.y - GM.position.y) / SY, (cam.position.z - GM.position.z) / S);
    cieloM.visible = false; haces.visible = false; coposM.visible = false;
    faldon.visible = cam.position.length() > 12.5;
  }
  // fondo del globo con las montañas: el mismo domo nocturno
  var domo2 = new T.Mesh(domo.geometry, domoMat); domo2.scale.setScalar(9.9); domo2.renderOrder = -5; SM.add(domo2);
  var mont2 = new T.Mesh(mont.geometry, new T.MeshBasicMaterial({ color: 0x47536f, map: texNieve })); mont2.position.copy(mont.position); SM.add(mont2);
  var copos2 = Copos(2200, 12, 'globo'); SM.add(copos2);
  var medY = 4.1, medS = 1.28;

  function render(esc, dest, limpiar) { R.setRenderTarget(dest); R.setClearColor(limpiar == null ? 0x0a0a0b : limpiar, 1); R.clear(); R.render(esc, cam); }
  function encima(esc, dest) { R.setRenderTarget(dest); R.clearDepth(); R.render(esc, cam); }

  function uniformesVidrio(k) { UG.k.value = k; }

  var MUESTRAS = []; for (var mx = -8; mx <= 8; mx += .22) for (var mz = -8; mz <= 8; mz += .22) MUESTRAS.push(V(mx, alto(mx, mz), mz));
  function bajada() { // píxeles que hay que bajar el relieve para que su punto más alto quede en y = 1300
    var min = 1300, q = V(0, 0, 0);
    MUESTRAS.forEach(function (m) {
      q.copy(m).applyMatrix4(GM.matrixWorld); if (q.length() > 9.85) return;
      q.applyMatrix4(cam.matrixWorldInverse); if (q.z > -.3) return; q.applyMatrix4(cam.projectionMatrix);
      var x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * H; if (x > -60 && x < W + 60 && y < min) min = Math.max(y, -900);
    });
    return 1300 - min;
  }
  function fondoMont(dest, baja, conBase) { // cielo en su sitio; el relieve, desplazado hacia abajo
    var mb = mont2.visible;
    GM.visible = false; mont2.visible = false; render(SM, dest, 0x060a16);
    GM.visible = true; mont2.visible = mb; var dv = domo2.visible, cv2 = copos2.visible; domo2.visible = copos2.visible = false;
    var oy = cam.view.offsetY; cam.view.offsetY = oy - baja; cam.updateProjectionMatrix();
    R.setRenderTarget(dest); R.clearDepth(); R.render(SM, cam);
    cam.view.offsetY = oy; cam.updateProjectionMatrix(); domo2.visible = dv; copos2.visible = cv2;
  }

  // pose del tramo final
  function poseFinal(t) {
    var sale = sm(27.9, 30.6, t), kk = sale * sale * (3 - 2 * sale), baja = sm(32.35, 33.15, t);
    var mira = V(0, lerp(medY + .12, -2.6, kk), 0);
    var dist = Math.exp(lerp(Math.log(claves([[24.5, 11.2], [25.4, 9.4], [27.9, 8.9]], t)), Math.log(claves([[30.6, 74], [33, 80], [36, 84]], t)), kk)) * lerp(1, 1.1, baja);
    var el = lerp(10, 20, kk) * GR, az = claves([[24.5, -8], [28, 8], [30.6, 2], [36, -7]], t) * GR;
    poner(orbita(mira, dist, el, az), mira, lerp(36, 34, kk), 540, lerp(lerp(850, 860, kk), 1390, baja));
    return { kk: kk, el: el, az: az };
  }
  window.lienzoRender = function (t) {
    var F = mFin.uniforms; F.tt.value = t; F.velo.value = 0; F.abre.value = 0; F.atenua.value = 1; F.flash.value = 0; F.expo.value = 1; UG.expo.value = 1;
    matAro.color.setRGB(0, 0, 0); MLINEA.uniforms.k.value = 1; MLINEA.depthTest = true; MLINEA.uniforms.clip.value = 1000;
    var bloomSrc = rtA.texture;
    if (t < 11.02) {
      var tb = tomaBarrio(t);
      prepararBarrio(t, tb.globo);
      if (tb.globo) {
        render(SB, rtIn, 0x060a16);
        uniformesVidrio(tb.k); base.visible = true; sombraB.visible = true;
        render(SE, rtA);
      } else render(SB, rtA, 0x060a16);
      F.atenua.value = 1 - .68 * sm(6.3, 7, t) * (1 - sm(10.6, 11, t));
      F.velo.value = sm(10.25, 11, t); F.abre.value = 0;
    } else if (t < 24.55) {
      camaraMont(t); prepararMont(t, false);
      domo2.visible = mont2.visible = copos2.visible = false; pueblos.visible = true;
      render(SM, rtA, 0x0a1020);
      F.velo.value = 1 - sm(12.1, 12.7, t); F.abre.value = .24 + .76 * (1 - Math.pow(1 - cl((t - 11.02) / 1.5), 2));
      F.flash.value = sm(23.95, 24.55, t) * 1.25;
      var pr = proyectar(RUTA_M.getPointAt(cl(FR(t)))); F.fc.value.set(pr[0] / W, 1 - pr[1] / H);
    } else {
      // 24.55 en adelante: un solo plano. La cámara está dentro del globo, frente a la medalla, y retrocede.
      var pf = poseFinal(t), kk = pf.kk, el = pf.el, az = pf.az;
      var calor = sm(24.55, 25.0, t) * (1 - sm(27.9, 28.9, t));
      medalla.userData.oro.calor.value = calor; medalla.userData.oro.barrido.value = -2 + 4 * (((t - 24.9) / 1.4) % 1 + 1) % 1; k3.intensity = .45 * calor;
      var foco = sm(29.8, 30.5, t);
      mFondo.uniforms.f.value = foco; mFondo.uniforms.dy.value = 0; mFondo.uniforms.k.value = lerp(.6, 1.22, sm(27.9, 28.6, t));
      var enGlobo = cam.position.length() > 12.5;
      miniatura(t); UM.expo.value = lerp(.56, 1, sm(28.8, 30.6, t)); lineaM(1, 1); UM.tip.value.copy(RUTA_M.getPointAt(1)); UM.tinte.value = .25;
      pueblos.visible = false;
      domo2.visible = true; mont2.visible = enGlobo; copos2.visible = true;
      domo2.scale.setScalar(enGlobo ? 9.9 : 60); if (!enGlobo) domo2.position.copy(cam.position); else domo2.position.set(0, 0, 0);
      var c2 = copos2.material.uniforms; c2.t.value = t; c2.giro.value = .25 * (t - 24) + 2.4 * (1 - Math.exp(-Math.max(0, t - 29) / 1.3)); c2.caida.value = 1.3 * (t - 24) - .6 * Math.max(0, t - 31); c2.pix.value = H / 2 / Math.tan(cam.fov * GR / 2); c2.tam.value = enGlobo ? 1.7 : .9; c2.op.value = enGlobo ? 1 - .35 * sm(31, 33, t) : .55;
      // medalla
      var mt = t - 24.55, aparece = 1 - Math.pow(1 - cl(mt / .9), 3);
      medalla.position.set(0, medY + Math.sin(t * 1.3) * .08, 0);
      medalla.scale.setScalar(lerp(medS, 2.3, kk) * (.35 + .65 * aparece));
      medalla.rotation.set(-el * .5, az + Math.sin(mt * .9) * .34 + (1 - aparece) * .9, 0);
      // el relieve se suelta antes de que el globo se vea entero; desde 29,5 queda apoyado en su sitio (no depende del foco)
      var baja = t > 27.5 && t < 29.5 ? bajada() * sm(27.5, 28.3, t) * (1 - sm(28.9, 29.5, t)) : 0;
      if (!enGlobo) {
        fondoMont(rtIn, baja);
        desenfoque(rtIn.texture, 0);
        mFondo.uniforms.a.value = niveles[0].b.texture; mFondo.uniforms.b.value = niveles[2].b.texture; mFondo.uniforms.n.value = rtIn.texture;
        paso(mFondo, rtA); encima(SMed, rtA);
      } else {
        if (foco < 1) {
          fondoMont(rtFondo, baja); desenfoque(rtFondo.texture, 0);
          mFondo.uniforms.a.value = niveles[0].b.texture; mFondo.uniforms.b.value = niveles[2].b.texture; mFondo.uniforms.n.value = rtFondo.texture;
          R.setRenderTarget(rtIn); R.clear(); paso(mFondo, rtIn);
        } else render(SM, rtIn, 0x060a16);
        encima(SMed, rtIn);
        uniformesVidrio(sm(14, 40, cam.position.length())); base.visible = true; sombraB.visible = true;
        matAro.color.setRGB(0, 0, 0);
        render(SE, rtA);
      }
      F.flash.value = 1.25 * (1 - sm(24.55, 25.05, t)); F.fc.value.set(.5, 1 - 850 / H);
    }
    desenfoque(rtA.texture, .92);
    paso(mFin, null);
  };

  // medidas para ubicar rótulos en pantalla (solo para preparar la composición)
  window.lienzoMedir = function (t) {
    window.lienzoRender(t);
    if (t >= 11.02 && t < 24.55) return proyectar(RUTA_M.getPointAt(cl(FR(t))));
    var p = []; [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach(function (a) { p.push(proyectar(V(7.08 * Math.sin(a + cam.rotation.y), -7.1, 7.08 * Math.cos(a + cam.rotation.y)))); });
    return p;
  };

  window.lienzoVisible = function (t) {
    camaraMont(t); var f = FR(t), L = RUTA_M.getLength(), r = '';
    for (var i = 0; i <= 20; i++) r += seVe(RUTA_M.getPointAt(cl(f - i * .1 / L)).add(V(0, .05, 0))) ? '1' : '0';
    return r;
  };
  // borde delantero del filete de la base, en pantalla (de izquierda a derecha)
  window.lienzoFilete = function (t) {
    var pf = poseFinal(t), p = [];
    for (var i = 0; i <= 90; i++) { var a = pf.az - Math.PI / 2 + i / 90 * Math.PI; p.push(proyectar(V(8.6 * Math.sin(a), -9.47, 8.6 * Math.cos(a)))); }
    return p;
  };

  // portada: solo la medalla, sobre negro liso (con el canal alfa apagado: la página la recorta con luz)
  window.lienzoMedalla = function () {
    var c = new T.PerspectiveCamera(28, W / H, .1, 100); c.position.set(0, 0, 11.9); c.lookAt(0, 0, 0); c.setViewOffset(W, H, 0, 148, W, H);
    medalla.userData.oro.calor.value = .08; medalla.userData.oro.barrido.value = -3; k3.intensity = 0;
    medalla.position.set(0, 0, 0); medalla.scale.setScalar(1.02); medalla.rotation.set(-.06, -.16, 0);
    R.setRenderTarget(rtA); R.setClearColor(0x0a0a0b, 1); R.clear(); R.render(SMed, c);
    var F = mFin.uniforms; F.velo.value = 0; F.atenua.value = 1; F.flash.value = 0; F.expo.value = 1; F.tt.value = .5;
    desenfoque(rtA.texture, 1.1); paso(mFin, null);
  };
})();
