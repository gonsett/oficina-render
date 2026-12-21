# hoja de cuadros del estado actual: python ver.py salida.png t1 t2 ...
import sys, os, functools, threading, http.server
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(Q, directory=raiz))
threading.Thread(target=srv.serve_forever, daemon=True).start()
sal, ts = sys.argv[1], [float(x) for x in sys.argv[2:]]
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width':1080,'height':1920}); err=[]
    pg.on('pageerror', lambda e: err.append(str(e)))
    pg.on('console', lambda m: err.append(m.text) if m.type in ('error','warning') else None)
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html', wait_until='networkidle'); pg.evaluate('document.fonts.ready')
    os.makedirs(os.path.join(raiz,'_trabajo','f'), exist_ok=True); fs=[]
    for t in ts:
        pg.evaluate(f'window.__timelines.main.seek({t}, false); window.lienzoRender({t})'); pg.wait_for_timeout(150)
        r = os.path.join(raiz,'_trabajo','f',f't{t:05.2f}.png'); pg.screenshot(path=r); fs.append((t,r))
    b.close()
c=min(6,len(fs)); f=(len(fs)+c-1)//c
h=Image.new('RGB',(c*364,f*644),'white')
for i,(t,r) in enumerate(fs):
    im=Image.open(r).convert('RGB').resize((360,640)); d=ImageDraw.Draw(im); d.rectangle((0,615,70,640),fill='black'); d.text((8,622),f'{t}',fill='white'); h.paste(im,(i%c*364,i//c*644))
h.save(os.path.join(raiz,'_trabajo',sal))
print('\n'.join(err[:10]))
