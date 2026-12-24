import io
def rep(f,a,b):
    s=io.open(f,encoding='utf-8',newline='').read(); assert s.count(a)==1,a
    io.open(f,'w',encoding='utf-8',newline='').write(s.replace(a,b))
F='compositions/lienzo.js'
rep(F,"var baja = t > 27.5 && foco < 1 ? bajada() * sm(27.5, 28.3, t) * (1 - foco) : 0;",
"// el relieve se suelta antes de que el globo se vea entero; desde 29,5 queda apoyado en su sitio (no depende del foco)\n      var baja = t > 27.5 && t < 29.5 ? bajada() * sm(27.5, 28.3, t) * (1 - sm(28.9, 29.5, t)) : 0;")
rep(F,"  var copos2 = Copos(2200, 12, 'globo'); SM.add(copos2);\n",
"""  var copos2 = Copos(2200, 12, 'globo'); SM.add(copos2);
  // faldón de nieve: une el borde recortado del relieve con el piso del globo (cuelga de mont2: aparece y se mueve con él)
  (function () {
    var NA = 720, NF = 24, RV = 9.83, YQ = -5.1, RQ = 8.3, r = azar(515), tab = [], i, j;
    for (i = 0; i < 4096; i++) tab.push(r());
    function nz2(x, y) { var i0 = Math.floor(x), j0 = Math.floor(y), f = x - i0, g = y - j0; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
      var at = function (a, b) { return tab[((b & 63) * 64 + (a & 63))]; };
      return lerp(lerp(at(i0, j0), at(i0 + 1, j0), f), lerp(at(i0, j0 + 1), at(i0 + 1, j0 + 1), f), g); }
    var borde = [];
    for (i = 0; i < NA; i++) {
      var a = i / NA * Math.PI * 2, R0 = 5, y0 = -3.5;
      for (var d = 5; d < 10; d += .02) {
        var x = d * Math.cos(a), z = d * Math.sin(a), lx = x / S + CM.x, lz = z / S + CM.z;
        if (Math.abs(lx) > KM / 2 || Math.abs(lz) > KM / 2) break;
        var y = -2.7 + SY * alto(lx, lz);
        if (d * d + y * y < 9.85 * 9.85) { R0 = d; y0 = y; }
      }
      borde.push([R0, y0]);
    }
    var pos = [], uv = [], idx = [];
    for (i = 0; i <= NA; i++) {
      var an = i / NA * Math.PI * 2, b = borde[i % NA];
      for (j = 0; j <= NF; j++) {
        var v = j / NF, yq = Math.min(YQ, b[1] - .6);
        var y1 = lerp(b[1] - .02, yq, v), rr = lerp(b[0] - .03, RQ, v);
        // ventisqueros: lomos y canales que bajan desde el borde
        var onda = (nz2(an * 9, v * 2.5) - .5) * .9 + (nz2(an * 26, v * 6) - .5) * .35;
        rr += onda * Math.sin(Math.PI * v) * .8;
        rr = Math.min(rr, Math.sqrt(Math.max(1, RV * RV - y1 * y1)));
        pos.push(rr * Math.cos(an), y1, rr * Math.sin(an)); uv.push(an * 2.2, v * 1.3);
      }
    }
    for (i = 0; i < NA; i++) for (j = 0; j < NF; j++) { var p0 = i * (NF + 1) + j, p1 = p0 + 1, p2 = p0 + NF + 1, p3 = p2 + 1; idx.push(p0, p2, p1, p1, p2, p3); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // luz de luna horneada por vértice; abajo llega al tono del piso
    var nn = g.attributes.normal, cols = [], L2 = V(.55, .7, .45).normalize(), piso = col(0x47536f), luz = col(0xaab8da), som = col(0x4a5a86);
    for (i = 0; i <= NA; i++) for (j = 0; j <= NF; j++) {
      var k = i * (NF + 1) + j, dif = cl((nn.getX(k) * L2.x + nn.getY(k) * L2.y + nn.getZ(k) * L2.z) * .9 + .25);
      var c = som.clone().lerp(luz, dif).multiplyScalar(.86 + .28 * nz2(i * .11, j * .45)).lerp(piso, sm(.45, 1, j / NF));
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    var faldon = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, map: texNieve, side: T.DoubleSide }));
    faldon.position.y = -mont2.position.y; mont2.add(faldon);
  })();
""")
rep('compositions/reel.js',"  var L = Linea(tl, root, { dur: DUR });\n",
"""  var L = Linea(tl, root, { dur: DUR });
  // sin fundido de entrada: el cuadro 0 ya está a brillo pleno (el cierre a negro del final se conserva)
  var negro = document.getElementById('negro');
  tl.getTweensOf(negro).forEach(function (w) { if (w.startTime() === 0) { w.kill(); tl.remove(w); } });
  gsap.set(negro, { opacity: 0 });
""")
