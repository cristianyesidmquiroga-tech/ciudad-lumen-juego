# Ciudad Lumen: juego

<details><summary><b>Read this in English</b></summary>

Godot client for **Ciudad Lumen**, an original property-trading board game set in a fictional city, played online with play money only (lumens, `L`). All rules live in the Go server (`ciudad-lumen-servidor`); this client keeps a mirror of the state the server sends and shows it.

- Godot 4.7.2, GDScript, Compatibility renderer, single-threaded web export.
- The board size comes from the server snapshot, not from the code.
- `EstadoPartida` mirrors the server and emits business signals (dice rolled, token moved, property bought, turn changed). Views only listen, so the 2D board can later be replaced by a 3D city without touching state or network code.
- Tests use gdUnit4 v6.2.3 and run on every pull request with gdUnit4-action v1.4.3.
- Rules, story, research, test plan and design screenshots: `docs/README.md`.

</details>

Cliente Godot de **Ciudad Lumen**, un juego de tablero propio de comprar calles en una ciudad ficticia, en línea y solo con dinero de juego (lúmenes, `L`). Las reglas viven en el servidor Go (`ciudad-lumen-servidor`); este cliente guarda un espejo de lo que manda el servidor y lo muestra.

## Cómo está armado

| Pieza | Qué hace |
|---|---|
| `scripts/estado/estado_partida.gd` | Espejo del estado: carga la foto del servidor, aplica sus eventos y avisa con señales (`ficha_movida`, `dados_lanzados`, `propiedad_comprada`, `turno_cambiado`) |
| `scripts/vistas/vista_partida.gd` | Contrato común de las vistas: escuchan el estado y nunca lo cambian |
| `escenas/vistas/vista2d.tscn` | Tablero 2D con las casillas que mande el servidor (36 en el de ejemplo), franja de color por barrio y una ficha por jugador |
| `escenas/principal.tscn` | Arma la vista activa; pasar a 3D es cambiar de escena aquí |
| `datos/paleta_tablero.tres` | Colores de los 8 barrios y de las fichas |

Hasta que llegue la conexión con el servidor, el tablero muestra "Esperando al servidor".

## Documentación

Reglas, historia, investigaciones, plan de prueba, revisión y capturas del diseño aprobado, con la forma en que se construye y se trabaja el juego: [`docs/README.md`](docs/README.md).

![Tablero de día](docs/capturas/4-tablero-dia.jpg)

## Versiones

- Godot 4.7.2, GDScript y renderizador Compatibility.
- Exportación web sin hilos: no pide encabezados especiales al hosting.
- Pruebas con gdUnit4 v6.2.3; en cada PR corren con gdUnit4-action v1.4.3.

## Cómo probar

Los pasos para instalar gdUnit4 en local y correr las pruebas están en `AGENTS.md`.

## Dinero de juego

Los lúmenes no se compran, no se venden y no salen de la partida. Ganar no da premio.
