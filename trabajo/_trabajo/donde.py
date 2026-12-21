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
        pg.evaluate(f'window.__timelines.main.seek({t}, false); window.lienzoRender({t})'); pg.wait_for_timeout(100)
        return np.array(Image.open(io.BytesIO(pg.screenshot())).convert('RGB')).astype(float)
    for off in ['', 'fuga', 'paso', 'vin', 'grano', 'flares']:
        a=foto(11.2) if not off else None
        if off:
            foto(11.2); pg.evaluate(f"document.getElementById('{off}').style.display='none'"); a=np.array(Image.open(io.BytesIO(pg.screenshot())).convert('RGB')).astype(float); pg.evaluate(f"document.getElementById('{off}').style.display=''")
        r,g,bl=a[...,0],a[...,1],a[...,2]; x=(g>r)&(bl>=g-(g-r)*.01)&(((bl==a.max(2))&((g-r)>=.667*(bl-r)))|((g==a.max(2))&((bl-r)>=.5*(g-r))))
        ys,xs=np.nonzero(x); print(off, int(x.sum()), (xs.min(),xs.max(),ys.min(),ys.max()) if x.any() else None, a[ys[:4],xs[:4]].tolist())
    print(err[:5])
    b.close()
