import io
p='compositions/lienzo.js'; s=io.open(p,encoding='utf-8',newline='').read()
nl='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n')
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)

# ---- roca precalculada (se repite sin costuras): pendiente du, dv, tono y ruido ancho
rep("  var matTerr = new T.ShaderMaterial({", r"""  // roca fracturada precalculada: R,G = pendiente del relieve; B = tono con grietas; A = ruido ancho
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
  var matTerr = new T.ShaderMaterial({""")

a=s.index("    vertexShader: 'attribute float som; attribute float cav;")
b=s.index("      ' float dist=length(cam-p); float bajo=")
s=s[:a]+r"""    vertexShader: 'attribute float som; attribute float cav; attribute float llano; varying vec3 p; varying vec3 n; varying vec3 w; varying float s; varying float cv; varying float ll; void main(){ p=position; n=normal; s=som; cv=cav; ll=llano; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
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
      ' float repisa=smoothstep(.62,.92,sin(m*.045+ancho*7.))*smoothstep(.34,.56,ll); nv=max(nv,repisa*.55);' +
      ' vec3 N=normalize(gn-gr*mix(1.5,.3,nv));' +
      ' float veta=.5+.5*sin(m*.021+ancho*9.);' +
      ' vec3 roca=vec3(.215,.228,.262)*(.90+.18*veta)*clamp(.25+tono*1.5,.5,1.4);' +
      ' vec3 nieve=vec3(.90,.94,1.0)*(.95+.10*(tono-.5));' +
      ' vec3 alb=mix(roca,nieve,nv);' +
      ' float ru=ancho;' +
      ' float bosque=(1.-smoothstep(1980.,2120.,m+(ru-.5)*420.))*smoothstep(.52,.68,gn.y)*smoothstep(.38,.56,fbm(p.xz*2.4+4.));' +
      ' float puntos=nz(p.xz*46.); alb=mix(alb,mix(vec3(.05,.10,.12),vec3(.34,.41,.52),smoothstep(.55,.8,puntos)),bosque*.92);' +
      // una sola luz de luna fría, siempre desde el mismo lado del cuadro; la sombra es azul
      ' vec3 ver=normalize(cam-p);' +
      ' float dif=max((dot(N,luna)+.18)/1.18,0.)*mix(.72,1.,s);' +
      ' vec3 amb=mix(vec3(.15,.20,.33),vec3(.25,.32,.49),gn.y*.5+.5);' +
      ' vec3 c=alb*(amb*(.95+cv*.3)+vec3(.91,.95,1.02)*dif*.68);' +
      ' float borde=pow(1.-max(dot(N,ver),0.),3.); c+=vec3(.05,.09,.18)*borde*(.15+nv*.35);' +
      ' float dl=length(p.xz-tip.xz); c+=vec3(.85,.08,.02)*exp(-dl*dl*9.)*tinte*(.2+alb.r*.4);' +
      ' float pico=max(c.r,max(c.g,c.b)); if(pico>.66) c*=(.66+.24*(1.-exp(-(pico-.66)/.3)))/pico;' +
"""+s[b:]

# pendiente suavizada por vértice
rep("som = new Float32Array(n), cav = new Float32Array(n), i;","som = new Float32Array(n), cav = new Float32Array(n), llano = new Float32Array(n), i;")
rep("      cav[i] = -cav[i];\n","""      cav[i] = -cav[i];
      var f = .07; llano[i] = 1 / Math.sqrt(1 + Math.pow((alto(x + f, z) - alto(x - f, z)) / (2 * f), 2) + Math.pow((alto(x, z + f) - alto(x, z - f)) / (2 * f), 2));
""")
rep("g.setAttribute('cav', new T.BufferAttribute(cav, 1));","g.setAttribute('cav', new T.BufferAttribute(cav, 1)); g.setAttribute('llano', new T.BufferAttribute(llano, 1));")

# luz de luna fija respecto del cuadro
rep("  // miniatura dentro del globo:","""  // la luna alumbra siempre desde arriba a la derecha del cuadro: la exposición no cambia al girar
  function alumbrar() { UM.luna.value.set(.66, .60, .28).normalize().applyQuaternion(cam.quaternion); }
  // miniatura dentro del globo:""")
rep("u.cam.value.copy(cam.position); u.clip.value = 1000;","alumbrar(); u.cam.value.copy(cam.position); u.clip.value = 1000;")
rep("    // la cámara en coordenadas del relieve (para el borde de luz)","    alumbrar();\n    // la cámara en coordenadas del relieve (para el borde de luz)")

# línea: tubo de color parejo, también donde un cerro se cruza
rep("float f=abs(dot(normalize(n),normalize(cameraPosition-w))); vec3 c=mix(vec3(1.75,.17,.06),vec3(2.35,.42,.17),smoothstep(.1,.9,f)); gl_FragColor=vec4(c*k,1.); }' });",
    "gl_FragColor=vec4(vec3(2.1,.30,.11)*k,1.); }' });")
rep("gl_FragColor=vec4(1.6,.22,.08,.68); }","gl_FragColor=vec4(2.1,.30,.11,.93); }")
rep("p2 = sprite(0xffc4b0, radio * 6, 1);","p2 = sprite(0xff8a6a, radio * 6, 1);")
io.open(p,'w',encoding='utf-8',newline='').write(s.replace('\n',nl))
