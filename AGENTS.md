# Reglas del repositorio

## Bases de datos (regla número uno, por encima de todas)

- Jamás se borra una base de datos: ni producción, ni staging, ni local, ni la de pruebas. Nada de `DROP DATABASE`, `DROP TABLE`, `TRUNCATE`, `DELETE` sin `WHERE`, `docker compose down -v`, `docker volume rm`, `supabase db reset`, `flyway clean`, borrar un archivo `.sqlite` ni migraciones que eliminen tablas o columnas con datos. Si una tarea parece necesitarlo, se para y se le pregunta al dueño del repo; nada más lo autoriza.
- Migraciones, datos nuevos y CRUD completo se prueban solo en una base de pruebas aparte: mismo esquema (aplicando las migraciones) y llena solo con datos inventados. Nada de datos reales, ni copias de ellos, ni datos parecidos. Si algo falla ahí, a la base original no le pasa nada.
- Las pruebas nunca se conectan a la base real: usan una base en memoria o su propia variable de conexión de pruebas, y fallan si esa variable falta.
- Antes de cualquier cambio de esquema en una base real, respaldo verificado.

## Cliente web (el que se juega hoy)

Desde 2026-12-04 el juego se juega en `web/`: el tablero del diseño aprobado, en HTML, CSS y JS sin framework, conectado por WebSocket al servidor Go con el protocolo de `ciudad-lumen-servidor/docs/protocolo.md`. Godot queda para una versión 3D más adelante.

- La portada `web/index.html` es el juego 3D (`web/3d/`, Three.js en `web/3d/vendor/`); el tablero 2D está en `web/tablero.html`. Nginx manda la dirección vieja `/ciudad-3d.html` a `/`.
- `web/js/juego.js` anima lo que llega en `eventos` y pinta la `foto`. Los botones salen solo de `acciones_posibles`, y ningún precio ni regla se decide en el cliente.
- `web/js/conexion.js`: en 127.0.0.1 o localhost usa `ws://127.0.0.1:8080/ws`; publicado, lee `config.json`, que nginx arma con `SERVIDOR_WS`.
- Despliegue: `docker/web.Dockerfile` (nginx sin root, puerto 8080, ruta de salud `/salud`), con las variables en `docker/.env.example`.
- Probar en local: prender el servidor Go y servir `web/` con `python -m http.server 8765 --bind 127.0.0.1 --directory web`.

Cliente Godot de Ciudad Lumen. Las reglas viven en el servidor Go (`ciudad-lumen-servidor`); aquí solo hay un espejo del estado y las vistas que lo muestran.

## Comandos

- Instalar gdUnit4 para probar en local (no se sube; el CI lo instala solo):
  `git clone -c core.longpaths=true --depth 1 --branch v6.2.3 https://github.com/godot-gdunit-labs/gdUnit4 <carpeta temporal>` y copiar su `addons/gdUnit4` (sin `test/`) a `addons/`.
- Importar una vez: `godot --headless --path . --import`
- Probar todo: `GODOT_BIN=<ruta de godot> bash addons/gdUnit4/runtest.sh --headless --ignoreHeadlessMode -a res://pruebas`
- Entregar: `node "D:/NITRO 5/Skills/git/entregar.js" "tipo: descripcion" --probar "<comando de pruebas>"`

## Reglas

- Leer `docs/learnings.md` antes de empezar y anotar ahí cada error que se repita.
- Una funcionalidad por rama y por PR; commits `tipo: descripción` en español.
- Nada de force, reset --hard, amend ni rebase sobre lo publicado; se corrige con `git revert`.
- Sin atribución a herramientas de IA en commits, PRs ni archivos.
- Archivos de código de máximo 700 líneas. Las librerías de terceros copiadas sin cambios (salvo la ruta de sus import) van en una carpeta `vendor/` con su licencia y no cuentan.
- Una tarea solo se cierra con las pruebas en verde y su salida pegada en el PR.
- Todo cambio visual se abre en Godot y se revisa con captura antes de subir.
- Antes de fusionar: CodeQL (`actions`) en verde y la skill `security-audit` sin hallazgos críticos ni altos. CodeQL no lee GDScript.

## Cliente sin reglas

- Ninguna regla, precio ni nombre de casilla en GDScript: llegan en la foto del servidor. Dos fuentes de verdad es un defecto.
- `EstadoPartida` es el único que guarda datos; las vistas escuchan sus señales y nunca lo modifican.
- El dinero solo cambia con `cargar_foto`; los eventos mueven fichas, turno, dueños y comisaría.
- Todo dato del servidor se valida (índices de jugador y casilla, tipos); lo inválido se ignora sin romper.
- Todo mensaje con el servidor va en el sobre `{t, n, d}` de `Protocolo`. En web no hay cabeceras: el token va en `hola`, y si pasan 45 s sin `latido` la conexión se da por caída.
- Toda vista nueva (3D) hereda de `VistaPartida` y escucha las mismas señales. Cambiar de vista es cambiar `escena_vista` en `escenas/principal.tscn`.
- El tamaño del tablero sale de la foto (`casillas.size()`), nunca de un número fijo. Una foto con un tablero que no forma anillo cuadrado (menos de 8 casillas o no múltiplo de 4) se rechaza entera.
- La cámara 2D sigue la ficha que se mueve y vuelve a mostrar todo el tablero; el cálculo vive en `EncuadreCamara`. Con `accesibilidad/movimiento_reducido=true` en `project.godot` no hay zoom ni barridos.
- Los barrios se numeran desde 1 en el mismo orden del servidor; sus colores viven en `datos/paleta_tablero.tres` (8, uno por barrio del tablero de ejemplo).

## Versiones

- Godot 4.7.2 estable, GDScript, renderizador Compatibility, export web sin hilos (`export_presets.cfg`).
- gdUnit4 v6.2.3 y gdUnit4-action v1.4.3. Pasar a Godot 4.8 cuando salga 4.8.1.

## Estructura

- `escenas/`: `principal.tscn` y `vistas/` (una escena por vista).
- `scripts/`: `autoload/` (`Red` con el WebSocket y `Partida` con la sesión), `red/` (sobre del protocolo), `estado/` (espejo del servidor), `vistas/` (contrato común, vista 2D, geometría), `datos/` (clases de recursos).
- `datos/`: recursos `.tres` visuales (paleta del tablero).
- `recursos/`: tema de interfaz e ícono.
- `pruebas/`: suites gdUnit4 en espejo de `scripts/` y `fixtures/` con fotos de ejemplo.
- `docs/`: `README.md` (índice, cómo está hecho y cómo se trabaja), reglas, historia, fichas, investigaciones, plan de prueba, revisión, `learnings.md` y `capturas/` del diseño aprobado. Un documento nuevo se agrega a la tabla del índice.
