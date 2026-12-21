# Copias livianas desde assets/ (solo lectura): medalla recortada en círculo y farol encendido / apagado.
import os
import numpy as np
from PIL import Image, ImageDraw
aqui = os.path.dirname(os.path.abspath(__file__))
assets = os.path.join(aqui, '..', '..', 'assets')

m = Image.open(os.path.join(assets, 'medalla-muralla.png')).convert('RGBA')
w = m.width / 1212  # medidas tomadas sobre 1212 px de ancho
cx, cy, r = 606 * w, 632 * w, 582 * w
m = m.crop((int(cx - r), int(cy - r), int(cx + r), int(cy + r))).resize((1100, 1100), Image.LANCZOS)
k = Image.new('L', (4400, 4400), 0)
ImageDraw.Draw(k).ellipse((6, 6, 4393, 4393), fill=255)
m.putalpha(k.resize((1100, 1100), Image.LANCZOS))
m.save(os.path.join(aqui, 'medalla.webp'), quality=93)

f = Image.open(os.path.join(assets, 'farol-calle.png')).convert('RGB')
def recorta(img, nombre):  # el fondo negro pasa a transparente para que no se vea el rectángulo
    v = np.array(img).astype(float)
    al = np.clip((v.max(axis=2) - 5) / 38, 0, 1)
    h, w = al.shape
    y, x = np.mgrid[0:h, 0:w]
    al *= np.clip(np.minimum(x, w - 1 - x) / 220, 0, 1) * np.clip(np.minimum(y, h - 1 - y) / 12, 0, 1)
    Image.fromarray(np.dstack([v, al * 255]).clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(aqui, nombre), quality=93)


recorta(f, 'farol-on.webp')
a = np.array(f).astype(float)
gris = a @ np.array([.25, .55, .2])
H = a.shape[0]
luz = np.maximum(np.clip((a[..., 0] - a[..., 2]) / 60, 0, 1), np.clip((gris - 110) / 60, 0, 1))[..., None]           # donde había luz cálida
apagado = np.stack([gris * .62, gris * .74, gris * 1.02], axis=2) * (1 - luz * .62)
recorta(Image.fromarray(np.where(luz > 0, apagado, a * .9).clip(0, 255).astype(np.uint8)), 'farol-off.webp')
print(m.size, f.size)
