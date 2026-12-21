def ed(p, pares):
    s=open(p,encoding='utf-8').read()
    for a,b in pares:
        assert s.count(a)==1,(p,a,s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
ed('compositions/lienzo.js',[
 ("sol.intensity = .3 + .78 * oro;","sol.intensity = .35 + 1.3 * oro;"),
 ("hemi.intensity = .65 - .1 * am;","hemi.intensity = .65 + .2 * am;"),
 ("color: 0xbcae98, side","color: 0xd2c4ae, side"),
 ("color: 0x7c6f5f, side","color: 0x95877a, side"),
 ("map: piedra, color: 0xc9bda8","map: piedra, color: 0xddd0ba"),
 ("color: 0xc4b59e });","color: 0xd8c9b0 });"),
 ("lerp(940, 660, sm(12.45, 14.4, t));","lerp(940, 735, sm(12.45, 14.4, t));"),
 ("sy = lerp(sy, 690, sm(23.5, 25, t)); }","sy = lerp(sy, 690, sm(23.5, 25, t)); }"),
 ("r.addColorStop(0, '#ffc690'); r.addColorStop(.25, '#ffb070'); r.addColorStop(.42, '#ff7436'); r.addColorStop(.46, 'rgba(255,90,40,.35)'); r.addColorStop(1, 'rgba(255,70,30,0)');",
  "r.addColorStop(0, 'rgba(255,150,80,.3)'); r.addColorStop(.42, 'rgba(255,130,60,.2)'); r.addColorStop(1, 'rgba(255,90,40,0)');"),
])
ed('compositions/reel.css',[("rgba(9,8,14,.66) 0, rgba(9,8,14,.66) 520px, rgba(9,8,14,.34) 660px, rgba(9,8,14,0) 100%","rgba(9,8,14,.64) 0, rgba(9,8,14,.64) 520px, rgba(9,8,14,.2) 600px, rgba(9,8,14,0) 670px")])
ed('_trabajo/mapa.py',[("r=[P(i) for i in ruta]","""sin=[]
for n in ruta:
    if n in sin: del sin[sin.index(n)+1:]
    else: sin.append(n)
r=[P(i) for i in sin]""")])
