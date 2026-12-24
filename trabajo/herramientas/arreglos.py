import json,io
N=[
(1,"lienzo.js (sombreado del terreno): nieve blanca fría siempre más clara que la roca gris oscura, azul solo en sombra; nieve según pendiente suavizada, con transición gradual (paredes limpias, repisas tenues); paredes con proyección triplanar de una textura de roca fracturada precalculada (grietas y relieve), que además evita que la GPU pierda el contexto y deje la montaña negra. s 28,5 a 29,5: montaña desenfocada en el tercio inferior. Revisado en s 17,5, 19,75, 20,5, 28,75 y 29,0."),
(2,"lienzo.js, s 20 a 21,5: el trazo se sigue viendo donde un cerro se cruza y el brillo de la punta se atenúa si el terreno la tapa. reel.js: rótulos de los pasos al costado o debajo de la punta. Cálculo de oclusión de los últimos 2 km cada 0,25 s entre 20,0 y 21,5: sin tramos tapados; cuadros revisados."),
(3,"reel.js, s 33,0 a 33,75: se enciende el filete de la base calzado con su borde, se cierra en su lugar hasta un punto rojo con aro fino (radio 25) y ese punto viaja por fuera del globo hasta la última A, con estela corta continua y desenfocada. Sin elipses. Revisado en s 33,0, 33,25, 33,5, 33,65, 33,75 y 33,9."),
(4,"lienzo.js, s 12 a 24: luz de luna fija respecto del cuadro, mismo balance frío y exposición recalibrada. Brillo medio medido de y 700 a 1920 en muestras entre s 12,5 y 24: de 82 a 90."),
(5,"lienzo.js, s 12 a 24: ruta suavizada en un tubo continuo de color y grosor parejos, sin esferas, pintado después de los copos para que no formen cuentas. Revisado a tamaño completo en s 19,75."),
(6,"Conservados: portada, medalla, globo y barrio de s 0 a 7, app, títulos, rótulos y composición del cierre. El nuevo sombreado de la nota 1 también se ve en la montaña pequeña dentro del globo (s 30 a 36)."),
]
io.open('revision/ARREGLOS.json','w',encoding='utf-8').write(json.dumps({"ronda":2,"notas":[{"nota":n,"hecho":h} for n,h in N]},ensure_ascii=False,indent=1))
