exec(open('_trabajo/ed3.py',encoding='utf-8').read().split("ed('compositions/lienzo.js'")[0])
ed('compositions/lienzo.js',[
 ("var matEdif = new T.ShaderMaterial({ uniforms: { luz: { value: 1 } }","var matEdif = new T.ShaderMaterial({ uniforms: { luz: { value: 1 }, k: { value: 1 } }"),
 ("uniform float luz;',","uniform float luz,k;',"),
 ("gl_FragColor=vec4(min(col,vec3(1.)),1.); }'","gl_FragColor=vec4(min(col,vec3(1.))*k,1.); }'"),
 ("var fondoF = new T.Mesh(","var matLejos = matEdif.clone(); matLejos.uniforms.luz.value = .5;\n  var fondoF = new T.Mesh("),
 ("q = new T.Mesh(cubo, matEdif); q.position.set(x, 0, -44","q = new T.Mesh(cubo, matLejos); q.position.set(x, 0, -44"),
 ("piso.uniforms.on.value = on; piso.uniforms.lin.value = 1;","piso.uniforms.on.value = on; piso.uniforms.lin.value = 1; matLejos.uniforms.k.value = 1 - .68 * fin;"),
 ("var z = 28 - .9 * sm(33.25, 35.2, t); camF.position.z = 28; ",""),
 ("tubo(ptsF, .085, 0xff3b1f, 1), brilloF = tubo(ptsF, .28, 0xff3b1f, .24, true), puntaF = sprite(0xff5a35, 2.2), punta3 = sprite(0xffe2d8, .6);",
  "tubo(ptsF, .06, 0xff3b1f, 1), brilloF = tubo(ptsF, .17, 0xff3b1f, .24, true), puntaF = sprite(0xff5a35, 2.2), punta3 = sprite(0xffe2d8, .7);\n  puntaF.material.depthTest = punta3.material.depthTest = false;"),
 ("length((p-vec2(-1.6,3.6))*vec2(.55,1.))","length((p-vec2(-.6,3.4))*vec2(.42,.8))"),
])
ed('compositions/reel.js',[("L.destello(690, 25, .9); ",""),('stop-opacity=".55"/><stop offset="1"','stop-opacity=".38"/><stop offset="1"')])
ed('compositions/reel.css',[("#fff8e6 0, #ffe2a0 38%","#ffecc4 0, #ffd68a 38%")])
