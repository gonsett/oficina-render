import io,json
N=[
"lienzo.js (window.lienzoRender, tramo final): el desplazamiento del relieve ya no depende de foco; se suelta de forma gradual entre s 28,9 y 29,5 y desde 29,5 es 0, así que la montaña queda apoyada en su lugar y solo se achica con la cámara. El desenfoque sigue aflojando hasta s 30,5. s 28,5 a 28,9 sin cambios. Revisado en cuadros cada 0,1 s de 28,9 a 30,6 (más 29,75 y 31,0): todos con montaña.",
"reel.js: se quita el fundido desde negro del arranque (solo ese; el cierre a negro del final sigue). El cuadro 0 muestra globo, barrio y línea roja a brillo pleno; brillo medio del cuadro 33,6 en s 0,0 y 0,017, 33,7 en 0,05 y 34,1 en 0,25.",
"lienzo.js: faldón de nieve y roca, con el mismo material y luz del relieve, que baja desde el borde recortado del terreno hasta el piso del globo, sin cambiar tamaño ni posición del globo. Solo se ve dentro del globo en el tramo final. Tapa un tramo corto de línea abajo a la derecha que antes se veía flotando a través del hueco. Revisado en s 31,75 y 34,75.",
"Conservado: sombreado de nieve y roca, línea de s 12 a 24, filete y punto del cierre, portada, medalla, barrio, app, títulos y rótulos; no se tocó su código."]
io.open('revision/ARREGLOS.json','w',encoding='utf-8').write(json.dumps({"ronda":3,"notas":[{"nota":i+1,"hecho":h} for i,h in enumerate(N)]},ensure_ascii=False,indent=1))
