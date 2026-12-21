p='compositions/lienzo.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
rep("if (d < 10) p.y = lerp(y0[c], p.y, sm(4, 10, d));","if (d < 17) p.y = lerp(y0[c], p.y, sm(3.6, 17, d));")
rep("[14.4, 44, 25, 12, 1420], [16.2, 25, 8, 19, 1360]","[14.4, 42, 22, 24, 1420], [15.4, 32, 14, 27, 1390], [16.2, 25, 8, 25, 1360]")
# la punta solo se dibuja si su punto está a la vista (nunca sobre techos ni muros)
rep("puntaM2.position.copy(puntaM.position); lineaM.userData.hasta(nL); brilloM.userData.hasta(nL); } } }",
    "puntaM2.position.copy(puntaM.position); lineaM.userData.hasta(nL); brilloM.userData.hasta(nL); } } }\n    puntaM.material.opacity = puntaM2.material.opacity = t < 13.4 || v_ >= .6 ? 1 : 0;")
rep("if (t >= 13.4) { var v_ = aLaVista(p, camM), j_","var v_ = 1; if (t >= 13.4) { v_ = aLaVista(p, camM); var j_")
rep("T_.brillo.material.opacity = on * (.04 + .1 *","T_.brillo.material.opacity = 0 * on * (.04 + .1 *")
open(p,'w',encoding='utf-8').write(s)
