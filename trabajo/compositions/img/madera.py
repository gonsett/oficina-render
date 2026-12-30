# ── MADERA: nogal en tablas. Vetas anchas y finas, nudos, juntas; poro tomado de la foto del estante.
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
r2=np.random.default_rng(31)
S=2048
def ruido(h,w,ey,ex):
    n=r2.standard_normal((int(h/ey)+4,int(w/ex)+4)).astype(np.float32)
    return zoom(n,(ey,ex),order=3)[:h,:w]
yy,xx=np.mgrid[0:S,0:S].astype(np.float32)
# cada tabla con su ancho, tono, veta y juntas de testa
cortes=[0,290,760,1130,1600,2048]
ton=[0,7,-6,4,-4]
nudos=[(520,470,34),(1500,930,46),(260,1350,26),(1180,1800,40),(1750,180,28),(900,1010,18)]
lum=np.zeros((S,S),np.float32)
flujo=ruido(S,S,170,560)*26+ruido(S,S,60,240)*7
yd=yy+flujo
for nx,ny,nr in nudos:   # la veta rodea cada nudo
    dx=(xx-nx)/(nr*4.5); dy=(yy-ny)/(nr*1.8)
    yd+=np.sign(yy-ny+.5)*-nr*1.1*np.exp(-(dx*dx+dy*dy))*np.clip(np.abs(yy-ny)/(nr*.6),0,1)
for i in range(5):
    a,b=cortes[i],cortes[i+1]
    off=r2.integers(0,900)
    u=yd[a:b]+off
    col=xx[a:b].astype(np.float32)
    def muestra(ey,ex):
        t=ruido(1400,S,ey,ex)
        return map_coordinates(t,[np.mod(u,1390),col],order=1,mode='reflect')
    v=muestra(34,700)*.55+muestra(13,430)*.35+muestra(4.5,150)*.2+muestra(2,60)*.11
    anillo=np.sin(u/27+muestra(70,520)*2.6)
    v+=np.clip(anillo,0,1)**3*-.55+muestra(90,800)*.35
    lum[a:b]=v
lum/=lum.std()
# poro fotográfico del estante (solo alta frecuencia)
e=np.asarray(Image.open(B+'estante.png').convert('L').crop((150,664,690,712)),np.float32)
e=e-gaussian_filter(e,5); e/=e.std()
e=np.concatenate([e,e[:,::-1]],1); e=np.concatenate([e,e[::-1]],0)
poro=np.tile(e,(S//e.shape[0]+1,S//e.shape[1]+1))[:S,:S]
nogal=np.array([108,76,54],np.float32)
m=nogal+lum[...,None]*np.array([7.2,5.6,4.3],np.float32)+np.clip(poro,-2,2)[...,None]*np.array([3.2,2.5,1.9],np.float32)
for i in range(5): m[cortes[i]:cortes[i+1]]+=np.array([1,.75,.55],np.float32)*ton[i]
m*=1+(ruido(S,S,260,420)*.05)[...,None]
for nx,ny,nr in nudos:
    d=np.hypot((xx-nx)/1.9,yy-ny)/nr+ruido(S,S,14,22)*.09
    centro=np.clip(1.25-d,0,1)**.7
    aro=np.exp(-((d-1.45)/.28)**2)*.55+np.exp(-((d-2.1)/.3)**2)*.3
    k=np.clip(centro*.9+aro*.6,0,.82)[...,None]
    m=m*(1-k)+np.array([52,33,23],np.float32)*k
# juntas: a lo largo y de testa
def junta(mask_d):
    global m
    m=m*(1-.5*np.exp(-(mask_d/2.2)**2))[...,None]+(np.exp(-((mask_d-5)/2.2)**2)*11)[...,None]
for c in cortes[1:-1]: junta(yy-c)
for i,x in [(0,1420),(1,640),(2,1690),(3,330),(4,1150)]:
    d=np.where((yy>=cortes[i])&(yy<cortes[i+1]),xx-x,999.); junta(d)
Image.fromarray(np.clip(m,0,255).astype(np.uint8)).save('compositions/img/madera.webp',quality=92)
