# python cuadros.py salida t0 t1 paso  -> hojas de contacto del reel
import sys, os, io, asyncio, functools, threading, http.server
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
aqui = os.path.dirname(os.path.abspath(__file__)); raiz = os.path.dirname(os.path.dirname(aqui))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=raiz))
threading.Thread(target=srv.serve_forever, daemon=True).start()
async def main(nom, ts):
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1080, 'height': 1920}); err = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html', wait_until='networkidle')
        await pg.evaluate('document.fonts.ready')
        fs = []
        for t in ts:
            await pg.evaluate(f'window.__timelines.main.seek({t}, false); window.lienzoRender({t})')
            await pg.wait_for_timeout(60); a = await pg.evaluate(f'(()=>{{const s=performance.now(); window.lienzoRender({t}); return Math.round(performance.now()-s)}})()'); print(t, a, end='; ')
            im = Image.open(io.BytesIO(await pg.screenshot(type='png'))).convert('RGB')
            im.save(os.path.join(aqui, f'f{t:05.2f}.png')); fs.append((t, im))
        await b.close()
    for h in range(0, len(fs), 8):
        hoja = Image.new('RGB', (4 * 450, 2 * 800), 'white')
        for i, (t, im) in enumerate(fs[h:h+8]):
            m = im.resize((446, 793)); d = ImageDraw.Draw(m); d.rectangle((0, 760, 70, 793), fill='black'); d.text((8, 770), f'{t}', fill='white')
            hoja.paste(m, (i % 4 * 450, i // 4 * 800))
        hoja.save(os.path.join(aqui, f'{nom}{h//8}.jpg'), quality=88)
    print('\n'.join(err[:10]))
a, b_, s = map(float, sys.argv[2:5])
asyncio.run(main(sys.argv[1], [round(a + i * s, 2) for i in range(int(round((b_ - a) / s)) + 1)]))
