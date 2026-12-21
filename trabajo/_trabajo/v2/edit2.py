p='compositions/lienzo.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
i=s.index("  function franja(i0"); j=s.index("  var matNucleo = ")
s=s[:i]+"""  // rampa continua que apoya sobre los escalones: sin quiebres ni huecos entre peldaños
  var yPiso = escalon.map(function (y, i) { var s = 0, n = 0; for (var k = -6; k <= 6; k++) { var q = escalon[i + k]; if (q !== undefined) { s += q; n++; } } return Math.max(s / n + .2, y + .06, (i ? escalon[i - 1] : y) + .06); });
  function franja(i0, medio, sube, mat) {
    var v = [], uv = [], idx = [];
    for (var i = i0; i <= NS; i++) [-1, 1].forEach(function (s) { var p = muro[i].clone().addScaledVector(lado[i], s * medio); v.push(p.x, yPiso[i] + sube, p.z); uv.push(0, (s + 1) / 2); });
    for (var j = 0; j < NS - i0; j++) { var n = j * 2; idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    var m = new T.Mesh(g, mat); m.frustumCulled = false;
    m.userData.hasta = function (n) { g.setDrawRange(0, Math.max(0, Math.min(NS, n) - i0) * 6); };
    return m;
  }
"""+s[j:]
rep("franja(0, .34, .06, matNucleo), brilloM = franja(0, 1.15, .045, matHalo)","franja(0, .34, 0, matNucleo), brilloM = franja(0, 1.1, -.015, matHalo)")
rep("franja(I0, .34, .065, matNucleo)","franja(I0, .34, .005, matNucleo)")
rep("var p = t < 13.4 ? previo.en(kp * previo.L) : muro[nL].clone().setY(escalon[Math.max(0, nL - 1)] + .15);",
    "var p = t < 13.4 ? previo.en(kp * previo.L) : muro[nL].clone().setY(yPiso[nL] + .12);")
rep("mundo.updateMatrixWorld(true); var ve = t < 13.4 ? 1 : aLaVista(p, camM); puntaM.material.opacity = puntaM2.material.opacity = ve;",
"""// si una torre tapa el extremo, la punta queda en el último punto visible (la puerta)
    mundo.updateMatrixWorld(true);
    if (t >= 13.4) { var v_ = aLaVista(p, camM), j_ = nL; while (v_ < .6 && j_ > 0 && nL - j_ < 45) { j_--; p = muro[j_].clone().setY(yPiso[j_] + .12); v_ = aLaVista(p, camM); } puntaM.position.copy(p); puntaM2.position.copy(p); if (j_ < nL) { lineaM.userData.hasta(j_); brilloM.userData.hasta(j_); if (v_ < .6) { puntaM.position.copy(muro[nL]).setY(yPiso[nL] + .12); puntaM2.position.copy(puntaM.position); lineaM.userData.hasta(nL); brilloM.userData.hasta(nL); } } }""")
rep("T_.brillo.material.opacity = on * (.1 + .2 *","T_.brillo.material.opacity = on * (.04 + .1 *")
rep("[[300, 14, 30, 1], [370, 24, 40, 2], [450, 38, 52, 3], [540, 56, 66, 4]]","[[285, 0, 26, 1], [325, 6, 34, 2], [375, 14, 44, 3], [435, 22, 56, 4]]")
rep("var tonos = ['#251d2a', '#2c2233', '#34283c', '#3c2e44'], frios = ['#0d1430', '#111a3a', '#172246', '#1f2b52'];",
    "var tonos = ['#120e16', '#2a1c28', '#553444', '#8a5650'], frios = ['#090f24', '#0f1834', '#182448', '#24325c'];")
open(p,'w',encoding='utf-8').write(s)
