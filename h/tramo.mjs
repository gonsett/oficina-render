// Cuadros [desde, hasta) de una parte: las partes contiguas comparten el borde, así no falta ni sobra ningún cuadro.
export const tramo = (parte, partes, dur, fps) => [Math.round((parte * dur * fps) / partes), Math.round(((parte + 1) * dur * fps) / partes)];
// Partes: ~2 s cada una, entre 4 y 20. 21/12: medido hasta 14 s por cuadro en el 3D pesado (taival 81b3da60), no ~1 s.
export const cuantasPartes = (dur) => Math.min(20, Math.max(4, Math.ceil(dur / 2)));
// Tope de minutos por tramo en el workflow (y el peor costo medido por cuadro, para la prueba).
export const TOPE_TRAMO_MIN = 55;
export const PEOR_S_CUADRO = 14;
