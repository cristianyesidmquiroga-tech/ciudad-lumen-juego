class_name PaletaTablero
extends Resource
## Colores del tablero en un solo lugar; los barrios van en el orden del servidor (1 a 8).

@export var centro := Color.WHITE
@export var casilla := Color.WHITE
@export var borde := Color.BLACK
@export var texto := Color.BLACK
@export var barrios: Array[Color] = []
@export var fichas: Array[Color] = []


func color_barrio(barrio: int) -> Color:
	if barrio < 1 or barrio > barrios.size():
		return Color.TRANSPARENT
	return barrios[barrio - 1]


func color_ficha(jugador: int) -> Color:
	if fichas.is_empty():
		return Color.BLACK
	return fichas[posmod(jugador, fichas.size())]
