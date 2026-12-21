# cuadro cada 0,1 s de 11 a 14 (tonos 150-200) + luminancia alta 13,4-25 + contraste del rojo + 33,0-33,6
import os, io, functools, threading, http.server, numpy as np
from playwright.sync_api import sync_playwright
from PIL import Image
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(Q, directory=raiz))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width':1080,'height':1920}); err=[]
    pg.on('pageerror', lambda e: err.append(str(e))); pg.on('response', lambda r: err.append(r.url) if r.status>=400 else None)
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html', wait_until='networkidle'); pg.evaluate('document.fonts.ready')
    def foto(t):
        pg.evaluate("document.getElementById('fuga').style.display='none'")
        pg.evaluate(f'window.__timelines.main.seek({t}, false); window.lienzoRender({t})'); pg.wait_for_timeout(100)
        return np.array(Image.open(io.BytesIO(pg.screenshot())).convert('RGB')).astype(float)
    tot=[]
    for i in range(31):
        t=round(11+i*.1,1); a=foto(t); r,g,bl=a[...,0],a[...,1],a[...,2]
        mx=a.max(2); c=mx-a.min(2); h=np.zeros(mx.shape); m=c>0
        h=np.where(m&(mx==r),((g-bl)/np.maximum(c,1))%6,h); h=np.where(m&(mx==g)&(mx!=r),(bl-r)/np.maximum(c,1)+2,h); h=np.where(m&(mx==bl)&(mx!=r)&(mx!=g),(r-g)/np.maximum(c,1)+4,h); h*=60
        x=m&(h>=150)&(h<=200)
        tot.append((t,int(x.sum()),int((x&(c>=8)).sum()),int(c[x].max()) if x.any() else 0))
    print('cian (t, todos, con croma>=8, croma max):',[q for q in tot if q[1]])
    for t in [14,16,18,20,21,21.5,22,22.5,23,24,25,25.9]:
        a=foto(t); L=(a@[.2126,.7152,.0722])/255
        print('lum>95%',t,round(float((L>.95).mean())*100,3),'%')
    def lin(v):
        v=v/255; return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
    for t in [20.2,20.75,22,23,24,24.5]:
        a=foto(t); pg.evaluate("document.querySelectorAll('.titular').forEach(e=>e.style.visibility='hidden')"); f=np.array(Image.open(io.BytesIO(pg.screenshot())).convert('RGB')).astype(float)
        pg.evaluate("document.querySelectorAll('.titular').forEach(e=>e.style.visibility='')")
        rojo=(np.abs(a-[255,59,31]).sum(2)<30); rojo[:250]=False; rojo[560:]=False
        Lf=lin(f[rojo])@[.2126,.7152,.0722]; Lr=float(lin(np.array([255.,59,31]))@[.2126,.7152,.0722])
        cr=(Lr+.05)/(Lf+.05); print('contraste',t,'pix',int(rojo.sum()),'p5',round(float(np.percentile(cr,5)),2),'min',round(float(cr.min()),2))
    print(err[:5])
    b.close()
