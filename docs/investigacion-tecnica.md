# Investigación técnica de Ciudad Lumen

Qué se puede usar hoy (diciembre de 2026) para el cliente Godot web, el servidor Go, el 3D, la cara en vivo y la privacidad. Cada dato lleva su fuente. Lo que no se pudo comprobar está marcado como **no verificado**.

Fecha de consulta de todas las fuentes: 2026-12-02.

---

## Versiones exactas (consultadas hoy)

| Pieza | Versión | Fecha | Fuente |
|---|---|---|---|
| Godot estable | **4.7.2** | 2026-08-18 | [archivo de descargas](https://godotengine.org/download/archive/) |
| Godot en prueba | 4.8-rc1 | 2026-11-27 | mismo archivo |
| Go | **go1.27.4** (también 1.26.11 con soporte) | — | [go.dev/dl](https://go.dev/dl/?mode=json) |
| coder/websocket | **v1.8.15** (ISC) | 2026-06-15 | [proxy de Go](https://proxy.golang.org/github.com/coder/websocket/@latest), [pkg.go.dev](https://pkg.go.dev/github.com/coder/websocket) |
| gorilla/websocket | v1.5.3 (BSD-2) | 2024-06-14 | [proxy de Go](https://proxy.golang.org/github.com/gorilla/websocket/@latest) |
| pgx | v5.13.0 (MIT) | 2026-11-11 | [proxy de Go](https://proxy.golang.org/github.com/jackc/pgx/v5/@latest) |
| @mediapipe/tasks-vision | **1.2.3** (Apache-2.0) | 2026-11-11 | [registro npm](https://www.npmjs.com/package/@mediapipe/tasks-vision) |
| gdUnit4 | **v6.2.3** (MIT) | 2026-11-01 | [GitHub](https://github.com/godot-gdunit-labs/gdUnit4) |
| gdUnit4-action | v1.4.3 (MIT) | 2026-11-17 | [GitHub](https://github.com/godot-gdunit-labs/gdUnit4-action) |
| GUT | v9.6.1 (MIT) | 2026-07-09 | [GitHub](https://github.com/bitwes/Gut) |
| gdtoolkit | 4.5.0 (MIT) | 2025-10-09 | [PyPI](https://pypi.org/project/gdtoolkit/) |
| GDScript-formatter (GDQuest) | 0.28.0 (MIT) | 2026-10-30 | [GitHub](https://github.com/GDQuest/GDScript-formatter) |
| godot-vrm (V-Sekai) | tag v2.1.0 (MIT) | último push 2026-07-08 | [GitHub](https://github.com/V-Sekai/godot-vrm) |
| Phantom Camera | v0.12.1 (MIT) | 2026-12-02 | [GitHub](https://github.com/ramokz/phantom-camera) |
| godot-ci (imagen Docker) | 4.7.2-stable (MIT) | 2026-08-18 | [GitHub](https://github.com/abarichello/godot-ci) |
| setup-godot (Chickensoft) | v2.4.3 (MIT) | 2026-10-01 | [GitHub](https://github.com/chickensoft-games/setup-godot) |

---

## 1. Godot 4 para web

### Hallazgos verificados
- Solo funciona el renderizador **Compatibility** (WebGL 2.0). Forward+ y Mobile no corren en web. WebGPU aún no está soportado. [Docs export web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
- Godot 4.7 no trajo WebGPU oficial. Su cambio web fue wasm64 (memoria de más de 4 GB), pero casi ningún navegador lo usa por defecto. Existe un fork no oficial con WebGPU ([komm64/godot-webgpu](https://github.com/komm64/godot-webgpu)). [Notas 4.7](https://godotengine.org/releases/4.7/)
- Desde 4.3 la exportación por defecto es **de un solo hilo**. No necesita SharedArrayBuffer ni encabezados especiales. [Docs](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html), [informe 4.3](https://godotengine.org/article/progress-report-web-export-in-4-3/)
- Con hilos activados hacen falta `Cross-Origin-Opener-Policy: same-origin` y `Cross-Origin-Embedder-Policy: require-corp`. Si el hosting no deja ponerlos, la opción PWA los simula con un service worker.
- Los hilos con COEP bloquean llamadas a otros dominios y dan problemas en Safari y Firefox de Android. [Informe 4.3](https://godotengine.org/article/progress-report-web-export-in-4-3/)
- C# no exporta a web en Godot 4. Hay que usar **GDScript**. [Docs](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
- Red en web: solo HTTP, WebSocket cliente y WebRTC. Nada de UDP ni TCP crudo.
- Móviles: corre, pero más lento que una app nativa. Safari tiene fallos de WebGL 2 que otros navegadores no tienen.
- Tamaño: el `.wasm` oficial pesa unos **38-42 MB** sin comprimir y unos **5-9 MB** con Brotli o gzip. [Informe 4.3](https://godotengine.org/article/progress-report-web-export-in-4-3/), [jion.in](https://jion.in/devlog/godot-web-minification)
- Una plantilla propia solo 2D (`disable_3d=yes`, `optimize=size_extra`, `lto=full`) baja a unos 16 MB, o 3-4 MB comprimido. [popcar](https://popcar.bearblog.dev/how-to-minify-godots-build-size/), [docs de tamaño](https://docs.godotengine.org/en/stable/engine_details/development/compiling/optimizing_for_size.html)
- Compilar con LTO pide 8 GB de RAM libres (12-16 GB instalados). [Docs de tamaño](https://docs.godotengine.org/en/stable/engine_details/development/compiling/optimizing_for_size.html)
- Audio: en un solo hilo se usa "sample playback" para que no suene roto. [Informe 4.3](https://godotengine.org/article/progress-report-web-export-in-4-3/)

### Hosting
- GitHub Pages: comprime con gzip al vuelo. Sirve para un solo hilo. [Docs](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
- Cloudflare Pages: **límite de 25 MiB por archivo**. El `.wasm` oficial (~38 MB) no cabe. [Límites](https://developers.cloudflare.com/pages/platform/limits/)
- itch.io: no comprime al vuelo. Su modo SharedArrayBuffer usa `coep:credentialless`, que Safari no soporta.
- `serve.py` de Godot es solo para pruebas locales.

### Recomendación
- Godot **4.7.2**, GDScript, exportación **sin hilos**, renderizador Compatibility desde el día 1 (también en 2D).
- Hostear en el VPS propio con Coolify (Caddy o nginx), con Cloudflare delante como proxy. Subir `.wasm` y `.pck` **precomprimidos con Brotli** y `Cache-Control` largo con nombre versionado.
- Fase 1 (2D): probar plantilla propia con `disable_3d=yes` solo si el peso molesta. En fase 2 se vuelve a la plantilla con 3D.
- Pasar a 4.8 cuando salga 4.8.1, no antes.

### Riesgos
- Safari y iPhone: WebGL 2 inestable. Probar en iPhone real desde la fase 1.
- Peso inicial: 5-9 MB antes de ver algo. Poner pantalla de carga propia.
- Si un día se activan hilos, COEP puede romper llamadas a otros dominios.

---

## 2. Arquitectura para pasar de 2D a 3D sin reescribir

### Hallazgos verificados
- Godot recomienda autoloads solo para sistemas amplios que manejan sus propios datos. El estado global en un solo objeto hace difícil rastrear errores. Alternativas: funciones `static`, `static var` y Resources. [Docs autoloads](https://docs.godotengine.org/en/stable/tutorials/best_practices/autoloads_versus_regular_nodes.html)
- Patrón real usado en plantillas: modelos en clases `RefCounted`, vistas en nodos, y los modelos avisan a las vistas con señales. [godot-tactical-rpg (resumen DeepWiki)](https://deepwiki.com/ramaureirac/godot-tactical-rpg/6.1-model-view-separation)
- Patrón "bus de eventos": un autoload solo con señales, sin lógica ni estado. [billgun/godot-game-template](https://github.com/billgun/godot-game-template)
- Riesgo conocido del bus de eventos: se vuelve un cajón de sastre. [Uhiyama Lab](https://uhiyama-lab.com/en/notes/godot/godot-dependency-management-cyclic-reference/)

### Clave de este proyecto
- El servidor Go es autoritativo. **Las reglas viven en Go, no en Godot.** El cliente solo guarda un espejo del estado que manda el servidor.
- Así el cambio 2D → 3D solo toca la vista. El estado, la red y las reglas no cambian.

### Recomendación (cliente)
```
cliente/
├── autoload/
│   ├── red.gd          WebSocketPeer, cola de mensajes, reconexión
│   └── partida.gd      espejo del estado (RefCounted) + señales
├── datos/              Resources visuales por casilla (.tres): ícono, color, modelo 3D
├── vistas/
│   ├── vista2d/        escena del tablero 2D, escucha señales
│   └── vista3d/        escena de la ciudad 3D, escucha las mismas señales
├── ui/                 HUD común a las dos vistas
└── pruebas/            gdUnit4
```
- `partida.gd` emite señales con nombre de negocio: `dados_lanzados`, `ficha_movida`, `propiedad_comprada`, `turno_cambiado`. Ninguna vista modifica el estado; solo manda pedidos por `red.gd`.
- Una interfaz común de vista (mover ficha, mostrar compra, animar dados). Cada vista la cumple a su modo.
- **Una sola fuente de verdad del tablero:** el JSON de casillas vive en el servidor y el cliente lo recibe al entrar. Los `.tres` de Godot solo guardan lo visual, enlazado por id de casilla. Así no se duplican precios ni reglas.
- Animaciones con cola: el servidor responde al instante, la vista reproduce eventos en orden.

### Riesgos
- Meter reglas "temporales" en GDScript para probar rápido. Luego hay dos fuentes de verdad.
- Autoload `partida.gd` gigante. Dividir por responsabilidad cuando pase de ~300 líneas.

---

## 3. Multijugador: Godot ↔ Go

### Hallazgos verificados (cliente)
- `WebSocketPeer` necesita `poll()` en cada frame. `send_text()` para JSON, `send()`/`put_packet()` para binario. [Docs WebSocketPeer](https://docs.godotengine.org/en/stable/classes/class_websocketpeer.html)
- En web **no funcionan**: `handshake_headers`, `heartbeat_interval`, modo servidor. Usar `wss://` con dominio, no IP.
- Consecuencia: el token de sesión no puede ir en un encabezado. Va en el primer mensaje tras conectar (no en la URL, para que no quede en logs).

### Hallazgos verificados (servidor)
- **coder/websocket v1.8.15**: ISC, cero dependencias, soporte de `context.Context`, ping/pong, compresión, subpaquete `wsjson`. Mantenido por Coder; último push 2026-11-25. [pkg.go.dev](https://pkg.go.dev/github.com/coder/websocket), [GitHub](https://github.com/coder/websocket)
- **gorilla/websocket**: última versión etiquetada v1.5.3 (junio 2024). Tiene la vulnerabilidad **GO-2026-6278** (llave de máscara con aleatorio débil), publicada 2026-08-25. El arreglo solo existe como pseudo-versión sin etiqueta. [Aviso GO-2026-6278](https://pkg.go.dev/vuln/GO-2026-6278)
- La regla del proyecto prohíbe versiones con vulnerabilidades conocidas, así que gorilla queda fuera.

### Recomendación
- Servidor: **coder/websocket v1.8.15** + pgx v5.13.0 + Go 1.27.4. Seguir la skill `estructura-go` al crear el repo.
- `Accept` con `OriginPatterns` limitado al dominio del cliente. Nunca `InsecureSkipVerify` en producción.
- **Una goroutine por sala** dueña de su estado. Los jugadores mandan comandos por un canal. Sin mutex repartidos.
- Formato: **JSON en texto** para el juego (pocos mensajes, fácil de depurar). Sobre fijo:
  `{"v":1,"t":"comprar","seq":42,"d":{...}}` (versión, tipo, número de secuencia, datos).
- **Binario** solo para la cara en vivo (fase 3).
- Reconexión: el servidor guarda el asiento N segundos (ej. 60). Al volver, el cliente manda su token y el último `seq` visto; el servidor responde con una **foto completa del estado**. Reintentos del cliente con espera creciente (1, 2, 4, 8 s, tope 30 s).
- Salas: código corto para invitar, máximo de jugadores fijo, estado guardado en PostgreSQL al final de cada turno para sobrevivir un reinicio.

### Cómo evitar trampas
- El servidor tira los dados con `crypto/rand`. El cliente nunca manda un resultado, solo la intención ("tirar").
- Cada comando se valida contra el estado: ¿es su turno?, ¿tiene el dinero?, ¿la casilla está libre?
- `seq` por jugador para descartar mensajes repetidos o viejos.
- Límite de mensajes por segundo y tamaño máximo por mensaje (`SetReadLimit`).
- El cliente solo recibe lo que debe ver (ej. cartas de otros ocultas).
- Bots, si hay, también en Go.

### Riesgos
- `heartbeat_interval` no sirve en web: el ping lo debe iniciar el servidor (coder/websocket tiene `Ping`).
- Redes móviles cortan sockets en segundo plano. La reconexión debe probarse desde la fase 1.

---

## 4. Primera persona y mapa grande en web

### Hallazgos verificados
- Compatibility soporta: **LightmapGI** (mostrar; hornear requiere GPU con RenderingDevice, o sea, se hornea en el PC), sondas de reflejo (2 por malla), SSAO y glow. **No** soporta VoxelGI, SDFGI, niebla volumétrica ni SSR. Máximo 8 luces omni/spot por malla. [Docs renderizadores](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html)
- Las funciones no listadas (MultiMesh, LOD de mallas, visibility ranges) están en todos los renderizadores, quizá más lentas. Misma fuente.
- **Visibility ranges (HLOD)**: cambia una malla cercana por una más simple o un sprite lejos; varias mallas pueden reemplazarse por una fusionada. [Docs](https://docs.godotengine.org/en/stable/tutorials/3d/visibility_ranges.html)
- **Occlusion culling**: el módulo Embree se compila para `wasm32` (revisado en el código fuente de 4.7.2, `modules/raycast/config.py`). Su rendimiento real en web **no verificado**; medir.
- Carga por partes: se puede descargar un `.pck` extra con `HTTPRequest` y montarlo con `ProjectSettings.load_resource_pack()`. Que `load_threaded_request` no bloquee en web sin hilos: **no verificado**.

### Técnicas recomendadas
- Iluminación **horneada** (LightmapGI) + una sola luz direccional sin sombras dinámicas o con sombras cortas.
- Edificios y árboles repetidos con **MultiMesh**.
- Ciudad en bloques: cada bloque con versión cercana y versión fusionada lejana (visibility ranges).
- Niebla de distancia simple para cortar la vista y ocultar el cambio de detalle.
- Texturas en atlas, pocas materiales, compresión VRAM para escritorio y móvil.
- Presupuesto de partida (regla práctica, **no verificada**): menos de ~300 draw calls en escritorio y ~100-150 en móvil. Medir con el monitor de Godot.

### Jugadores visibles
- Un juego de tablero tiene 2-6 jugadores. Seis avatares se pueden mostrar si cada uno es liviano (sugerido: menos de 20 mil triángulos, 1-2 materiales). Cifra **no verificada**; medir en un móvil de gama media.
- Espectadores: sin avatar.

### Primera o tercera persona: recomendación
**Tercera persona por defecto**, con vista aérea del tablero a un botón. Primera persona como modo opcional.
- En primera persona el jugador **no ve su propia cara**: la cara en vivo solo luce en tercera persona.
- Un juego de propiedades exige ver el tablero completo para decidir. En primera persona se pierde esa vista.
- La primera persona exige detalle a la altura de los ojos (más polígonos y texturas) y puede marear.
- Las fichas se mueven por turnos: caminar casilla por casilla en primera persona hace lentas las partidas. Mejor animación automática de cámara.
- Addon útil: Phantom Camera (MIT) para cámaras de seguimiento y transiciones.

### Riesgos
- Mapa grande + 6 avatares + cámara web en un móvil puede no llegar a 30 fps. Probar pronto en un teléfono real.
- Lightmaps grandes aumentan la descarga. Hornear con resolución moderada.

---

## 5. Seguimiento facial en web

### Hallazgos verificados
- **MediaPipe Face Landmarker**: 478 puntos 3D, **52 blendshapes** (0 a 1) y matriz 4x4 de pose de la cabeza. Paquete `@mediapipe/tasks-vision` (1.2.3, Apache-2.0). Modelo `face_landmarker.task` (~4 MB, float16, Apache-2.0). [Docs](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker), [guía web](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js), [tarjeta del modelo](https://huggingface.co/litert-community/MediaPipe-FaceLandmarker)
- Modo `VIDEO` con `detectForVideo()` y `delegate: "GPU"`. Los blendshapes izquierdo/derecho son de la persona; si la imagen va espejada, se invierten.
- La tarjeta del modelo dice que **no sirve para reconocer identidad** y no guarda una representación única de la cara.
- Latencia reportada: 15-20 ms por frame en escritorio con Wasm ([issue #5872](https://github.com/google-ai-edge/mediapipe/issues/5872)); 8-12 ms en Android con GPU ([MVP Factory](https://mvpfactory.io/blog/wiring-android-s-camerax-to-a-quantized-face-mesh-model-for-real-time-ar-makeup)). Cifras de terceros, no oficiales.
- Correrlo en un Web Worker con OffscreenCanvas: **no verificado** para este modelo.

### Alternativas
| Opción | Licencia | Estado | Uso |
|---|---|---|---|
| MediaPipe tasks-vision 1.2.3 | Apache-2.0 | activo (2026-11) | **recomendado** |
| Kalidokit 1.1.5 | MIT | npm sin cambios desde 2022-02 | convierte puntos en rotaciones; ya no hace falta |
| Human (@vladmandic/human) 3.3.6 | MIT | última versión 2025-08 | más pesado (TF.js), muchos modelos |

Fuentes: [registro npm](https://www.npmjs.com/package/kalidokit), [GitHub kalidokit](https://github.com/yeemachine/kalidokit), [GitHub human](https://github.com/vladmandic/human).

### De JavaScript a Godot web
- `JavaScriptBridge`: `get_interface()`, `eval()`, `create_callback()`. Las callbacks reciben **un solo `Array`** y hay que guardar su referencia o se liberan. `eval` devuelve números, booleanos, texto y binario (como `PackedByteArray`); objetos devuelven `null`. [Docs JavaScriptBridge](https://docs.godotengine.org/en/stable/tutorials/platform/web/javascript_bridge.html)
- El script de MediaPipe se carga con "Head Include" o una plantilla HTML propia.
- Recomendación: JS guarda el último resultado ya cuantizado (52 bytes + pose). Godot lo lee **una vez por frame** con un solo `eval` que devuelve bytes. Evitar 52 lecturas de propiedades por frame. Costo real **no medido**.
- Servir el `.wasm` y el modelo de MediaPipe desde el propio dominio, no desde un CDN externo (privacidad y CSP).
- La cámara exige HTTPS y pedirla tras un clic del usuario.

### Avatares con blendshapes
- **godot-vrm** (V-Sekai, MIT, Godot 4.0+): importa VRM 0.0 y 1.0, expresiones por blendshape y shader MToon. [GitHub](https://github.com/V-Sekai/godot-vrm). Fork activo para 4.3+: [AzPepoze/godot-vrm](https://github.com/AzPepoze/godot-vrm) (v2.6.1, 2026-09).
- Que MToon funcione en Compatibility y en web: **no verificado**. Probar antes de elegir.
- VRM trae expresiones estándar (vocales, parpadeo, emociones), no las 52 de ARKit. Para copiar la cara completa el modelo necesita los 52 blendshapes ("perfect sync"). Si no, mapear los 52 a las expresiones VRM.
- **VRoid Studio**: los modelos creados se pueden usar en juegos comerciales. No se puede hacer un editor de avatares dentro del juego con sus piezas. [Guía VRoid](https://vroid.com/en/studio/guidelines), [FAQ](https://vroid.pixiv.help/hc/en-us/articles/4405813333657-Can-I-use-the-models-created-with-VRoid-Studio-Stable-Ver-for-commercial-purposes)
- **Ready Player Me cerró**: Netflix lo compró (dic. 2025) y el servicio se apagó el 2026-01-31. No usar. [Genies](https://genies.com/blog/ready-player-me-shutdown), [Avatar SDK](https://avatarsdk.com/blog/2026/01/15/switch-from-ready-player-me-to-avatar-sdk-fast-familiar-production-ready/)

### Red y ancho de banda (cálculo propio)
- Por frame: 52 blendshapes en 1 byte + rotación de cabeza 3×2 bytes + 4 de cabecera ≈ **62 bytes**.
- A 15 envíos por segundo: ≈ 0,9 KB/s por jugador.
- Sala de 6: el servidor recibe ~5,6 KB/s y reenvía ~28 KB/s. Asumible.
- En JSON con decimales sería unas 20 veces más. Por eso binario.
- Mejoras: mandar solo los ~20 blendshapes que el avatar usa, solo cuando cambian, e interpolar al recibir.
- Latencia que ve otro jugador (estimada): cámara ~33 ms + modelo ~10-20 ms + red + colchón de interpolación ~100 ms ≈ 150-250 ms. Suficiente para gestos, no para labios exactos.

### Riesgos
- Godot y MediaPipe comparten el hilo principal y la GPU. En móvil puede bajar el fps del juego. Limitar la detección a 15 fps.
- Dos contextos WebGL (Godot y MediaPipe) en el mismo móvil: consumo de memoria **no medido**.
- Iluminación mala o lentes reducen la calidad.

---

## 6. Privacidad de la cara

### Hallazgos verificados (Colombia)
- **Ley 1581 de 2012, art. 5**: los "datos biométricos" son datos sensibles. [Función Pública](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981)
- **Art. 6, lit. a**: se pueden tratar si el titular da "autorización explícita".
- **Art. 7**: queda proscrito el tratamiento de datos de niños, niñas y adolescentes, salvo los de naturaleza pública. (La Corte, en la Sentencia C-748 de 2011, condicionó este artículo; detalle **no verificado** aquí).
- **Decreto 1377 de 2013, art. 6**: hay que informar que no está obligado a autorizar, cuáles datos son sensibles y para qué, y obtener consentimiento expreso. **Ninguna actividad puede depender de entregar datos sensibles.** [Función Pública](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=53646)
- Consecuencia directa: **el juego debe ser 100 % jugable sin cámara.**

### Hallazgos verificados (Europa)
- **RGPD art. 4(14)**: dato biométrico es el que permite o confirma la identificación única de una persona. [gdpr-info.eu](https://gdpr-info.eu/art-4-gdpr/)
- El art. 9 (categoría especial) aplica cuando se trata para identificar. La EDPB indica que solo detectar rasgos para clasificar, sin plantillas de identidad, puede quedar fuera del art. 9. [Resumen de fuentes EDPB](https://www.osborneclarke.com/insights/facial-recognition-and-data-protection-new-guidelines-european-union)
- Aun fuera del art. 9, la imagen de la cámara sigue siendo dato personal y necesita base legal (consentimiento). Aplicación exacta a este caso: **no verificada por abogado**.

### Recomendación
- Cara en vivo **apagada por defecto**. Se activa con un interruptor y un aviso claro, separado de los términos generales.
- Todo se procesa **en el dispositivo**. Nunca se envía ni se guarda video, imagen ni los 478 puntos.
- Por red solo viajan los blendshapes y la pose, en memoria, sin guardarse en PostgreSQL ni en logs.
- Botón visible para apagar la cámara en cualquier momento. Indicador mientras está encendida.
- Bloquear la función para menores de 18 años o exigir autorización del representante.
- Política de privacidad publicada desde la fase 1 (el juego ya maneja cuentas o apodos).
- MediaPipe servido desde el propio dominio para no mandar datos a terceros.

### Riesgos
- Si algún día se guarda una foto del avatar con la cara real, pasa a ser dato biométrico guardado: cambia todo.
- Si hay jugadores de la UE, revisar con un abogado antes de lanzar la fase 3.

---

## 7. Ayudas para programar

### Pruebas
| Herramienta | Versión | Licencia | Estado | Nota |
|---|---|---|---|---|
| **gdUnit4** | v6.2.3 | MIT | activo (push 2026-12-02) | Soporta 4.5 a 4.7.1 según su README; tiene acción de GitHub, reporte JUnit y HTML. [GitHub](https://github.com/godot-gdunit-labs/gdUnit4) |
| GUT | v9.6.1 (rama 9.7.x para 4.7) | MIT | activo | Tiene CLI. [GitHub](https://github.com/bitwes/Gut) |

Recomendación: **gdUnit4 v6.2.3** + **gdUnit4-action v1.4.3**. Que soporte 4.7.2 (parche) no está listado explícitamente: probarlo.

### Linters y formato
- **gdtoolkit 4.5.0** (`gdlint`, `gdformat`), MIT. Última versión 2025-10-09: puede no reconocer sintaxis nueva de 4.6-4.7. [PyPI](https://pypi.org/project/gdtoolkit/)
- **GDScript-formatter 0.28.0** (GDQuest, Rust), MIT, activo, trae linter (`gdscript-formatter lint`). Hay una reseña que reporta que borró código. Usarlo solo en CI en modo revisión, no reescribiendo archivos. [GitHub](https://github.com/GDQuest/GDScript-formatter)
- Servidor Go: `go vet`, `staticcheck`, `govulncheck`, CodeQL para Go.

### CI en GitHub Actions
- Exportar web: imagen `barichello/godot-ci:4.7.2` (trae plantillas) o `chickensoft-games/setup-godot@v2.4.3`. Comando: `godot --headless --export-release "Web" build/web/index.html`. [godot-ci](https://github.com/abarichello/godot-ci), [setup-godot](https://github.com/chickensoft-games/setup-godot)
- Alternativa: `firebelley/godot-export` v8.0.0 (MIT). [GitHub](https://github.com/firebelley/godot-export)
- Según las reglas del proyecto: solo en `pull_request`, con `concurrency` y `cancel-in-progress`, en runner propio.
- CodeQL no analiza GDScript. Solo cubre el repo Go y el JS de MediaPipe.

### Addons útiles
| Addon | Licencia | Estado | Para qué |
|---|---|---|---|
| Phantom Camera v0.12.1 | MIT | activo | cámaras de tercera persona y transiciones (fase 2) |
| godot-vrm (V-Sekai) / fork AzPepoze | MIT | activo | avatares VRM (fase 3) |
| Dialogic | MIT | activo | solo si hay diálogos o tutorial narrado |

Fuentes: [Phantom Camera](https://github.com/ramokz/phantom-camera), [Dialogic](https://github.com/dialogic-godot/dialogic).
No hacen falta addons de IA (Beehave, LimboAI): los bots van en el servidor.

### Assets 3D libres para la ciudad
| Fuente | Licencia | Paquetes útiles |
|---|---|---|
| **Kenney** | CC0, uso comercial, sin crédito obligatorio | City Kit Roads (90), Suburban (40), Commercial (50+), Industrial. [Soporte Kenney](https://kenney.nl/support), [Roads](https://kenney.nl/assets/city-kit-roads) |
| **Quaternius** | CC0 | Downtown City MegaKit (315 modelos, glTF, mayo 2026). [Quaternius](https://quaternius.com/packs/downtowncitymegakit.html) |
| **Poly Haven** | CC0 (no cubre logos ni renders de muestra) | HDRI, texturas, modelos. [Licencia](https://polyhaven.com/license) |

Recomendación: Kenney City Kit para la fase 2 (estilo low-poly liviano, ideal para web). Guardar créditos opcionales en `docs/creditos.md`.

---

## Plan por fases

### Fase 1: 2D en línea
- Servidor Go 1.27.4 + coder/websocket v1.8.15 + pgx v5.13.0 + PostgreSQL. Reglas completas, dados con `crypto/rand`, salas con código, reconexión con foto de estado.
- Cliente Godot 4.7.2, GDScript, Compatibility, sin hilos. Autoloads `red` y `partida`, vista 2D que solo escucha señales.
- Mensajes JSON con sobre versionado.
- Pruebas: Go con `go test`; cliente con gdUnit4. CI de exportación web.
- Hosting en VPS con Coolify + Cloudflare, archivos con Brotli.
- Política de privacidad publicada.
- Terminado cuando: 2-6 personas juegan una partida completa desde escritorio y móvil, y una desconexión de 30 s no rompe la partida.

### Fase 2: 3D
- Nueva carpeta `vista3d/` con las mismas señales. Sin tocar servidor ni `partida.gd`.
- **Tercera persona** + vista aérea. Primera persona solo como opción si las pruebas en móvil lo aguantan.
- Ciudad con Kenney CC0, LightmapGI horneado, MultiMesh, visibility ranges.
- Medir fps en un móvil de gama media antes de agregar detalle.
- Terminado cuando: misma partida que fase 1 a 30 fps o más en ese móvil y descarga inicial menor de ~15 MB comprimida (meta propia, no verificada).

### Fase 3: cara en vivo
- Prototipo aislado primero: MediaPipe 1.2.3 + un avatar VRM en Godot web. Verificar MToon en Compatibility y costo de `JavaScriptBridge`.
- Opcional, apagado por defecto, con consentimiento explícito y aviso de que no es obligatorio.
- Procesado en el dispositivo; por red solo 52 bytes de blendshapes + pose, binario, ~15 Hz.
- Bloqueado para menores sin autorización.
- Terminado cuando: con la cámara activa el juego no baja de 30 fps en escritorio, y sin cámara se juega igual.

---

## Lo que no se pudo verificar
- Rendimiento real de occlusion culling en web.
- Carga en segundo plano (`load_threaded_request`) en web sin hilos.
- MToon de godot-vrm en Compatibility y en web.
- MediaPipe Face Landmarker dentro de un Web Worker.
- Costo de `JavaScriptBridge` por frame.
- Presupuestos de draw calls y triángulos (son reglas prácticas).
- Alcance exacto del RGPD y de la Sentencia C-748 de 2011 para este caso (consultar abogado antes de la fase 3).
