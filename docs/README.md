# Documentación de Ciudad Lumen

<details><summary><b>Read this in English</b></summary>

Design and technical documents for **Ciudad Lumen**: rules, story, research, multiplayer design, test plan, review findings and screenshots of the approved design. The game runs as a web client (`web/`) talking over WebSocket to an authoritative Go server (`ciudad-lumen-servidor`); the Godot project in this repo is kept for a future 3D version. Each document below is in Spanish.

</details>

Aquí están las reglas, la historia, las investigaciones y las capturas del diseño aprobado, junto con la forma en que se construye el juego.

## Cómo está hecho

| Pieza | Dónde | Qué hace |
|---|---|---|
| Servidor | Repo `ciudad-lumen-servidor` (Go) | Decide todo: dados con `crypto/rand`, cartas, dinero, turnos, subastas, deudas y jugadores máquina. Las salas viven en memoria. |
| Contrato | `ciudad-lumen-servidor/docs/protocolo.md` | Mensajes por WebSocket: la `foto` es la verdad del estado y trae las `acciones_posibles` de cada jugador, y los `eventos` sirven para animar. |
| Juego web | `web/` de este repo | La portada es el juego 3D en primera persona (`web/index.html` y `web/3d/`); el tablero del diseño aprobado está en `web/tablero.html`. Ninguno decide reglas: pintan la foto y muestran solo los botones que manda el servidor. |
| Godot | `escenas/` y `scripts/` de este repo | Espejo del estado con vistas intercambiables; queda para la versión 3D. |
| Publicación | Coolify en el VPS | La web y el servidor van en contenedores separados: la web con nginx y el servidor con la imagen de `docker/` del servidor. Los pasos están en `ciudad-lumen-servidor/docs/DESPLIEGUE.md`. |

Las capturas y algunos documentos nombran archivos de `diseno/` (por ejemplo `diseno/inicio.html`). Son los frames del diseño, que están fuera de este repo. Lo que se juega hoy vive en `web/`.

## Cómo se trabaja

1. Cada cambio tiene su issue y su rama, y entra por pull request con `Closes #N`.
2. El PR lleva sus pruebas y la salida pegada. GitHub Actions corre las pruebas, la revisión de calidad (archivos de código de máximo 700 líneas) y CodeQL. Se fusiona con squash solo en verde y se borra la rama.
3. Nada de force, `reset --hard`, amend ni rebase sobre lo publicado; un error se corrige con `git revert` o con un commit nuevo.
4. Las reglas, los precios y los textos del tablero solo existen en el servidor. Si una regla cambia, cambia ahí con su prueba.
5. Si un cambio del contrato afecta lo que la web manda o lee, se avisa antes de fusionarlo y la web se ajusta en el mismo momento.
6. Cada error que se repite queda anotado en `learnings.md`, con la fecha.
7. Antes de subir un cambio visual se revisa con captura.

## Documentos

| Documento | Qué tiene |
|---|---|
| [reglas.md](reglas.md) | Reglamento propio del juego, modos en línea, decisiones de diseño y límites legales |
| [historia.md](historia.md) | Guion de la cinemática de entrada (unos 75 s) y del final para el ganador |
| [fichas.md](fichas.md) | Los 6 personajes y cómo se arma cada jugador |
| [multijugador-wifi.md](multijugador-wifi.md) | Cómo juegan varias personas en la misma red: salas, protocolo, límites, expiración, privacidad y riesgos |
| [investigacion-tecnica.md](investigacion-tecnica.md) | Qué se puede usar hoy para la web, el servidor, el 3D y la cara en vivo, cada dato con su fuente |
| [recursos-gratis.md](recursos-gratis.md) | Sonidos, música, voz y herramientas gratis, con la licencia revisada |
| [plan-prueba-local.md](plan-prueba-local.md) | Plan de prueba de punta a punta en el PC: partidas, quiebras, Comisaría y pares |
| [revision.md](revision.md) | Revisión del 2026-12-04: cada hallazgo con dónde está, por qué importa y qué se sugiere |
| [learnings.md](learnings.md) | Errores ya vividos en este repo y cómo evitarlos |

## Diseño aprobado

| | |
|---|---|
| ![Dados del juego](capturas/1-dados.jpg) | ![Sala de día](capturas/2-sala-dia.jpg) |
| Dados | Sala de día |
| ![Sala de noche con escrituras](capturas/3-sala-noche-escrituras.jpg) | ![Tablero de día](capturas/4-tablero-dia.jpg) |
| Sala de noche con escrituras | Tablero de día |
| ![Detalle de casillas](capturas/5-detalle-casillas.jpg) | ![Tablero de noche](capturas/6-tablero-noche.jpg) |
| Detalle de casillas | Tablero de noche |
| ![Tablero en celular](capturas/7-tablero-celular.jpg) | ![Dados en el aire](capturas/8-dados-en-el-aire.png) |
| Tablero en celular | Dados en el aire |
| ![Tablero con dados y mazos](capturas/9-tablero-dados-mazos.jpg) | ![Tablero en celular, otra vista](capturas/10-tablero-celular.jpg) |
| Tablero con dados y mazos | Tablero en celular, otra vista |
| ![Celular con seis jugadores](capturas/11-celular-seis-jugadores.jpg) | ![Tablet con seis jugadores](capturas/12-tablet-seis-jugadores.jpg) |
| Celular con seis jugadores | Tablet con seis jugadores |

![Escritorio con seis jugadores](capturas/13-escritorio-seis-jugadores.jpg)

Escritorio con seis jugadores.
