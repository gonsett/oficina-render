import io
def edit(p, pares):
    s=io.open(p,encoding='utf-8',newline='').read()
    for a,b in pares:
        assert s.count(a)==1,(p,a,s.count(a)); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8',newline='').write(s)

edit('compositions/lienzo.js',[
("    pone.brillo = function (v)", "    pone.geo = g;\n    pone.brillo = function (v)"),
("  // fracción recorrida: cada paso llega", """  // donde un cerro del fondo se cruza, el trazo sigue viéndose a través: la ruta nunca se corta
  var fantasma = new T.Mesh(lineaM.geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: T.GreaterDepth, vertexShader: MLINEA.vertexShader,
    fragmentShader: 'varying vec3 n; varying vec3 w; void main(){ gl_FragColor=vec4(1.6,.22,.08,.68); }' }));
  fantasma.renderOrder = 9; fantasma.frustumCulled = false; GM.add(fantasma);
  // fracción recorrida: cada paso llega"""),
("u.tinte.value = mini ? .25 : .9;", "fantasma.visible = !mini; u.tinte.value = mini ? .25 : .9;"),
("UM.esc.value.set(1, SY / S, 1); lineaM.brillo(1);", "UM.esc.value.set(1, SY / S, 1); lineaM.brillo(1); fantasma.visible = false;"),
])
# nombres de los pasos: al costado o debajo de la punta, nunca encima
edit('compositions/reel.js',[
("14.05, 16.35, 540, 1300]", "14.05, 16.35, 850, 1230]"),
("16.85, 19.25, 560, 1310]", "16.85, 19.25, 855, 1230]"),
("19.75, 22.0, 520, 1270]", "19.75, 22.0, 865, 1230]"),
("22.4, 24.0, 560, 1390]", "22.4, 24.0, 560, 1530]"),
])
