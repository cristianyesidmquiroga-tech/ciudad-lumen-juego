# Aprendizajes

Errores que ya pasaron en este repo y cómo evitarlos. Una línea por caso, con fecha.

- 2026-12-04: una vista conectada al estado antes de entrar al árbol corría `_al_cargar_foto` con sus nodos en null → `VistaPartida.conectar` espera la señal `ready` si el nodo aún no está listo.
- 2026-12-04: clonar gdUnit4 en Windows sin `core.longpaths` deja archivos sin bajar → clonar con `-c core.longpaths=true`.
- 2026-12-04: las fichas tapaban el nombre de la casilla → van en la mitad de abajo de la casilla; revisar siempre con captura.
- 2026-12-04: con el tamaño del tablero leído de la foto, pedir la posición de una ficha sin foto dividía por cero → `GeometriaTablero.celda` devuelve (0, 0) si el tamaño no es válido.
- 2026-12-04: probar la cámara llamando `actualizar_camara` en bucle no deja correr los tweens de las fichas → esperar con `await_millis` a que la ficha llegue antes de dar los pasos.
- 2026-12-04: Three.js copiado al repo (19.537 líneas) tumbaba el límite de 700 y minificarlo escondía el código → las librerías de terceros van sin tocar en `vendor/`, que el CI no cuenta.
