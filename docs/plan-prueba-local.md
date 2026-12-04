# Plan de prueba de punta a punta (juego local)

Servidor en `127.0.0.1:8080`, cliente Godot y máquinas que juegan solas. Al terminar se apagan el servidor y Godot.

## Antes de empezar

- **Semilla fija solo para pruebas.** El servidor acepta una semilla de dados y mazos por bandera o variable de entorno. Sin semilla usa `crypto/rand`, como siempre. Con ella cada partida de esta lista se repite igual y un fallo se puede reproducir.
- **Registro de eventos.** El servidor guarda en un archivo cada evento que manda, en orden. Con él se compara lo que pasó contra lo que se vio.
- **Foto de control.** Al final de cada turno, la foto del cliente (`EstadoPartida`) tiene que ser igual a la del servidor: efectivo, posición, dueños, casas, hipotecas y deudas. Si no coinciden, es un fallo aunque la pantalla se vea bien.

## Partidas

| # | Partida | Cómo se fuerza | Qué revisar |
|---|---|---|---|
| 1 | 1 persona contra 1 máquina, Normal, clásica, hasta el final | Semilla fija | Turnos alternados, compra y no compra, subasta, arriendo, Salida, cartas y fin con un ganador |
| 2 | 1 persona contra 3 máquinas, Normal | Semilla fija | Orden de turnos con 4, subastas con varias pujas, barrio completo con casas parejas y edificio, hipoteca y recuperación |
| 3 | 1 persona contra 5 máquinas, Difícil | Semilla fija | Condiciones del Difícil aplicadas solo a la persona: plata inicial, pago de Salida, impuesto y rescate. 6 fichas y 6 personas en pantalla sin taparse. Velocidad de las máquinas |
| 4 | Quiebra con deuda a otro jugador | Semilla que deje a la persona con poca plata frente a una calle con edificio | Primero deja vender y luego hipotecar. Al quebrar, el acreedor recibe plata, calles y fianzas; el banco compra las casas a mitad; el acreedor paga el 10 % por las hipotecadas |
| 5 | Quiebra con deuda al banco | Semilla que dé una carta de pago grande sin plata | Las calles vuelven al banco sin hipoteca y se pueden comprar otra vez. Las casas vuelven al banco |
| 6 | Comisaría por las tres vías | Semilla con: caer en ¡A la comisaría!, carta que manda allá y tres pares seguidos | No cobra Salida. Salir pagando L 50, con Carta Fianza y sacando par (avanza y no vuelve a tirar). Tercer intento fallido: paga L 50 y avanza. Adentro sigue cobrando arriendos |
| 7 | Par | Semilla con par, par y no par | Vuelve a tirar después de un par. Con tres pares seguidos va directo a la Comisaría sin moverse |

## Lo que se revisa en todas

- **Salida con predial:** L 250 menos L 10 por casa y L 40 por edificio. Si el predial llega a L 250 o más, no cobra nada y tampoco paga.
- **Arriendo:** doble con barrio completo y sin casas. Las estaciones cobran L 30, 60, 120 o 240. Una calle hipotecada no cobra.
- **Subasta:** la primera oferta es de al menos L 10. Después sube L 10, 50 o 100. El reloj vuelve a 8 segundos con cada puja. Nadie puja más de lo que tiene. Sin ofertas, la calle queda libre.
- **Casas:** 36 casas y 12 edificios en el banco. Si se acaban, no se puede construir.
- **Cartas:** la carta vuelve al fondo del mazo. La Fianza se guarda. Retroceder no cobra Salida. Ir a una calle aplica compra, subasta o arriendo.
- **Nunca:** plata negativa sin una deuda registrada, dos dueños para una calle, botones activos fuera de turno, ni una máquina que se quede quieta.
- **Pantalla:** cada evento se ve en orden y no se pisan las animaciones. El aviso dice qué pasó con palabras simples.
- **Cierre:** sale la pantalla de fin con el ganador, nada queda activo y el servidor libera la partida.
