import numpy as np, base64
from PIL import Image
from scipy.ndimage import gaussian_filter
p='compositions/img/hoja.webp'
a=np.asarray(Image.open(p).convert('RGBA'),np.float32).copy()
for cx,cy,r in [(150,1420,115),(1330,230,90)]:
    c=a[cy-r:cy+r,cx-r:cx+r,:3]; yy,xx=np.mgrid[-r:r,-r:r]; d=np.hypot(xx,yy)
    baja=gaussian_filter(c,(7,7,0)); ref=np.median(baja[(d>r*.82)&(d<r)],0)
    g=np.clip(ref/np.maximum(baja,1),1,1.25)**.75
    w=np.clip((r*.95-d)/(r*.2),0,1)[...,None]
    c*=1+(g-1)*w
Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA').save(p,quality=93,method=3)
def b64(f): return 'data:image/webp;base64,'+base64.b64encode(open('compositions/img/'+f,'rb').read()).decode()
open('compositions/img/hoja-tex.js','w').write(''.join(f'window.{k}="{b64(f)}";\n' for k,f in [('HOJA_SRC','hoja.webp'),('RELIEVE_SRC','relieve.webp'),('MADERA_SRC','madera.webp'),('LAPIZ_SRC','lapiz.webp')]))
