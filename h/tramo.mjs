// Cuadros [desde, hasta) de una parte: las partes contiguas comparten el borde, así no falta ni sobra ningún cuadro.
export const tramo = (parte, partes, dur, fps) => [Math.round((parte * dur * fps) / partes), Math.round(((parte + 1) * dur * fps) / partes)];
// Partes: ~3 s cada una (una máquina sin placa de video tarda ~1 min por segundo de 3D), entre 4 y 20.
export const cuantasPartes = (dur) => Math.min(20, Math.max(4, Math.ceil(dur / 3)));
