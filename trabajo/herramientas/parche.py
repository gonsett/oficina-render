import io
p='compositions/lienzo.js'; s=io.open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)

# ---- sombreado del terreno
rep("tinte: { value: .9 }, expo: { value: 1 }, foco: { value: 0 } };","tinte: { value: .9 }, expo: { value: 1 }, esc: { value: V(1, 1, 1) } };")
a=s.index("    fragmentShader: 'uniform vec3 cam,tip,centro,luna;")
b=s.index("      ' float dist=length(cam-p); float bajo=")
sh="""    fragmentShader: 'uniform vec3 cam,tip,centro,luna,esc; uniform float clip,niebla,t,tinte,expo; varying vec3 p; varying vec3 n; varying vec3 w; varying float s; varying float cv;' + NOISE +
      // roca: relieve y grietas proyectados en los tres ejes (sin estirar la textura en las paredes)
      'float pied(vec2 a){ float g=1.-smoothstep(0.,.075,abs(nz(a*vec2(3.6,2.4)+fbm(a*2.1)*1.7)-.5)); float g2=1.-smoothstep(0.,.09,abs(nz(a*vec2(8.,7.)+fbm(a*4.)*1.3+5.)-.5)); return fbm(a*2.6)*.62+nz(a*13.)*.16-g*.22-g2*.09; }' +
      'float tri(vec3 q, vec3 k){ return pied(q.zy)*k.x+pied(q.xz+31.)*k.y+pied(q.xy+17.)*k.z; }' +
      'void main(){ if(length(w-centro)>clip) discard; float m=p.y/' + EX.toFixed(2) + '*1000.+1800.;' +
      ' vec3 q=p*esc; vec3 gn=normalize(n); vec3 k=pow(abs(normalize(n/esc)),vec3(4.)); k/=k.x+k.y+k.z;' +
      ' float h0=tri(q,k); vec3 gr=vec3(tri(q+vec3(.03,0.,0.),k),tri(q+vec3(0.,.03,0.),k),tri(q+vec3(0.,0.,.03),k))-h0; gr/=.03; gr-=gn*dot(gr,gn);' +
      ' float ru=fbm(p.xz*3.);' +
      ' float nv=smoothstep(.50,.90,gn.y+(ru-.5)*.20+cv*.14);' +
      ' vec3 N=normalize(gn-gr*mix(.34,.05,nv));' +
      ' float veta=nz(vec2(m*.018+fbm(p.xz*1.7)*2.4,3.5));' +
      ' vec3 roca=vec3(.285,.295,.325)*(.80+.30*veta)*clamp(.45+h0*1.45,.45,1.45);' +
      ' vec3 nieve=vec3(.86,.91,1.0)*(.93+.10*fbm(p.xz*9.));' +
      ' vec3 alb=mix(roca,nieve,nv);' +
      ' float bosque=(1.-smoothstep(1980.,2120.,m+(ru-.5)*420.))*smoothstep(.52,.68,gn.y)*smoothstep(.38,.56,fbm(p.xz*2.4+4.));' +
      ' float puntos=nz(p.xz*46.); alb=mix(alb,mix(vec3(.05,.10,.12),vec3(.34,.41,.52),smoothstep(.55,.8,puntos)),bosque*.92);' +
      // una sola luz de luna fría; la sombra es azul
      ' vec3 ver=normalize(cam-p);' +
      ' float dif=max((dot(N,luna)+.22)/1.22,0.)*mix(.42,1.,s);' +
      ' float rel=max(dot(N,normalize(ver+vec3(0.,.35,0.))),0.);' +
      ' vec3 amb=mix(vec3(.10,.15,.27),vec3(.19,.28,.48),gn.y*.5+.5);' +
      ' vec3 c=alb*(amb*(.9+cv*.35)+vec3(.90,.95,1.04)*dif*.82+vec3(.20,.23,.30)*rel);' +
      ' c*=mix(.82,1.,smoothstep(1700.,2500.,m));' +
      ' float borde=pow(1.-max(dot(N,ver),0.),3.); c+=vec3(.08,.14,.28)*borde*(.2+nv*.35);' +
      ' float dl=length(p.xz-tip.xz); c+=vec3(.85,.08,.02)*exp(-dl*dl*7.)*tinte*(.35+alb.r*.65);' +
      ' float pico=max(c.r,max(c.g,c.b)); if(pico>.62) c*=(.62+.24*(1.-exp(-(pico-.62)/.3)))/pico;' +
"""
s=s[:a]+sh+s[b:]

# ---- ruta de montaña: curva continua y suave, apoyada en el relieve
rep("""  for (var it = 0; it < 3; it++) for (i = 1; i < pts.length - 1; i++) pts[i].y = Math.max(alto(pts[i].x, pts[i].z) + .04, (pts[i - 1].y + 2 * pts[i].y + pts[i + 1].y) / 4);
""","""  (function () { // se remuestrea a paso parejo y se suaviza: sin quiebres ni horquillas más cerradas que el grosor del tubo
    var c = new T.CatmullRomCurve3(pts.map(function (v) { return V(v.x, 0, v.z); }), false, 'centripetal'); c.arcLengthDivisions = 6000;
    var M = Math.ceil(c.getLength() / .03), a = c.getSpacedPoints(M);
    function gauss(lista, campo, sig) { var R2 = Math.ceil(sig * 3); return lista.map(function (v, i) { var s2 = 0, ws = 0, r = Math.min(R2, i, lista.length - 1 - i); for (var k = -r; k <= r; k++) { var g = Math.exp(-k * k / (2 * sig * sig)); s2 += lista[i + k][campo] * g; ws += g; } return s2 / ws; }); }
    var xs = gauss(a, 'x', 4.5), zs = gauss(a, 'z', 4.5);
    a.forEach(function (v, i) { v.x = xs[i]; v.z = zs[i]; var h = -9; for (var p = -1; p <= 1; p++) for (var q = -1; q <= 1; q++) h = Math.max(h, alto(v.x + p * .05, v.z + q * .05)); v.y = h + .07; });
    var ys = gauss(a, 'y', 6); a.forEach(function (v, i) { v.y = Math.max(ys[i], alto(v.x, v.z) + .075); });
    ys = gauss(a, 'y', 3); a.forEach(function (v, i) { v.y = ys[i]; });
    pts = a.filter(function (v, i) { return i % 3 === 0 || i === a.length - 1; });
  })();
""")
rep("var lineaM = Linea(GM, RUTA_M, 2400, .068);","""var MLINEAM = new T.ShaderMaterial({ uniforms: { k: MLINEA.uniforms.k, clip: { value: 1000 } }, vertexShader: MLINEA.vertexShader,
    fragmentShader: 'uniform float k,clip; varying vec3 n; varying vec3 w; void main(){ if(length(w)>clip) discard; float f=abs(dot(normalize(n),normalize(cameraPosition-w))); vec3 c=mix(vec3(1.75,.17,.06),vec3(2.35,.42,.17),smoothstep(.1,.9,f)); gl_FragColor=vec4(c*k,1.); }' });
  var lineaM = Linea(GM, RUTA_M, 2400, .066, MLINEAM);""")
rep("function Linea(padre, curva, segs, radio) {","function Linea(padre, curva, segs, radio, mat) {")
rep("var m = new T.Mesh(g, MLINEA);","var m = new T.Mesh(g, mat || MLINEA);")
rep("""    return function (f, esc) {
      f = cl(f);""","""    function pone(f, esc) {
      f = cl(f);""")
rep("""p2.scale.setScalar(radio * 6 * esc); return p;
    };
  }""","""p2.scale.setScalar(radio * 6 * esc); return p;
    }
    pone.brillo = function (v) { p1.material.opacity = .75 * v; p2.material.opacity = v; };
    return pone;
  }
  // ¿el relieve tapa este punto visto desde la cámara? (coordenadas del terreno)
  function seVe(p) {
    var d = cam.position.clone().sub(p), L = Math.min(d.length(), 14); d.normalize();
    for (var s = .08; s < L; s += .05) { var x = p.x + d.x * s, z = p.z + d.z * s; if (alto(x, z) > p.y + d.y * s + .005) return false; }
    return true;
  }""")

# ---- cámara: sube en el tramo del Pordoi
rep("el = claves([[11, 46], [13.6, 42], [16.5, 30], [18, 27], [22, 25], [24.8, 24]], t) * GR;",
    "el = claves([[11, 46], [13.6, 42], [16.5, 32], [18, 32], [19.4, 41], [20.3, 48], [21.2, 47], [22.4, 32], [24.8, 24]], t) * GR;")
rep("u.expo.value = mini ? 1 : claves([[11, 1.34], [13.8, 1.28], [16.5, 1.06], [24.5, 1]], t); u.foco.value = mini ? 0 : 1 - sm(14.6, 17, t);",
    "u.expo.value = mini ? 1 : claves(EXPO, t); u.esc.value.set(1, 1, 1);")
rep("""      haces.visible = true; coposM.visible = true; MLINEA.uniforms.k.value = 1;""","""      haces.visible = true; coposM.visible = true; MLINEA.uniforms.k.value = 1;
      var nv = 0; [[0, 0], [.05, 0], [-.05, 0], [0, .05], [0, -.05]].forEach(function (o) { if (seVe(tip.clone().add(V(o[0], .06, o[1])))) nv++; }); lineaM.brillo(nv / 5);""")
rep("  function camaraMont(t) {","  var EXPO = [[11, 1.15], [24.5, 1.15]];\n  function camaraMont(t) {")
rep("    UM.centro.value.set(0, 0, 0); UM.clip.value = 9.85; UM.niebla.value = 0;","    UM.centro.value.set(0, 0, 0); UM.clip.value = 9.85; UM.niebla.value = 0; UM.esc.value.set(1, SY / S, 1); lineaM.brillo(1);")

# ---- fondo del globo: desenfocado y por debajo de y=1280 hasta que el vidrio entra entero
rep("""  // pose del tramo final""","""  var MUESTRAS = []; for (var mx = -8; mx <= 8; mx += .22) for (var mz = -8; mz <= 8; mz += .22) MUESTRAS.push(V(mx, alto(mx, mz), mz));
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

  // pose del tramo final""")
rep("var foco = sm(29.0, 29.9, t);","var foco = sm(29.8, 30.5, t);")
rep("mFondo.uniforms.dy.value = .17 * sm(27.6, 28.5, t) * (1 - foco);","mFondo.uniforms.dy.value = 0;")
rep("""      var destino = enGlobo ? rtIn : rtA;
      if (!enGlobo) {
        render(SM, rtIn, 0x060a16);""","""      var baja = t > 27.5 && foco < 1 ? bajada() * sm(27.5, 28.3, t) * (1 - foco) : 0;
      if (!enGlobo) {
        fondoMont(rtIn, baja);""")
rep("render(SM, rtFondo, 0x060a16); desenfoque","fondoMont(rtFondo, baja); desenfoque")

# visibilidad de la cola de la línea (para comprobar)
rep("  // portada: solo la medalla","""  window.lienzoVisible = function (t) {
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

  // portada: solo la medalla""")
io.open(p,'w',encoding='utf-8',newline='').write(s)

# ---- cierre
p='compositions/reel.js'; s=io.open(p,encoding='utf-8').read()
a=s.index("  // filete metálico de la base ya bajado")
b=s.index("    letras.forEach(function (l, i) { var q = sm(33.8")
s=s[:a]+"""  // 1) se enciende el filete real de la base  2) se cierra en su lugar hasta un punto  3) el punto viaja a la última A
  var A1 = { x: 770, y: 952 + DY };
  var mk = function (tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); svg.appendChild(e); return e; };
  aro.remove(); svg.appendChild(halo);
  var filo = mk('path', { fill: 'none', stroke: '#ff3b1f', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0 }); filo.style.filter = 'drop-shadow(0 0 9px rgba(255,59,31,.95))';
  var filoLuz = mk('path', { fill: 'none', stroke: '#ffd9cf', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0 });
  var estela = []; for (var e0 = 0; e0 < 14; e0++) estela.push(mk('line', { stroke: '#ff3b1f', 'stroke-linecap': 'round', opacity: 0 }));
  var anillo = mk('circle', { fill: 'none', stroke: '#f4f4f2', 'stroke-width': 2.5, opacity: 0 }); svg.appendChild(pto);
  function bez(a, b, c, d, k) { var u = 1 - k; return u * u * u * a + 3 * u * u * k * b + 3 * u * k * k * c + k * k * k * d; }
  var VA = 33.46, LL = 33.93;
  cuadros.push(function (t) {
    var vivo = t >= 32.9 && window.lienzoFilete;
    var F = vivo ? window.lienzoFilete(t) : null, P0 = F ? F[F.length - 1] : [845, 1600];
    var cierra = sm(33.2, VA, t), ver = sm(32.9, 33.0, t) * (1 - sm(VA - .03, VA + .03, t));
    var d = F && cierra < 1 ? 'M' + F.slice(Math.floor(cierra * (F.length - 2))).map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') : '';
    [filo, filoLuz].forEach(function (f) { f.setAttribute('d', d); f.style.opacity = d ? ver : 0; });
    var viaje = function (tt) { var k = sm(VA, LL, tt); return [bez(P0[0], 1080, 1110, A1.x, k), bez(P0[1], 1390, 590, A1.y, k)]; };
    var c = viaje(t), punto = sm(33.34, VA, t);
    var golpe = t >= LL ? Math.exp(-(t - LL) * 6) : 0;
    estela.forEach(function (l, i) {
      var t1 = t - i * .007, t2 = t - (i + 1) * .007, a = viaje(t1), b = viaje(t2);
      l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]);
      l.setAttribute('stroke-width', 20 * (1 - i / 15)); l.style.opacity = t > VA && Math.hypot(a[0] - b[0], a[1] - b[1]) > 1 ? .5 * (1 - i / 14) : 0;
    });
    pto.setAttribute('cx', c[0]); pto.setAttribute('cy', c[1]); pto.setAttribute('r', 13 + golpe * 9); pto.style.opacity = punto;
    anillo.setAttribute('cx', c[0]); anillo.setAttribute('cy', c[1]); anillo.setAttribute('r', 25 + golpe * 22); anillo.style.opacity = punto * (t < LL ? 1 : golpe);
    halo.setAttribute('cx', c[0]); halo.setAttribute('cy', c[1]); halo.setAttribute('r', 50 + 16 * sm(LL - .1, LL, t) + golpe * 60 + Math.sin(t * 2.2) * 4); halo.style.opacity = punto;
"""+s[b:]
s=s.replace("var letras = svg.querySelectorAll('.letra'), aro = svg.querySelector('.aro'), pto = svg.querySelector('.pto'), halo = svg.querySelector('.halo'), m0 = svg.querySelector('.m0'), m1 = svg.querySelector('.m1');","var letras = svg.querySelectorAll('.letra'), aro = svg.querySelector('.aro'), pto = svg.querySelector('.pto'), halo = svg.querySelector('.halo');")
a=s.index("  svg.innerHTML = '<defs>"); b=s.index("  var letras = svg")
s=s[:a]+"""  svg.innerHTML = '<defs><radialGradient id="gr"><stop offset="0" stop-color="#ff3b1f" stop-opacity=".75"/><stop offset="1" stop-color="#ff3b1f" stop-opacity="0"/></radialGradient></defs>' +
    LETRAS.map(function (d) { return '<path class="letra" d="' + d + '" fill="none" stroke="#f4f4f2" stroke-width="10" stroke-linejoin="round" opacity="0"/>'; }).join('') +
    '<ellipse class="aro"/><circle class="halo" r="60" fill="url(#gr)" opacity="0"/><circle class="pto" fill="#ff3b1f" opacity="0"/>';
"""+s[b:]
io.open(p,'w',encoding='utf-8',newline='').write(s)
