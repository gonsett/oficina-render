# Fotografía cuadros del reel en Chrome y arma una hoja de contacto. Uso: python revisar.py 0.6 3 8 ...
import sys, os, asyncio, functools, threading, http.server
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw

raiz = os.path.dirname(os.path.abspath(__file__))
class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quieto, directory=raiz))
threading.Thread(target=srv.serve_forever, daemon=True).start()

async def main(ts):
    os.makedirs(os.path.join(raiz, 'revision'), exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1080, 'height': 1920})
        errores = []
        pg.on('response', lambda r: errores.append(str(r.status)+' '+r.url) if r.status >= 400 else None)
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.on('console', lambda m: errores.append(m.text) if m.type in ('error', 'warning') else None)
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html', wait_until='networkidle')
        await pg.evaluate('document.fonts.ready')
        fotos = []
        for t in ts:
            await pg.evaluate(f'window.__timelines.main.seek({t}, false); window.lienzoRender({t})')
            await pg.wait_for_timeout(120)
            ruta = os.path.join(raiz, 'revision', f't{t:05.2f}.jpg')
            await pg.screenshot(path=ruta, quality=88, type='jpeg')
            fotos.append((t, ruta))
        await b.close()
    cols = min(4, len(fotos)); filas = (len(fotos) + cols - 1) // cols
    hoja = Image.new('RGB', (cols * 450, filas * 800), 'white')
    for i, (t, r) in enumerate(fotos):
        im = Image.open(r).resize((446, 793)); d = ImageDraw.Draw(im); d.rectangle((0, 760, 80, 793), fill='black'); d.text((8, 770), f'{t}', fill='white')
        hoja.paste(im, (i % cols * 450, i // cols * 800))
    hoja.save(os.path.join(raiz, 'revision', 'hoja.jpg'), quality=86)
    print('\n'.join(errores[:15]))

asyncio.run(main([float(x) for x in sys.argv[1:]]))
