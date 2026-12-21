import asyncio, functools, threading, http.server, os
from playwright.async_api import async_playwright
raiz = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=raiz))
threading.Thread(target=srv.serve_forever, daemon=True).start()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1080, 'height': 1920})
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html', wait_until='networkidle')
        await pg.evaluate('window.lienzoRender(23)')
        for xy in ['460,1370', '500,1350']:
            print(xy, await pg.evaluate(f'window.__dbg({xy})'))
        await b.close()
asyncio.run(main())
