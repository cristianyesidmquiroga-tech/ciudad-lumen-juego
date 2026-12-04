# Revisión de Ciudad Lumen

Revisión del 2026-12-04 sobre `ciudad-lumen-servidor` (rama `feat/subasta`, commit `6e83a85`), `ciudad-lumen-juego` (rama `feat/camara-sigue-ficha`, con cambios sin subir) y los frames de `diseno/`. Cada hallazgo dice qué pasa, dónde, por qué importa y qué se sugiere. Prioridad: ALTO, MEDIO o BAJO.

---

## 1. Bugs y verificación

### ALTO

**A1. Dos cartas copian los montos exactos de Monopoly.**
- Dónde: `tableros/lumen.json:56` (Sorpresa, "Revisión del gas": L 25 por casa y L 100 por edificio) y `lumen.json:65` (Caja Vecinal, "La junta pintó las fachadas": L 40 por casa y L 115 por edificio). Mismos números en `docs/reglas.md` 1.15.
- Por qué: son los mismos montos de las cartas de reparaciones de Monopoly (25/100 y 40/115) ([Monopoly Land: lista de cartas](https://www.monopolyland.com/list-monopoly-chance-community-chest-cards/), [Defector](https://defector.com/monopoly-chance-and-community-chest-cards-ranked)). `AGENTS.md` del servidor prohíbe textos de otro juego del género, y un par de números idénticos es lo primero que alguien señalaría.
- Sugerencia: cambiar los montos con la curva propia, por ejemplo L 30 por casa / L 120 por edificio y L 45 / L 130, y ajustar la prueba de cartas.

**A2. Las cuatro esquinas repiten las de Monopoly, en el mismo lugar y el mismo orden.**
- Dónde: `docs/reglas.md` 1.2; `lumen.json` casillas 0, 9, 18 y 27; `scripts/vistas/geometria_tablero.gd:3` (Salida abajo a la derecha, avance hacia la izquierda).
- Qué pasa: Salida, Comisaría con "de visita", Parque Central donde "no pasa nada" y "¡A la comisaría!" son, en orden y posición, las cuatro esquinas del tablero de Monopoly. Hasbro declara como marca "el diseño distintivo del tablero" y "las cuatro esquinas" ([Hasbro, guía del juego](https://www.hasbro.com/common/assets/Image/Printables/dad288661c4311ddbd0b0800200c9a66/3BA69B8250569047F513A43FE38BE736/3BB6FBBA50569047F53476FB46A7ECAE.pdf); resumen legal: [PILOF Law](https://pilof-law.com/trademarks-law-faqs/)). En español, además, "Salida" y "Caja de Comunidad" son los nombres de la edición española ([Wikipedia: tableros del Monopoly](https://es.wikipedia.org/wiki/Anexo:Tableros_del_Monopoly)); "Caja Vecinal" queda muy cerca.
- Por qué: `reglas.md` sección 4 ya dice que se evite "la forma de su tablero"; hoy el tablero la reproduce. Las mecánicas sí son libres; la presentación de esquinas no.
- Sugerencia (decide Cristian): al menos dos de estas tres:
  1. Mover las esquinas: por ejemplo Comisaría en la esquina 18 y Parque Central en la 9, o que una esquina sea algo propio (Mirador, Teleférico).
  2. Hacer que Parque Central haga algo propio (elegir una calle propia para "fiesta de barrio" que suba su arriendo un turno, o mover la ficha por el teleférico), para que no sea la casilla vacía clásica.
  3. Renombrar "Caja Vecinal" (por ejemplo "Junta del Barrio" o "Tienda de la Esquina") y llevar Salida arriba a la izquierda en la vista.
- Además: la multa de la Comisaría (L 50, `partida.go:12`) y el odontólogo (L 50) también coinciden con el original. Son mecánica, pero conviene mover algún número (L 60) para alejar el parecido.

**A3. Se puede construir con una deuda pendiente.**
- Dónde: `construir.go:17-21`. `Construir` no mira `p.Deudas`; `Pujar` sí lo hace (`subasta.go:41`).
- Caso: el jugador tiene L 400, cae en un arriendo de L 500. `pagar` deja la deuda y no le quita nada (`partida.go:180-186`). Con esos L 400 todavía compra casas, que es justo lo que no debería poder hacer mientras debe.
- Sugerencia: en `validarConstruccion` devolver `ErrDeudaPendiente` si `p.tieneDeudas(j)`. Lo mismo para `Comprar` (`propiedades.go:3`) y, cuando lleguen, `Deshipotecar` y los tratos que den plata. Prueba: arriendo sin fondos y luego `Construir` falla.

**A4. El filtro de nombres no atrapa varias palabras y rechaza apellidos comunes.**
- Dónde: `diseno/inicio.html:324-330`.
- Qué pasa: `normal()` junta letras repetidas (`gonorrea` → `gonorea`), pero las listas no pasan por `normal()`. Probado con Node: pasan `gonorrea`, `Nigger`, `faggot`, `perra`, `zorra`, `pussy`, `kkk` y `Pe..rra`. Y como `verga` se busca dentro del nombre completo, se rechaza "Vergara" (apellido común en Colombia) y "Andrea Vergara".
- Por qué: `fichas.md` pide rechazar racismo y groserías; hoy pasan las más graves y se bloquea gente con su apellido real. El servidor va a copiar este filtro, así que el error se duplicaría.
- Sugerencia: normalizar las dos listas con la misma `normal()` al cargarlas; buscar las palabras "fuertes" dentro del nombre solo si tienen 6 letras o más y las cortas solo como palabra completa; lista de excepciones (`vergara`). Pruebas con estos casos en el cliente y en el servidor.

### MEDIO

**M1. "Retrocede 3 casillas" solo tiene dos resultados: nada o la Comisaría.**
- Dónde: `lumen.json:47`; Sorpresa está en 12 y 30. Desde 12 cae en 9 (de visita); desde 30 cae en 27 ("¡A la comisaría!").
- Por qué: la carta se siente como un castigo escondido la mitad de las veces y nunca lleva a una calle.
- Sugerencia: "Retrocede 2" (cae en Calle del Mural o Avenida de las Torres) o "Retrocede 4" (Avenida Girasol o Paseo de los Sauces). Ajustar el texto en `reglas.md` y en `billetes-cartas.html`.

**M2. Empates de patrimonio: Hacienda Lumen cobra a quien está empatado.**
- Dónde: `cartas.go:157` (`esExtremo` cuenta el empate como extremo); `reglas.md:143` no dice qué pasa con empates.
- Qué pasa: comprar no cambia el patrimonio (efectivo pasa a precio), así que al inicio todos siguen en L 2.000. Quien saque "Hacienda Lumen revisa tus lujos" paga L 150 por ser "el más alto" aunque esté igual a todos, y "Subsidio de arranque" paga L 200 a todos los empatados.
- Sugerencia: con empate, la carta da el monto normal (Hacienda: cobra L 25; Subsidio: cobra L 50). Escribirlo en 1.15 y probarlo.

**M3. Una deuda de otro jugador bloquea el fin de turno del que juega.**
- Dónde: `partida.go:109` revisa `len(p.Deudas) > 0`, no solo las del jugador en turno.
- Caso: "Es tu cumpleaños" y un rival no tiene L 20: el jugador en turno no puede terminar hasta que el rival junte la plata fuera de su turno.
- Sugerencia: para el PR de quiebra, decidir si el rival resuelve en ese momento (con su reloj de 60 s de 2.2) o si la deuda se cobra al inicio de su turno. Probar el caso.

**M4. La regla de subastar casas cuando faltan no puede pasar.**
- Dónde: `reglas.md:97` (1.10) dice que si varios jugadores piden casas y no alcanzan, se subastan; pero 1.4 dice que solo se construye en el turno propio.
- Sugerencia: quitar esa línea o cambiarla por "si no quedan casas, esperas a que alguien venda".

**M5. Habilidad del Perro Tranquilo vale L 50 en toda la partida.**
- Dónde: `fichas.md:19`. Pagar L 50 ya deja tirar en el mismo turno (1.14), así que la habilidad equivale a una Carta Fianza.
- Simulación (abajo): un jugador entra a la Comisaría 4,6 veces cada 100 turnos. La Abuela gana L 25 por vuelta (unos L 5 por turno) y el Gato ahorra la mitad del predial cada vuelta; el Perro gana L 50 una sola vez.
- Sugerencia: algo que escale, por ejemplo "nunca paga la multa del tercer intento y, una vez por vuelta, sale gratis". Simular antes de fijarla.

**M6. Huecos en las habilidades que hay que cerrar antes de programarlas.**
- Llama Millonaria (`fichas.md:23`): ¿puede usarla estando en la Comisaría? Si sí, es una salida gratis. ¿Y si la calle es de otro, paga arriendo? Sugerencia: no se usa adentro; paga arriendo como al caer.
- Paloma Ejecutiva (`fichas.md:22`): ¿sirve en una subasta desierta (se lleva la calle por L 10)? Necesita un punto en `CerrarSubasta` (`subasta.go:52`) antes de cerrar.
- Señor Pensativo: pide una decisión después de ver la carta; es una fase nueva con su propio reloj, no solo un cambio en `sacarCarta`.

**M7. El cliente no muestra quién gana una subasta.**
- Dónde: `estado_partida.gd:55-78` solo pone dueño con `compra`. El servidor de `feat/subasta` manda `subasta_ganada` (`eventos.go:13`), que el cliente ignora.
- Sugerencia: tratar `subasta_ganada` igual que `compra` en el PR de la subasta del cliente, con prueba.

**M8. Varios movimientos seguidos se pisan en la vista 2D.**
- Dónde: `vista2d.gd:57-65`. Cada evento `movimiento` crea un tween nuevo sin esperar al anterior; una carta "Avanza a Salida" manda dos movimientos juntos y el primero no se ve. Además la ficha va en línea recta en diagonal, no casilla por casilla.
- Sugerencia: una cola de eventos que espere a que termine cada animación, y mover la ficha casilla por casilla (con un sonido corto por paso).

**M9. Los nombres de las casillas no se leen en celular.**
- Dónde: `tablero2d.gd:5` (letra de 9 px en celdas de 64) y `vista2d.gd:91`. En 375 px de ancho la escala queda en 0,55: la letra sale de unos 5 px.
- Por qué: la guía de Board Game Arena pide no depender del zoom para leer y nada interactivo de menos de 32 px ([BGA Studio Guidelines](https://en.doc.boardgamearena.com/BGA_Studio_Guidelines)).
- Sugerencia: en celular mostrar solo la franja de color y un ícono por casilla, y tocar una casilla abre su escritura en un panel abajo (fuera del pulgar).

**M10. El tipo de casilla viaja como número.**
- Dónde: `estado_partida.gd:27` lee `tipo` como entero; en el servidor es un `iota` (`tablero.go:15-24`). Si alguien reordena el enum en Go, el cliente pinta mal sin error.
- Sugerencia: en el protocolo mandar el texto (`"calle"`, `"estacion"`), igual que en el JSON del tablero.

### BAJO

- **B1.** `estado_partida.gd:37-41` no valida `duenos` (casilla y jugador fuera de rango) ni `turno`; `AGENTS.md` del cliente pide validar todo dato del servidor.
- **B2.** `turno.go:115-120`: el evento `salida` sale antes del `movimiento`. La vista debe mostrar el cobro al pasar por Salida, no antes de mover; anotarlo en el contrato de eventos.
- **B3.** `partida.go:76`: `Eventos` crece toda la partida. La capa de red debe vaciarlo después de enviar.
- **B4.** `dados-reglas.html:372`: "Cada puja da 8 segundos más" no es lo que dice 1.8 (el reloj se reinicia a 8 s, no suma 8). Cambiar a "Cada puja reinicia el reloj a 8 segundos".
- **B5.** `dados-reglas.html:387` y `inicio.html`: "gana una subasta con L 10 más" omite "si le alcanza".
- **B6.** `inicio.html:171`: la ayuda dice "punto o guion" y olvida el guion bajo, que sí se permite (`fichas.md` y el filtro).
- **B7.** `project.godot:13`: movimiento reducido es un ajuste del proyecto, no del jugador. Debe ser una opción en el menú guardada en `user://`.
- **B8.** `propiedades.go:40`: "barrio completo y sin casas" mira solo la calle donde se cae. Si una calle del barrio tiene 1 casa y otra 0, la de 0 cobra doble. Aclarar en 1.9 si eso es lo querido.

### Simulación de equilibrio

Dos millones de turnos de una ficha con dados, dobles, Comisaría y cartas de movimiento del `lumen.json` actual (script en el scratchpad de esta sesión):

- Una vuelta dura 5,0 turnos. Salida paga en promedio **L 50 por turno** antes del predial.
- La Comisaría es la casilla más pisada (7,5 % de los turnos). Mercado Mayor (3,5 % a 3,7 % por calle) y Ciudad Universitaria (3,2 % a 3,4 %) son las calles más pisadas, como dice `reglas.md`.
- Turnos de un rival que se necesitan para recuperar el barrio con 3 casas por calle: Puerto Viejo 40, Jardín 39, Arte 36, **Mercado 31**, Universitaria 33, Ribera 33, Financiero 35, Colinas 39. Con edificio: entre 28 y 37. La curva está pareja; Mercado Mayor es el mejor negocio y Las Colinas el peor por su precio.
- Falta simular partidas completas con bots (largo de partida con L 250 menos predial) antes de fijar los montos de las habilidades.

---

## 2. Ideas del mercado

### ALTO

**I1. Dados que se puedan comprobar.** En los juegos en línea del género la queja más repetida es que los dados "están arreglados": Business Tour ([reseñas de Steam](https://steamcommunity.com/app/397900/negativereviews/?browsefilter=trendmonth&p=1), [Metacritic](https://www.metacritic.com/game/business-tour/)), Monopoly Go ([Metacritic](https://www.metacritic.com/game/monopoly-go/user-reviews/)) y backgammon en línea ([foro 2+2](https://forumserver.twoplustwo.com/138/backgammon-forum-hosted-bill-robertie/backgammon-galaxy-dice-rigged-1761336/)). Sitios de backgammon lo resuelven con "compromiso y revelación": el servidor publica el hash de una semilla al empezar y la revela al final, y cualquiera recalcula las tiradas ([Boardgammon](https://boardgammon.com/fair-dice/), [LogicaLeap](https://backgammon.logicaleap.com/about)).
- Sugerencia: además de `crypto/rand`, generar dados y barajas con HMAC de una semilla secreta por partida, publicar el hash al inicio y la semilla al final, con una pantalla "Ver tiradas" en el resumen. Cabe en la interfaz `Azar` sin tocar las reglas.

**I2. Nada que se pague dentro de la partida.** Business Tour pierde reseñas por VIP y "gadgets" pagos ([Steam](https://steamcommunity.com/app/397900/negativereviews/?browsefilter=trendyear&filterLanguage=polish&p=1), [LootHelper](https://loothelper.com/game-reviews/business-tour-online-board-game-2025/)) y por cobrar para crear salas con amigos ([Google Play](https://play.google.com/store/apps/details?id=com.eightfloor.business.tour.friends.board.dice.free&hl=en)). Monopoly Go vende tiradas con lógica de tragamonedas ([Outlook Respawn](https://respawn.outlookindia.com/amp/story/gaming/gaming-originals/pocket-casinos-how-mobile-games-are-exposing-progas-loopholes)). Esto ya está en `reglas.md`; la idea nueva es **salas privadas con código gratis siempre**, que es justo lo que la gente pide y lo que la competencia cobra.

**I3. El piloto automático no puede parecer favorecido.** En Business Tour los jugadores creen que el bot que reemplaza a quien se va gana con suerte extra ([Google Play](https://play.google.com/store/apps/details?id=com.eightfloor.business.tour.friends.board.dice.free&hl=en), [Steam](https://steamcommunity.com/app/397900/discussions/0/1696046342864111413/)). Ya tenemos "el piloto nunca gana" (2.4). Sumar: el piloto se marca en pantalla, sus reglas se ven en un toque y, si solo quedan bots, se ofrece cerrar la partida (un jugador de iOS lo pide así: [App Store](https://apps.apple.com/gb/app/business-tour/id1468486788)).

### MEDIO

**I4. Animaciones que se pueden saltar y cámara que no marea.** La crítica central a Monopoly Plus: animaciones lentas sin botón de saltar, el tablero gira en cada tirada y no se ve el tablero completo; un jugador calculó 1 h 15 min por partida y menos de una hora sin animaciones ([Pure Xbox](https://www.purexbox.com/reviews/xbox-one/monopoly_plus), [petición en Steam](https://steamcommunity.com/app/562810/discussions/0/1737762134388344687/), [Metacritic](https://www.metacritic.com/game/monopoly-plus/user-reviews/)).
- Sugerencia: opción "Animaciones: completas / rápidas / solo resultado"; la cámara sigue solo la ficha propia o ninguna (opción "cámara fija"); en turnos de otros y del piloto, velocidad doble.

**I5. El reloj no corre mientras se negocia.** En Rento piden que el reloj del turno pare al negociar ([RAWG](https://rawg.io/games/rento-fortune)) y critican la pantalla de tratos por simple ([Steam](https://steamcommunity.com/app/663390/discussions/0/1458455461490365289/)). Nuestra regla 2.2 ya pausa hasta 60 s. Sugerencia para el frame de tratos: dos columnas (lo que doy / lo que pido), valor de tabla de cada lado y la barra de "trato parejo" que usan las clasificadas, visible para todos.

**I6. Reloj con reserva, como Richup y Board Game Arena.** Richup dio a cada turno tiempo libre más una reserva personal, y quien se queda sin tiempo dos veces sale y sus calles vuelven al banco; además bloqueó los tratos que regalan la partida ([Richup v1.17](https://blog.richup.io/richup-v1-17-the-turn-clock/)). BGA deja expulsar solo a quien ya pasó su tiempo y castiga el abandono en la reputación ([BGA: Game clock](https://en.boardgamearena.com/doc/Game_clock)). Nuestros 2.2 y 2.4 van en la misma línea; falta definir qué ve el jugador: su reserva siempre visible y un aviso a los 10 s.

**I7. Reglas de casa armables.** Monopoly Plus recibe quejas porque las reglas de casa vienen en paquetes que no se pueden mezclar ([Pure Xbox](https://www.purexbox.com/reviews/xbox-one/monopoly_plus), [TrueAchievements](https://www.trueachievements.com/game/MONOPOLY-Plus/reviews)); Richup deja prender o apagar subasta, construcción pareja y arriendo doble por sala ([Greasy Fork, descripción del bot](https://greasyfork.org/en/scripts/578299-richup-io-autopilot-auto-play-bot-buy-build-trade-auction)). Sugerencia: en salas privadas, interruptores sueltos (habilidades, victoria por dominio, subasta, modo de fin). En clasificadas, todo fijo.

**I8. Sonido que no cansa.** Las quejas típicas son dados con el mismo sonido siempre, música en bucle corto y no poder silenciar por separado ([foro D&D Beyond](https://www.dndbeyond.com/forums/d-d-beyond-general/d-d-beyond-feedback/digital-dice-feedback/70228-sound-for-dice-roller), [reseña de Fluke HD](https://www.pixelrefresh.com/fluke-hd-review-for-ipad-classic-board-game-action-for-the-apple-ipad/)). Las librerías del género graban muchas variantes por sonido ([A Sound Effect](https://www.asoundeffect.com/sound-library/board-games-gamedesigners-audio-toolkit-01/)).
- Sugerencia para el chat de sonidos: 4 a 6 variantes por sonido con ±3 % de tono al azar, volúmenes separados (música, efectos, avisos), música más baja en turnos ajenos y un sonido distinto para "te toca", que es el que trae de vuelta al que se distrajo.

**I9. Celular en vertical.** Acciones en el tercio de abajo al alcance del pulgar; la información aparece arriba o al lado del dedo, nunca debajo ([Wandr](https://www.wandr.studio/blog/mobile-game-ui-design), [h-idris](https://h-idris.com/blog/mobile-game-ui-design.html)). Encaja con la propuesta B de `dados-reglas.html` (franja abajo). Ver también M9.

### BAJO

**I10. Lo que la gente sí aplaude.** Partidas rápidas y fáciles de aprender (Business Tour en su [tienda de Steam](https://store.steampowered.com/app/397900/Business_Tour__Online_Multiplayer_Board_Game/) y en [Planned All Along](https://plannedallalong.blogspot.com/2023/07/quick-review-business-tour.html)), tratos y "conspiraciones" entre jugadores, y jugar con amigos en la misma pantalla ([Midlife Gamer Geek, Monopoly Plus](https://midlifegamergeek.com/2021/02/04/review-monopoly-plus/)). Un modo "misma pantalla" (pasar el celular o tablet) sale casi gratis con el piloto y los relojes ya diseñados.

**I11. Lo que mata a un juego en línea: servidores vacíos.** Rento en Xbox quedó "muerto" ([TrueAchievements](https://www.trueachievements.com/n32892/rento-fortune-review)) y en Steam se queja de salas que cambian de orden ([Steam](https://steamcommunity.com/app/663390/reviews/?browsefilter=toprated)). Sugerencia: lanzar primero con salas privadas por código y partidas contra bots marcados; el emparejamiento público solo cuando haya gente, y nunca rellenar con bots disfrazados de personas (sería publicidad engañosa, Ley 1480 de 2011).

**I12. Lo que ya está bien encaminado** según lo investigado: subasta obligatoria a cargo del servidor, patrimonio visible, fin por tiempo o rondas, bloqueo de tratos disparejos y piloto que nunca gana. Coinciden con lo que piden en [BGG](https://boardgamegeek.com/thread/97399/monopoly-why-its-broke-and-how-you-can-fix-it) y con los arreglos de Richup.
