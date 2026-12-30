# Texturas fotorrealistas derivadas de fotos de la biblioteca + relieve físico.
import numpy as np, base64, io
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
B='C:/Users/Javier/Desktop/VibeCode/Oficina de Contenido/salas/tupe/biblioteca/'
rng=np.random.default_rng(7)
def fbm(h,w,esc,oct=5,p=.55):
    out=np.zeros((h,w),np.float32); a=1; tot=0
    for o in range(oct):
        s=max(1.0,esc/2**o)
        n=rng.standard_normal((int(h/s)+3,int(w/s)+3)).astype(np.float32)
        z=zoom(n,(s,s),order=3)[:h,:w]; out+=a*z; tot+=a; a*=p
    return out/tot
# ── PAPEL ──
W,H=1500,2445
foto=np.asarray(Image.open('assets/hoja.png').convert('RGBA').crop((34,34,728,2190-0)) if False else Image.open('assets/hoja.png').convert('RGBA'),np.float32)
al=foto[...,3]; ys,xs=np.where(al>128)
rec=Image.open('assets/hoja.png').convert('RGB').crop((xs.min()+14,ys.min()+14,xs.max()-14,ys.max()-14)).resize((W,H),Image.LANCZOS)
rec=np.asarray(rec,np.float32)/255
# manchas borrosas de la foto: contraste de baja y media frecuencia a un tercio, la fibra fina queda
baja=gaussian_filter(rec,(9,9,0)); muy=rec.mean((0,1))
fina=rec-baja
rec=muy+(baja-muy)/3+fina*.55
rec=rec+(np.array([.925,.885,.79],np.float32)-rec.mean((0,1)))
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
# dobleces: líneas quebradas, cada cara con su inclinación
alt=np.zeros((H,W),np.float32)
warp=fbm(H,W,160,4)*9+fbm(H,W,40,2)*.9
def doblez(x0,y0,x1,y1,amp,ancho):
    global alt
    dx,dy=x1-x0,y1-y0; L=np.hypot(dx,dy); nx,ny=-dy/L,dx/L
    d=(xx-x0)*nx+(yy-y0)*ny+warp
    t=((xx-x0)*dx+(yy-y0)*dy)/L**2
    fin=np.clip((t+.08)/.25,0,1)*np.clip((1.08-t)/.25,0,1)
    alt+=amp*np.maximum(0,1-np.abs(d)/ancho)**1.25*fin
# dos pliegues de haber estado doblada en el bolsillo y varios secundarios
doblez(-40,815,1540,772,34,260); doblez(-40,1650,1540,1688,-27,230); doblez(735,-40,792,2480,21,300)
doblez(960,0,1500,420,16,110); doblez(0,1980,520,2445,-15,120); doblez(1500,1180,980,1420,11,80); doblez(0,400,430,610,-9,75); doblez(300,1180,620,1500,6,45); doblez(1100,2100,1500,1900,9,70)
alt+=gaussian_filter(fbm(H,W,420,3),3)*6+fbm(H,W,90,3)*.45
alt=gaussian_filter(alt,2.2)
grano=fbm(H,W,7,4,.75); grano/=grano.std()
micro=gaussian_filter(rng.standard_normal((H,W)).astype(np.float32),.8); micro/=micro.std()
relieve=alt+grano*.055+micro*.035
gy,gx=np.gradient(relieve)
n=np.dstack([-gx,-gy,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
L=np.array([-.78,-.34,.52]); L/=np.linalg.norm(L)
luz=np.clip(n@L,0,1)/L[2]
luz=1+(luz-1)*.55
# fibra fina de la pulpa
from PIL import ImageDraw
fc=Image.new('L',(W,H),128); fd=ImageDraw.Draw(fc)
for i in range(26000):
    x,y=rng.random()*W,rng.random()*H; a=rng.random()*6.283; l=5+rng.random()*16; c=int(88 if rng.random()<.5 else 172)
    fd.line([(x,y),(x+np.cos(a)*l*.5,y+np.sin(a)*l*.5),(x+np.cos(a+.5)*l,y+np.sin(a+.5)*l)],fill=c,width=1)
fibra=(np.asarray(fc.filter(__import__('PIL.ImageFilter').ImageFilter.GaussianBlur(.6)),np.float32)-128)/128
luz=luz+fibra*.2
col=rec*np.array([1.,.995,.985])
col=col*luz[...,None]
# tono irregular, motas sueltas de la pulpa y manchas de uso
col*=1+(fbm(H,W,300,4)*.012)[...,None]
motas=(gaussian_filter((rng.random((H,W))<.00035).astype(np.float32),1.1)*5).clip(0,1)
col*=1-(motas*.38)[...,None]*np.array([.7,.9,1.1])
def mancha(cx,cy,r,f,c):
    global col
    d=np.hypot(xx-cx+warp*2.2,yy-cy+fbm(H,W,70,3)*22)/r
    m=np.clip((1-d)*9,0,1)*(.45+.55*np.clip(1-np.abs(d-.93)*14,0,1))
    col*=1-(gaussian_filter(m,1.5)*f)[...,None]*(1-np.array(c))
mancha(1250,2130,185,.55,(.62,.42,.2))   # aro de café
mancha(150,1420,70,.3,(.55,.4,.25)); mancha(1330,230,42,.35,(.5,.38,.25))
for cx,cy,r in [(120,2250,190),(1420,1100,150),(200,130,160)]:  # dedos engrasados
    m=np.exp(-(((xx-cx)/r)**2+((yy-cy)/(r*1.35))**2)*1.6)*(.55+.45*np.clip(fbm(H,W,9,3)*1.6,-1,1))
    col*=1-(m*.043)[...,None]*np.array([.6,.85,1.15])
borde=np.minimum.reduce([xx,W-1-xx,yy,H-1-yy])
col*=1-(np.exp(-borde/40)*.09)[...,None]*np.array([.5,.85,1.3])
# aristas: filo claro de un lado y sombra angosta al otro
def arista(x0,y0,x1,y1,f):
    global col
    dx,dy=x1-x0,y1-y0; L=np.hypot(dx,dy); nx,ny=-dy/L,dx/L
    if nx*-.9+ny*-.4<0: nx,ny=-nx,-ny
    d=(xx-x0)*nx+(yy-y0)*ny+warp*(1 if (-dy/L)*nx+(dx/L)*ny>0 else -1)
    t=((xx-x0)*dx+(yy-y0)*dy)/L**2
    fin=np.clip((t+.06)/.2,0,1)*np.clip((1.06-t)/.2,0,1)
    claro=np.exp(-((d-4)/4.5)**2); sombra=np.where(d<0,np.exp(d/22)*np.clip(-d/3,0,1),0)
    cara=np.tanh(d/8)*np.exp(-np.abs(d)/240)
    col*=(1+(claro*.11-sombra*.22+cara*.05)*fin*f)[...,None]
arista(-40,815,1540,772,1.0); arista(-40,1650,1540,1688,.9); arista(735,-40,792,2480,.85)
arista(960,0,1500,420,.5); arista(0,1980,520,2445,.45)
# silueta: corte irregular suave, sin sierra, con suavizado
ond=lambda s,a: gaussian_filter(rng.standard_normal(s).astype(np.float32),a)
def lado(n): 
    u=ond(n,90); u/=np.abs(u).max(); v=ond(n,9); v/=v.std(); return 9+u*7+v*.55
iz,de,ar,ab=lado(H),lado(H),lado(W),lado(W)
alfa=np.clip(xx-iz[:,None]+.5,0,1)*np.clip(W-1-de[:,None]-xx+.5,0,1)*np.clip(yy-ar[None,:]+.5,0,1)*np.clip(H-1-ab[None,:]-yy+.5,0,1)
# esquinas gastadas, redondeadas
for cx,cy,sx,sy,r in [(9,9,1,1,26),(W-9,9,-1,1,14),(9,H-9,1,-1,18),(W-9,H-9,-1,-1,40)]:
    ux=(xx-cx)*sx; uy=(yy-cy)*sy
    z=(ux<r)&(uy<r); alfa[z]*=np.clip(r-np.hypot(ux[z]-r,uy[z]-r)+.5,0,1)
# canto: filo claro por el espesor
filo=np.clip(1-(gaussian_filter(alfa,1.5)-.5)*2.2,0,1)*(alfa>0)
col=col+(filo*.2)[...,None]
rgba=np.dstack([col.clip(0,1),alfa])
Image.fromarray((rgba*255+.5).astype(np.uint8),'RGBA').save('compositions/img/hoja.webp',quality=93,method=5)
# mapa de relieve (pliegues + grano) para el material
bm=(alt-alt.min())/(alt.max()-alt.min())*200+grano*.8+micro*.4+fibra*5+20
Image.fromarray(bm.clip(0,255).astype(np.uint8),'L').resize((1000,1630),Image.LANCZOS).save('compositions/img/relieve.webp',quality=92)
exec(open('compositions/img/madera.py',encoding='utf-8').read())
lp=Image.open(B+'lapiz.png').convert('RGBA')
a=np.asarray(lp).copy()
if a[0,0,3]>10:
    rgb=a[...,:3].astype(int); blanco=(rgb.min(2)>238)
    from scipy.ndimage import label, binary_erosion
    lab,_=label(blanco); fondo=np.isin(lab,[v for v in np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]) if v])
    obj=binary_erosion(~fondo,iterations=2); a[...,3]=(gaussian_filter(obj.astype(float),.8)*255).astype(np.uint8)
ys,xs=np.where(a[...,3]>60); Image.fromarray(a).crop((xs.min()-2,ys.min()-2,xs.max()+3,ys.max()+3)).save('compositions/img/lapiz.webp',quality=94)
exec(open('compositions/img/manchas.py',encoding='utf-8').read())  # atenúa las dos manchas chicas y vuelve a empaquetar
def b64(p): return 'data:image/webp;base64,'+base64.b64encode(open(p,'rb').read()).decode()
open('compositions/img/hoja-tex.js','w').write(''.join(f'window.{k}="{b64("compositions/img/"+f)}";\n' for k,f in [('HOJA_SRC','hoja.webp'),('RELIEVE_SRC','relieve.webp'),('MADERA_SRC','madera.webp'),('LAPIZ_SRC','lapiz.webp')]))
