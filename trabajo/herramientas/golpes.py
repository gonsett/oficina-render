import json,subprocess,os
def v(en,desde,hasta): return {"en":en,"desde":desde,"dur":round(hasta-desde,2)}
def e(a,en,desde,dur,db,filtro=None):
    d={"archivo":"sfx/"+a,"en":en,"desde":desde,"dur":dur,"db":db}
    if filtro: d["filtro"]=filtro
    return d
L="amb-lluvia_real.ogg"; V="mk2658-viento-ambiente.mp3"; P="mk535-pasos-crujientes.mp3"
W="mk1461-whoosh-viento-corto.mp3"; C="mk1471-whoosh-viento.mp3"; I="mk1143-impacto-grave-whoosh.mp3"
G={"duracion":36,
"voz":[v(0.35,0.0,1.72),v(3.35,1.74,3.04),v(7.0,3.10,5.78),v(13.0,5.86,9.02),v(25.0,9.08,10.0),v(29.1,10.04,11.64),v(33.2,12.32,13.9)],
"musica":[{"archivo":"musica/above-the-sky_heroica-entra-a-los-4s_fs716385.mp3","en":7.0,"desde":0,"dur":29,"db":-9,"entra":0.6,"sale":2.2}],
"efectos":[
 e(I,0.0,0,1.3,-13,"lowpass=f=320"),
 e(L,0.0,3,3.7,5,"lowpass=f=1700,highpass=f=180"),
 e(W,0.05,0,1.4,-12),
 e(W,1.6,0,1.4,-16,"lowpass=f=2500"),
 e(C,3.05,0,1.5,-8),
 e(V,3.4,3,8.0,-13,"lowpass=f=1100"),
 e(W,6.35,0,1.4,-15),
 e(P,6.7,0.5,4.3,-7,"lowpass=f=3200"),
 e("mk2354.mp3",8.25,0,0.9,-5),
 e(C,10.55,0,1.5,-7),
 e(V,11.0,16,13.5,-11),
 e(P,12.4,2,6.6,-17,"lowpass=f=2400"), e(P,19.0,1,6.6,-17,"lowpass=f=2400"),
 e(W,13.9,0,1.4,-19), e(W,16.7,0,1.4,-19), e(W,19.6,0,1.4,-19), e(W,22.25,0,1.4,-19),
 e(I,23.85,0,3.5,-9),
 e(V,24.6,30,7.8,-17,"lowpass=f=1600"),
 e(C,28.1,0,1.5,-12),
 e(L,28.6,10,4.2,2,"lowpass=f=1100,highpass=f=150"),
 e(W,32.55,0,1.4,-15),
 e("mk490-latido-unico.mp3",33.9,0,0.9,-9,"lowpass=f=900")
]}
os.makedirs("sonido",exist_ok=True)
json.dump(G,open("sonido/GOLPES.json","w"),indent=1,ensure_ascii=False)
