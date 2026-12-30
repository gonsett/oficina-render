// Para el render final del render partido: el lienzo 3D se cambia por fondo.mp4 (ya horneado) y se sacan sus scripts.
// Convención de la plantilla (plantillas/linea): <canvas id="lienzo" ...> en una línea y <script data-lienzo ...> para el 3D.
// Genérico desde el 11/12 (antes, reemplazos a mano solo para Taival).
import { readFileSync, writeFileSync } from 'node:fs';
export function aFondo(h) {
  const dur = /data-composition-id="[^"]*"[^>]*data-duration="([\d.]+)"|data-duration="([\d.]+)"[^>]*data-composition-id/.exec(h);
  const d = dur ? (dur[1] || dur[2]) : null;
  if (!d) throw new Error('index.html sin data-duration en la composición');
  if (!/<canvas id="lienzo"[^>]*>(\s*<\/canvas>)?/.test(h)) throw new Error('index.html sin <canvas id="lienzo">');
  let n = h.replace(/<canvas id="lienzo"([^>]*)>(\s*<\/canvas>)?/, (_, at) => {
    const estilo = /style="([^"]*)"/.exec(at)?.[1] || 'position:absolute;left:0;top:0;width:1080px;height:1920px';
    // 26/12 causa 57: conserva el id «lienzo»; si no, el reel que lo busca (moverlo, opacidad, CSS) se rompe y sale vacío.
    return `<video id="lienzo" src="fondo.mp4" data-start="0" data-duration="${d}" data-track-index="0" muted playsinline style="${estilo}"></video>`;
  });
  n = n.replace(/[ \t]*<script\b[^>]*\bdata-lienzo\b[^>]*>[\s\S]*?<\/script>\n?/g, '');
  // El reel sabe que ya no dibuja el 3D: window.HORNEADO (lienzoRender queda sin definir).
  n = n.replace(/<head>/i, '<head>\n<script>window.HORNEADO = true;</script>');
  return n;
}
if (process.argv[1]?.endsWith('a-fondo.mjs') && process.argv[2]) writeFileSync(process.argv[2], aFondo(readFileSync(process.argv[2], 'utf8')));
