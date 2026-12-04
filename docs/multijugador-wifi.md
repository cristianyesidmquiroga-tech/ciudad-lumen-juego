# Multijugador en la misma red wifi

Cómo hacer que varias personas en la misma casa (mismo wifi) creen una sala, la vean y jueguen juntas en Ciudad Lumen. Investigado el 2026-12-04. Las fuentes están al final, numeradas [n].

## Resumen

- Un navegador no puede abrir un servidor ni buscar equipos en la red local. Un juego de Godot exportado a web solo tiene cliente HTTP, cliente WebSocket y WebRTC [1].
- Recomendación: **opción (a)**. El servidor Go en internet, que ya se necesita para la partida, agrupa las salas por la IP pública de quien se conecta y se las muestra como "Salas cerca de ti". Para entrar se usa un código de 6 caracteres o un QR, y entrar desde la lista necesita que el anfitrión acepte.
- La IP solo vive en memoria, convertida en una clave que cambia cada día. No se guarda ni aparece en los logs.

---

## 1. Qué puede hacer un juego web

| Hecho | Consecuencia | Fuente |
|---|---|---|
| En web, Godot solo trae cliente HTTP, cliente WebSocket y WebRTC. No hay red de bajo nivel (UDP, TCP, ENet). | El juego no puede ser servidor ni anunciarse en la red local. | [1] |
| `WebSocketPeer.handshake_headers` no funciona en web y `heartbeat_interval` no tiene efecto. | Ninguna clave ni token puede ir en cabeceras: van en el primer mensaje. El juego tampoco ve los ping del protocolo, así que el servidor manda su propio mensaje de latido. | [2] |
| En web, Godot puede necesitar una URL `wss://` para evitar contenido mixto. | Una página `https` no puede hablar con `ws://192.168.x.x`. | [2], [3], [4] |
| Las CA públicas no emiten certificados para IP privadas ni nombres internos. | Un servidor en el PC de la casa no puede tener un `wss://` válido sin montar una CA propia en cada equipo. | [5] |
| Chrome pide permiso cuando una página pública intenta conectarse a un equipo de la red local (desde Chrome 142). | Aunque se resuelva lo anterior, cada jugador vería un aviso de "red local" que asusta. | [6] |
| WebRTC necesita un servidor de señalización para empezar, y TURN cuando el NAT no deja conexión directa. | WebRTC no elimina el servidor; solo lo usa al inicio. | [7], [8] |

## 2. Las tres opciones

### (a) Servidor Go en internet que agrupa por IP pública

Todos se conectan por `wss://` al servidor Go (el mismo de la partida, desplegado en Coolify). Las personas que están detrás del mismo router salen a internet con la misma IP pública (IPv4) o el mismo prefijo /64 (IPv6) [9]. El servidor usa eso para mostrar "Salas cerca de ti". La partida sigue siendo autoritativa en Go, como dice `reglas.md` 2.5.

### (b) Servidor Go en un PC de la casa

El PC anfitrión corre el servidor y los demás se conectan a su IP local. Choca con todo:
- Rompe la regla de Cristian: el servidor tendría que escuchar en la IP de la red (`0.0.0.0` o `192.168.x.x`), no en `127.0.0.1`.
- Con el wifi marcado como red pública, el firewall de Windows bloquea por defecto las conexiones de entrada [10]. Abrir el puerto en una red pública expone el PC a cualquiera conectado a esa red.
- El juego web servido por `https` no puede abrir `ws://` a una IP local (contenido mixto) [3][4], y no hay certificado público para una IP privada [5]. Además, Chrome pide permiso de red local [6].
- Solo serviría con una versión de escritorio del juego y con el PC en red privada. No vale para web.

### (c) WebRTC entre navegadores

Un navegador hace de anfitrión y los demás se conectan directo. Necesita un servidor de señalización en internet [7], STUN y, cuando el NAT es simétrico, TURN, que pasa todo el tráfico por un servidor [8]. El anfitrión tendría que correr las reglas en GDScript, lo que va contra `AGENTS.md` del cliente ("Ninguna regla en GDScript") y le daría al anfitrión los dados y las cartas: podría hacer trampa.

### Comparación

| Criterio | (a) Servidor en internet | (b) Servidor en el PC | (c) WebRTC |
|---|---|---|---|
| Funciona en el juego web | Sí | No, sin CA propia y permisos de red local | Sí |
| Seguridad | Alta: `wss`, servidor autoritativo y ningún puerto abierto en la casa | Baja: puerto abierto en una red pública y sin TLS válido | Media: el anfitrión controla las reglas y los dados |
| Cumple la regla de 127.0.0.1 | Sí (en el PC de desarrollo escucha en 127.0.0.1) | No | Sí |
| Complejidad | Baja: es el mismo servidor de la partida más un módulo de salas | Alta: instalador, firewall y certificados | Alta: señalización, ICE, TURN y reglas duplicadas |
| Costo | El VPS que ya existe; los mensajes JSON pesan poco | $0 en servidor, pero alto en soporte | VPS de señalización más TURN (ancho de banda) |
| Juega sin internet | No | Sí | No (la señalización necesita internet) |
| Sirve para jugar entre casas | Sí, con el código | No | Sí, con TURN |

## 3. Recomendación y pantallas

**Opción (a).** Encaja con el servidor autoritativo y con la regla de 127.0.0.1, y en la misma casa sirve igual que una búsqueda por la red local: el que está en tu wifi te ve. Si en otra casa ya no se ve la sala, se entra con el código o el QR.

### Flujo

1. **Inicio**: "Crear sala", "Unirme con código" y la lista "Salas cerca de ti", que se refresca sola cada 5 s mientras la pantalla está abierta.
2. **Crear sala**: nombre del anfitrión (con el filtro de `fichas.md`) y una opción "Mostrar a los que están en mi wifi" (prendida por defecto). La sala nace con código y QR.
3. **Salas cerca de ti**: cada fila muestra el nombre del anfitrión, su personaje y los puestos ocupados (por ejemplo, 3 de 6). Al tocar "Pedir entrar", el anfitrión recibe "Ana quiere entrar" con Aceptar o Rechazar (30 s). Si no aparece tu sala: "¿No la ves? Pide el código al anfitrión".
4. **Unirme con código o QR**: 6 caracteres sin letras que se confunden (sin 0, O, 1, I, L ni U). El QR abre `https://<dominio>/s/CODIGO`; el juego web lee el código de la URL al cargar. El código entra directo, sin aprobación, porque solo lo tiene quien lo recibió.
5. **Sala de espera**: los 6 puestos con medalla, nombre, colores y personaje. Cada uno elige su personaje (los tomados salen bloqueados con el nombre de quien lo tiene) y de 1 a 3 colores, como en `inicio.html`. El anfitrión puede:
   - "Agregar máquina": ocupa un puesto libre con el piloto automático de `reglas.md` 2.3, con un personaje libre al azar y la etiqueta "Máquina".
   - Quitar máquinas, expulsar a una persona (que no puede volver a pedir entrar en esa sala) y cambiar el modo (clásica, rápida por tiempo o por rondas).
   - "Empezar", que se activa con al menos 2 puestos ocupados, al menos 1 persona y todos los humanos marcados "Listo".
6. **Partida**: igual que hoy. El código sigue visible en el menú para que alguien que se cayó vuelva.

### Decisiones abiertas para Cristian

- ¿Una máquina agregada a propósito puede ganar? `reglas.md` 2.4 dice que el piloto nunca gana, pero eso se pensó para reemplazar a quien se va. Sugerencia: las máquinas agregadas sí pueden ganar, se nota en el resultado y esas partidas no cuentan para clasificación.
- ¿Una sala sin la opción "Mostrar a los que están en mi wifi" debe poder recibir espectadores? Sugerencia: no, para la primera versión.

## 4. Protocolo WebSocket de salas

### Transporte

- Solo `wss://`, en una ruta como `/ws`. El servidor revisa el `Origin` y solo acepta el dominio del juego. Para las versiones de escritorio, que pueden mandar cualquier `Origin`, ese chequeo no sirve como autenticación [11]; para ellas valen los límites de abajo.
- Librería `github.com/coder/websocket` (ya elegida en `AGENTS.md`), con un límite de lectura por mensaje [12].
- En el PC de desarrollo escucha solo en `127.0.0.1`. En producción escucha detrás del proxy de Coolify.

### Sobre de cada mensaje

```json
{"t": "tipo_del_mensaje", "n": 12, "d": { }}
```

- `t`: tipo. `n`: número que pone el cliente y que el servidor devuelve en la respuesta, para saber qué pedido falló. `d`: datos.
- Todo en UTF-8. Lo que no cumple el formato se responde con `error` y no cambia nada. Diez errores en un minuto cierran la conexión.

### Del cliente al servidor

| `t` | `d` | Qué hace |
|---|---|---|
| `hola` | `{"version": 1, "token": "..."?}` | Primer mensaje, obligatorio en menos de 5 s. Con `token`, retoma el puesto (ver Reconexión). |
| `crear_sala` | `{"nombre": "Ana", "visible_cerca": true}` | Crea la sala y sienta al anfitrión. |
| `cercanas` | `{}` | Pide las salas cercanas en espera (máximo 10). |
| `pedir_entrar` | `{"sala": "id-publico", "nombre": "Leo"}` | Pide entrar a una sala de la lista. |
| `responder_solicitud` | `{"solicitud": "id", "aceptar": true}` | Solo el anfitrión. |
| `unirse` | `{"codigo": "K7M2QX", "nombre": "Leo"}` | Entra directo con el código. |
| `elegir` | `{"personaje": "gato", "colores": ["#2f9c95"]}` | Personaje y de 1 a 3 colores. |
| `listo` | `{"listo": true}` | Marca o desmarca "Listo". |
| `agregar_maquina` / `quitar_maquina` | `{"puesto": 4}` | Solo el anfitrión. |
| `expulsar` | `{"puesto": 2}` | Solo el anfitrión y solo en la sala de espera. |
| `modo` | `{"modo": "clasica"}` | Solo el anfitrión. |
| `empezar` | `{}` | Solo el anfitrión. |
| `salir` | `{}` | Deja el puesto. Si se va el anfitrión, el puesto de anfitrión pasa al humano más antiguo. |
| `accion` | `{"accion": "tirar", ...}` | Ya en partida: las intenciones de `reglas` (tirar, comprar, pujar y demás). El asiento sale de la conexión, nunca del mensaje (`AGENTS.md` del servidor). |

### Del servidor al cliente

| `t` | `d` | Cuándo |
|---|---|---|
| `bienvenida` | `{"token": "...", "puesto": 0}` | Al crear o entrar. El token es secreto y solo lo recibe ese jugador. |
| `sala` | código, puestos (nombre, personaje, colores, listo, máquina, conectado), anfitrión y modo | Cada vez que algo cambia en la sala de espera. |
| `cercanas` | `[{"sala": "id-publico", "anfitrion": "Ana", "personaje": "llama", "ocupados": 3}]` | Respuesta a `cercanas`. No incluye el código. |
| `solicitud` | `{"solicitud": "id", "nombre": "Leo"}` | Al anfitrión, cuando alguien pide entrar. |
| `solicitud_resuelta` | `{"aceptada": false}` | A quien pidió. |
| `expulsado` | `{}` | Luego se cierra la conexión. |
| `foto` / `eventos` | foto de la partida y lista de eventos | Ya en partida (el formato de `EstadoPartida` del cliente). |
| `latido` | `{}` | Cada 20 s, porque el juego web no ve los ping del protocolo [2]. Si el cliente pasa 45 s sin recibir nada, reconecta. |
| `error` | `{"codigo": "sala_llena", "texto": "La sala ya tiene 6 jugadores."}` | Con el `n` del pedido que falló. |

Códigos de error: `version_vieja`, `sin_hola`, `formato`, `sala_no_existe`, `sala_llena`, `codigo_invalido`, `ya_empezo`, `nombre_rechazado`, `personaje_ocupado`, `no_eres_anfitrion`, `demasiados_pedidos`, `expulsado_de_esta_sala`. El `texto` va en palabras del jugador, como pide la regla de textos de interfaz.

### Límites (valores iniciales, se ajustan con uso real)

| Qué | Límite |
|---|---|
| Tamaño de un mensaje del cliente | 4 KiB; si pasa, se cierra la conexión |
| Mensajes por conexión | 20 por segundo, con ráfaga de 40 |
| Salas creadas por IP | 3 cada 10 minutos |
| Conexiones abiertas por IP | 12 (una casa con 6 jugadores y algunas pestañas de más) |
| Códigos equivocados por IP | 10 por minuto; luego espera de 1 minuto |
| Solicitudes de entrada pendientes | 1 por persona y 5 por sala; máximo 3 por minuto |
| Puestos por sala | 6, entre personas y máquinas |
| Salas cercanas que se muestran | 10, primero las más recientes |

Con 30 caracteres posibles y 6 posiciones hay unos 729 millones de códigos; a 10 intentos por minuto, adivinar uno no es práctico.

### Expiración

- Sala de espera sin ningún mensaje durante 30 min: se cierra.
- Sala sin personas conectadas: se cierra a los 2 min.
- Partida terminada: la sala dura 10 min más, para ver el resultado y ofrecer "Jugar otra vez" con los mismos puestos.
- El código muere con la sala y no se reutiliza en 24 h.
- La clave de agrupación de IP vive mientras exista la sala.

### Desconexión y vuelta

- **En la sala de espera**: el puesto se guarda 60 s con "Reconectando…". Si vuelve con su token, sigue igual. Si no, el puesto queda libre. Si era el anfitrión, el puesto de anfitrión pasa al humano más antiguo.
- **En partida**: rige `reglas.md` 2.4. El piloto juega por él y el asiento se guarda 5 min o 3 turnos suyos. Con el token retoma el control y recibe una `foto` completa antes de los eventos nuevos.
- **El token**: 128 bits al azar, solo sirve para esa sala y ese puesto, y muere con la sala. El juego web lo guarda en `user://` (que en web queda en el almacenamiento del navegador) solo mientras la sala exista. Si llega una segunda conexión con el mismo token, la nueva reemplaza a la vieja (cambio de pestaña o de wifi a datos).
- **Cambio de red**: si el jugador pasa de wifi a datos móviles, su IP cambia, pero el token lo mantiene en la sala. La IP solo cuenta para la lista de salas cercanas.

## 5. Privacidad (Ley 1581 de 2012)

La IP puede asociarse a una persona determinable, que es la definición de dato personal (art. 3, literal c) [13]. Por eso se trata como dato personal y se usa con los principios de finalidad, libertad y seguridad del art. 4 [13]:

- **Para qué se usa**: solo para agrupar salas cercanas y para limitar abusos (intentos de código y salas por IP).
- **Cómo**: el servidor calcula `HMAC-SHA256(sal_del_día, IPv4 o prefijo /64)`. La sal vive solo en memoria y cambia cada 24 h. Lo que se compara es esa clave, no la IP. Los contadores por IP viven en memoria y se borran a los 10 min.
- **Qué no se guarda nunca**: la IP, la clave de agrupación, el User-Agent ni el país. Nada de eso va a la base de datos ni a los logs. El proxy de Coolify tampoco debe escribir IP en sus logs de acceso.
- **Qué se registra**: sala creada o cerrada (id interno, hora, cantidad de personas y de máquinas), errores del servidor sin datos del jugador y el registro de jugadas de cada partida que pide `reglas.md` 2.5, con nombres de jugador y no con IP. Retención sugerida: 30 días.
- **Menores**: es un juego familiar. No hay cuenta, ni correo, ni foto, ni ubicación. Solo un apodo que dura lo que dura la sala.
- **Aviso**: en "Crear sala", una línea: "Mostramos tu sala a quienes están en tu misma red. No guardamos tu IP." con enlace a la política de privacidad. La opción para no aparecer en la lista está ahí mismo.

## 6. Riesgos y cómo cerrarlos

| Riesgo | Por qué pasa | Qué hacer |
|---|---|---|
| Desconocidos ven tu sala (CGNAT) | Los operadores con CGNAT ponen a muchos clientes detrás de pocas IP públicas (RFC 6598 [14], RFC 6888 [15]). Pasa casi siempre en datos móviles y en algunos planes de hogar. Dos casas distintas pueden compartir IP y verse en la lista. | Entrar desde la lista necesita que el anfitrión acepte. La lista no muestra el código. Máximo 10 salas visibles. Opción para ocultar la sala. Expulsar bloquea volver a pedir entrar. |
| No te ves con tu propia familia | En la misma casa, unos equipos salen por IPv6 y otros por IPv4, o uno está en datos móviles. | El código o el QR siempre funcionan. Si el problema se repite, publicar la búsqueda de salas cercanas en un subdominio que solo tenga dirección IPv4, para que todos salgan por la IP del router. |
| Alguien finge estar en tu red | Si el servidor confía en `X-Forwarded-For` de cualquiera, un atacante manda la IP que quiera y ve las salas de otra casa [16]. | Tomar la IP real solo de la cabecera que pone el proxy propio (Traefik de Coolify o Cloudflare) e ignorarla si la conexión no viene del proxy. |
| Adivinar códigos | Fuerza bruta. | Límite de 10 intentos por minuto por IP, unos 729 millones de códigos y códigos que mueren con la sala. |
| Spam de solicitudes al anfitrión | Alguien en la misma IP pide entrar una y otra vez. | 1 solicitud pendiente por persona, 3 por minuto, y "Rechazar" bloquea a esa persona en esa sala. |
| Nombres ofensivos en la lista | La lista la ven otras casas detrás del mismo CGNAT. | El servidor vuelve a pasar el filtro de nombres (con el arreglo A4 de `revision.md`). |
| Robo de puesto | Alguien obtiene el token de otro. | El token nunca se muestra, no va en la URL y solo existe mientras la sala vive. Si llega una segunda conexión con el mismo token, la vieja se cierra y se avisa a todos ("Leo se reconectó"). |
| Servidor tumbado por mensajes grandes o muchos | Abuso. | Límite de lectura de 4 KiB [12], límite de mensajes por conexión y de conexiones por IP, y Cloudflare delante (checklist de seguridad de `CLAUDE.md`). |

## Fuentes

1. Godot, *Exporting for the Web*, sección Networking: https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html
2. Godot, clase `WebSocketPeer` (notas de `handshake_headers`, `heartbeat_interval` y `connect_to_url`): https://docs.godotengine.org/en/stable/classes/class_websocketpeer.html
3. MDN, *Mixed content*: https://developer.mozilla.org/en-US/docs/Web/Security/Mixed_content
4. W3C, *Mixed Content* (lo que no se puede mejorar a `https` se bloquea): https://w3c.github.io/webappsec-mixed-content/
5. CA/Browser Forum, *Baseline Requirements* (no se emiten certificados para IP reservadas ni nombres internos): https://cabforum.org/working-groups/server/baseline-requirements/ (resumen de GlobalSign: https://www.globalsign.com/en-ae/lp/download-internal-server-names-white-paper)
6. Chrome for Developers, *New permission prompt for Local Network Access*: https://developer.chrome.com/blog/local-network-access y notas de Chrome 142: https://developer.chrome.com/release-notes/142
7. Godot, *WebRTC* (señalización obligatoria; en web viene incluido): https://docs.godotengine.org/en/stable/tutorials/networking/webrtc.html
8. MDN, *Introduction to WebRTC protocols* (ICE, STUN, NAT y TURN): https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols
9. RFC 4291, *IP Version 6 Addressing Architecture* (identificador de interfaz de 64 bits en unicast): https://www.rfc-editor.org/rfc/rfc4291
10. Microsoft, *Windows Firewall* (el perfil público es el más restrictivo y bloquea entradas no permitidas): https://learn.microsoft.com/en-us/windows/security/operating-system-security/network-security/windows-firewall/
11. RFC 6455, *The WebSocket Protocol*, secciones 1.6 y 4.1 (modelo de origen; un cliente que no es navegador puede mandar cualquier `Origin`): https://www.rfc-editor.org/rfc/rfc6455
12. `github.com/coder/websocket`, `Conn.SetReadLimit` y `AcceptOptions.OriginPatterns`: https://pkg.go.dev/github.com/coder/websocket
13. Ley 1581 de 2012, arts. 3 y 4: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981
14. RFC 6598, *Shared Address Space* (100.64.0.0/10 para CGN; sección 5.2 sobre juegos con IP compartida): https://www.rfc-editor.org/rfc/rfc6598
15. RFC 6888, *Common Requirements for Carrier-Grade NATs*: https://www.rfc-editor.org/rfc/rfc6888
16. MDN, *X-Forwarded-For* (consideraciones de seguridad: la cabecera se puede falsificar): https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Forwarded-For
