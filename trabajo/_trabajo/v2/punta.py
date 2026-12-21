import re
f='compositions/lienzo.js'; s=open(f,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:50]; s=s.replace(a,b)
# oclusores: torres + muros + almenas
rep("var m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; monte.add(m); return m;",
    "var m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; monte.add(m); muros.push(m); return m;")
rep("  var borde = function (i, s, y)", "  var borde = function (i, s, y)") 
rep("    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; monte.add(m);\n  })();\n\n  // Torres",
    "    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; monte.add(m); muros.push(m);\n  })();\n\n  // Torres")
i=s.index("  function aLaVista(p, cam) {"); j=s.index("  var I0 = Math.floor", i)
s=s[:i]+"""  // ¿se ve el piso del adarve en el índice i? (ni torre, ni muro, ni almena en el medio)
  function seVe(i, cam, oclusores) {
    var p = muro[Math.max(0, i)].clone(); p.y = yPiso[Math.max(0, i)] + .12;
    var d = p.sub(cam.position), L = d.length(); rayo.set(cam.position, d.normalize()); rayo.far = L - .4;
    return !rayo.intersectObjects(oclusores, false).length;
  }
"""+s[j:]
i=s.index("    // si una torre tapa el extremo"); j=s.index("    torres.forEach(function (T_) { var on", i)
s=s[:i]+"""    // la punta va pegada a un extremo visible: si una torre o un parapeto tapa el final de la línea,
    // línea y punta se cortan juntas en el último tramo que se ve entero
    mundo.updateMatrixWorld(true);
    var ve = 1;
    if (t >= 13.4) {
      var ocl = solidos.concat(muros), cache = {}, v = function (i) { i = Math.max(0, i); return i in cache ? cache[i] : (cache[i] = seVe(i, camM, ocl)); };
      var j_ = nL; while (j_ > 0 && nL - j_ < 260 && !(v(j_) && v(j_ - 3) && v(j_ - 7) && v(j_ - 12))) j_--;
      if (v(j_)) { p = muro[j_].clone().setY(yPiso[j_] + .12); puntaM.position.copy(p); puntaM2.position.copy(p); lineaM.userData.hasta(j_); brilloM.userData.hasta(j_); }
      else if (t > 14) ve = 0;
      window.__atraso = nL - j_;
    }
    puntaM.material.opacity = puntaM2.material.opacity = ve;
"""+s[j:]
rep("  var torres = [], solidos = [],", "  var torres = [], solidos = [],")
m=re.search(r"\n(\s*)function cinta\(", s); assert m
s=s[:m.start()]+"\n"+m.group(1)+"var muros = [];"+s[m.start():]
open(f,'w',encoding='utf-8').write(s)
