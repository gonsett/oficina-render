import io,re
f='compositions/lienzo.js'
s=io.open(f,encoding='utf-8',newline='').read()
a=s.index('  // faldón de nieve:'); b=s.index('  })();\n',a)+len('  })();\n')
nuevo="""  // faldón de nieve y roca: cierra el borde recortado del relieve hasta el piso del globo, con el mismo material y luz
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
    for (i = 0; i < n; i++) { som[i] = .8; llano[i] = cl(Math.abs(nn.getY(i)) * .6 + .28 + (nz2(pos[i * 3] * 3, pos[i * 3 + 2] * 3) - .5) * .5); if (nn.getY(i) < 0) nn.setXYZ(i, nn.getX(i), -nn.getY(i), nn.getZ(i)); }
    g.setAttribute('som', new T.BufferAttribute(som, 1)); g.setAttribute('cav', new T.BufferAttribute(cav, 1)); g.setAttribute('llano', new T.BufferAttribute(llano, 1)); g.setAttribute('fin', new T.Float32BufferAttribute(fin, 1));
    var m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: UM, side: T.DoubleSide,
      vertexShader: 'attribute float fin; varying float fn; ' + matTerr.vertexShader.replace('void main(){', 'void main(){ fn=fin;'),
      fragmentShader: 'varying float fn; ' + matTerr.fragmentShader.replace('gl_FragColor=vec4(c*expo,1.);', 'gl_FragColor=vec4(mix(c*expo,vec3(.075,.11,.22),smoothstep(.55,1.,fn)),1.);') }));
    m.visible = false; GM.add(m); return m;
  })();
"""
s=s[:a]+s[b:]
# después de matTerr / relieve: antes del bloque del cielo de la montaña
s=s.replace("  function miniatura(t) {\n",nuevo+"  function miniatura(t) {\n",1) if False else s
s=s.replace("  // miniatura dentro del globo:",nuevo.replace("-2.7 + SY","-2.7 + SY")+"  // miniatura dentro del globo:",1)
s=s.replace("alumbrar(); u.cam.value.copy","faldon.visible = false; alumbrar(); u.cam.value.copy",1)
s=s.replace("    var u = UM; u.t.value = t;\n","    var u = UM; u.t.value = t;\n",1)
s=s.replace("cieloM.visible = false; haces.visible = false; coposM.visible = false;\n","cieloM.visible = false; haces.visible = false; coposM.visible = false;\n    faldon.visible = cam.position.length() > 12.5;\n",1)
# S y SY se declaran antes del faldón
d="  var S = 1.28, SY = 2.3;\n"
s=s.replace(d,"",1).replace("  // faldón de nieve y roca:",d+"  // faldón de nieve y roca:",1)
io.open(f,'w',encoding='utf-8',newline='').write(s)
