p='compositions/lienzo.js'; s=open(p,encoding='utf-8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)

# --- sol: disco crema-naranja, sin pasarse de 1
r("vec3(1.,.66,.28)*exp(-a*11.)*.6);","vec3(1.,.52,.22)*exp(-a*11.)*.42);")
r("vec3 dc=mix(vec3(1.,.23,.12),vec3(1.,.86,.55),smoothstep(.05,.14,normalize(sol).y));",
  "float alto=clamp((v.y-normalize(sol).y)/max(discoR,.001)*.5+.5,0.,1.); vec3 dc=mix(vec3(1.,.231,.122),vec3(1.,.69,.44),alto);")
r("c=mix(c,dc*1.25,disco*step(.001,solK));","c=mix(min(c,vec3(.93,.80,.70)),dc,disco*step(.001,solK));")
r("r.addColorStop(0, '#fff7dc'); r.addColorStop(.3, '#ffdf98'); r.addColorStop(.42, '#ffab48'); r.addColorStop(.46, 'rgba(255,140,60,.55)'); r.addColorStop(1, 'rgba(255,120,50,0)');",
  "r.addColorStop(0, '#ffc690'); r.addColorStop(.25, '#ffb070'); r.addColorStop(.42, '#ff7436'); r.addColorStop(.46, 'rgba(255,90,40,.35)'); r.addColorStop(1, 'rgba(255,70,30,0)');")

# --- muralla más larga (sigue hasta el horizonte)
r("[-2, -132], [-6, -156]]","[-2, -132], [-6, -156], [10, -174], [24, -192], [10, -210], [-16, -218], [-22, -238], [-2, -254], [8, -276]]")
r("var NS = 900, muro = curva.getSpacedPoints(NS);","""var NS = 1550, muro = curva.getSpacedPoints(NS);
  var F = new T.CatmullRomCurve3(curva.points.slice(0, 12)).getLength() / curva.getLength(); // el tramo original, en fracción del total""")
r("muro.forEach(function (p, i) { p.y = cresta(i / NS); });","muro.forEach(function (p, i) { var q = i / NS / F; p.y = cresta(Math.min(q, 1)) + Math.max(0, q - 1) * 5 + (q > 1 ? 3.5 * Math.sin((q - 1) * 19) : 0); });")
r("new T.PlaneGeometry(420, 420, 300, 300); g.rotateX(-Math.PI / 2); g.translate(0, 0, -90);","new T.PlaneGeometry(440, 520, 300, 360); g.rotateX(-Math.PI / 2); g.translate(0, 0, -140);")

# --- bosque: copas redondas y suaves, paleta apagada
a=s.index("var NT = 30000"); b=s.index("var x = (rr() - .5) * 190", a)
s=s[:a]+"""var NT = 36000, rr = azar(5);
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
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\\nvarying vec3 vh;').replace('#include <begin_vertex>', '#include <begin_vertex>\\nvh=(instanceMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\\nvarying vec3 vh; float hh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);} float nh(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
        .replace('#include <color_fragment>', '#include <color_fragment>\\ndiffuseColor.rgb*=.72+.56*nh(vh*5.5);');
    };
    var b = new T.InstancedMesh(hoja, mh, NT), o = new T.Object3D(), puestos = 0;
    while (puestos < NT) {
      """+s[b:]
r("var x = (rr() - .5) * 190, z = 60 - rr() * 260, q2","var x = (rr() - .5) * 190, z = 60 - rr() * 340, q2")
r("mix('#1c2e1c', '#6a5222', rr() * rr())","mix('#223022', '#4e4028', rr() * rr())")
r("b.castShadow = b.receiveShadow = true;","b.castShadow = true; b.receiveShadow = false;")

# --- piedra menos quemada
r("color: 0xe8d9c2, side","color: 0xbcae98, side")
r("color: 0x8d7f6d, side","color: 0x7c6f5f, side")
r("map: piedra, color: 0xfff4e0","map: piedra, color: 0xc9bda8")
r("color: 0xfff0d8 });","color: 0xc4b59e });")
r("sprite(0xff8a3a, 17, 0)","sprite(0xff6a2a, 11, 0)")
r("STORRE = [.035, .2, .37, .53, .68, .83, .975];","STORRE = [.035, .2, .37, .53, .68, .83, .975, 1.13, 1.33, 1.52].map(function (q) { return q * F; });")
r("T_.brillo.material.opacity = on * (.34 + .4 *","T_.brillo.material.opacity = on * (.1 + .2 *")

# --- montañas lejanas más atrás
r("[[-215, 24, 30, 1], [-260, 36, 36, 2], [-315, 52, 42, 3], [-385, 74, 48, 4]]","[[-305, 22, 30, 1], [-350, 34, 36, 2], [-405, 50, 42, 3], [-475, 72, 48, 4]]")

# --- ciudad del amanecer: fachadas con material, borde de luz y ventanas variadas
a=s.index("// Ciudad en silueta que se deshace"); b=s.index("var hemi = new T.HemisphereLight(0x8ea6da", a)
s=s[:a]+"""// Ciudad que se deshace (11–12,45 s): fachadas con relieve, luz de borde del amanecer y ventanas encendidas variadas.
  var matEdif = new T.ShaderMaterial({ uniforms: { luz: { value: 1 } }, vertexShader: [
    'varying vec3 p; varying vec3 nl; varying vec3 es; varying float id;',
    'void main(){ p=position; nl=normal; es=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));',
    ' id=fract(sin(dot(modelMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453); vec4 w=modelMatrix*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*w; }'].join('\\n'),
    fragmentShader: [
    'varying vec3 p; varying vec3 nl; varying vec3 es; varying float id; uniform float luz;',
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
    ' gl_FragColor=vec4(min(col,vec3(1.)),1.); }'].join('\\n') });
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

  """+s[b:]
r("siluetas.visible = t < 13.6;","siluetas.visible = t < 12.45;")
r("q.scale.set(q.userData.w * (1 - mm * .5), Math.max(.01, q.userData.h * (1 - mm)), q.userData.w); q.position.y = -4 - mm * 5; });",
  "q.scale.set(q.userData.w * (1 - mm * .5), Math.max(.01, q.userData.h * (1 - mm)), q.userData.w); q.position.y = -4 - mm * 5 + q.userData.base * (1 - mm); });")

# --- cielo y luz con menos exposición
r("mix('#5a4f72', '#f2a066', am)","mix('#5a4f72', '#c9784e', am)")
r("mix('#182a52', '#6a6f9c', am)","mix('#182a52', '#4c4f7a', am)")
r("mix('#060a1a', '#141f42', am)","mix('#060a1a', '#0e1530', am)")
r("u.solK.value = .2 + .6 * sm(11.1, 12.4, t);","u.solK.value = .2 + .5 * sm(11.1, 12.4, t) - .34 * sm(14, 19, t);")
r("var sy = t < 11.9 ? lerp(1110, 1030, sm(11, 11.9, t)) : lerp(1030, 660, sm(11.9, 14.2, t));",
  "var sy = t < 12.45 ? lerp(1070, 940, sm(11, 12.45, t)) : lerp(940, 660, sm(12.45, 14.4, t));")
r("u.discoR.value = .042 + .014 * sm(23.5, 25.2, t);","u.discoR.value = .058 - .016 * sm(12.45, 14.4, t) + .014 * sm(23.5, 25.2, t);")
r("mix('#2c3a60', '#b08478', am)","mix('#2c3a60', '#8a6660', am)")
r("sol.intensity = .3 + 1.15 * oro; sol.color.copy(mix('#ff6a3a', '#ffc574', oro));","sol.intensity = .3 + .78 * oro; sol.color.copy(mix('#ff6a3a', '#ffbd70', oro));")
r("hemi.intensity = .65 + .05 * am;","hemi.intensity = .65 - .1 * am;")
r("mix('#3a4a72', '#e2ab8c', am)","mix('#3a4a72', '#b98672', am)")
r("mix('#4a5a8a', '#ffc9a0', am)); b.material.opacity = .75 * m;","mix('#4a5a8a', '#c49482', am)); b.material.opacity = lerp(.75, .48, am) * m;")
r("var luzP = new T.PointLight(0xff3b1f, 2.4, 20, 2)","var luzP = new T.PointLight(0xff3b1f, 1.3, 18, 2)")
r("puntaM.scale.set(6.5 * lat, 6.5 * lat, 1);","puntaM.scale.set(4.4 * lat, 4.4 * lat, 1);")

# --- cámara: dron que pasa sobre la torre y grúa final
r("return .975 * (u * .85 + .15 * u * u * (3 - 2 * u)); }","return F * .975 * (u * .85 + .15 * u * u * (3 - 2 * u)); }")
r("function (k) { return s + k; }","",0)
r("for (var k = -.024; k <= .03; k += .006) { a.add(enS(s + k)); n++; }","for (var k = -.024; k <= .03; k += .006) { a.add(enS(s + k * F)); n++; }")
a=s.index("function camSeg(t) {"); b=s.index("function murallaFrame(t)", a)
s=s[:a]+"""// [t, atrás, costado, altura, y en pantalla de la punta]
  var VUELO = [[13.4, 46, 26, 14, 1430], [14.4, 44, 25, 12, 1420], [16.2, 25, 8, 19, 1360], [18.1, 9, -9, 27, 1180], [20.3, 25, -34, 11, 1370], [22.2, 42, -20, 23, 1450], [24.6, 84, 8, 40, 1500], [25.6, 88, 10, 42, 1500]];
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
  """+s[b:]

# línea tenue que sigue por la muralla hasta el horizonte (grúa final)
r("// Crestas lejanas en capas de bruma.","""var sigue = tubo(via.p.slice(Math.floor(via.n * F * .975)), .42, 0xff3b1f, .7, true); mundo.add(sigue);

  // Crestas lejanas en capas de bruma.""")
r("return [mundo, camM];","sigue.visible = t > 19.5; sigue.userData.corta(sm(20.5, 24.6, t));\n    return [mundo, camM];")

# --- pase final: en el amanecer sin aberración, tope de luminancia y sin cian
r("oscuro: { value: 1 } }","oscuro: { value: 1 }, mur: { value: 0 } }")
r("uniform float oscuro; void main(){ vec2 q=v-.5; vec3 k; float ab=dot(q,q)*.0035;","uniform float oscuro,mur; void main(){ vec2 q=v-.5; vec3 k; float ab=dot(q,q)*.0035*(1.-mur);")
r("k+=texture2D(b,v).rgb*.45+texture2D(c,v).rgb*.45; k=min(k,vec3(1.));","float bk=mix(.45,.2,mur); k+=texture2D(b,v).rgb*bk+texture2D(c,v).rgb*bk; k=mix(k,mix(k,.74+.19*(1.-exp(-(k-.74)/.19)),step(.74,k)),mur); k=min(k,vec3(1.));")
r("gl_FragColor=vec4(k*oscuro,1.); }","k*=oscuro; if(mur>.5 && k.b>k.r) k.g=min(k.g,k.r+.45*(k.b-k.r)); gl_FragColor=vec4(k,1.); }")
r("junta.uniforms.oscuro.value =","junta.uniforms.mur.value = t >= 10.9 && t < 29.6 ? 1 : 0;\n    junta.uniforms.oscuro.value =")

# --- farol 3D
r("/* =============== resplandor y color =============== */", open('_trabajo/farol.js',encoding='utf-8').read()+"\n  /* =============== resplandor y color =============== */")
r("""else if (t >= 10.9 && t < 29.6) q = murallaFrame(t);""","""else if (t >= 10.9 && t < 29.6) q = murallaFrame(t);
    else if (t >= 33.2) q = farolFrame(t);""")
r("junta.uniforms.oscuro.value = 1 - .7 * sm(25.2, 26.6, t);","junta.uniforms.oscuro.value = t > 33 ? 1 : 1 - .7 * sm(25.2, 26.6, t);")
open(p,'w',encoding='utf-8').write(s)
