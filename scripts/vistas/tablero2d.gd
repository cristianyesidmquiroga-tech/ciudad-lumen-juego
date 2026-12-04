class_name Tablero2D
extends Node2D
## Dibuja las casillas que manda el servidor, con su nombre y el color de su barrio.

const TAM_LETRA := 9
const ALTO_FRANJA := 0.22

@export var paleta: PaletaTablero
@export var tam_celda := 64.0

var _casillas: Array[Dictionary] = []


## Sin foto ocupa una celda para que la vista pueda escalar sin dividir por cero.
func lado() -> float:
	if _casillas.is_empty():
		return tam_celda
	return tam_celda * GeometriaTablero.lado_celdas(_casillas.size())


func centro(indice: int) -> Vector2:
	return GeometriaTablero.centro(indice, _casillas.size(), tam_celda)


func mostrar(casillas: Array[Dictionary]) -> void:
	_casillas = casillas
	queue_redraw()


func _draw() -> void:
	if _casillas.is_empty():
		return
	draw_rect(Rect2(Vector2.ZERO, Vector2.ONE * lado()), paleta.centro)
	for i in _casillas.size():
		_dibujar_casilla(i)


func _dibujar_casilla(i: int) -> void:
	var celda := GeometriaTablero.celda(i, _casillas.size())
	var rect := Rect2(Vector2(celda) * tam_celda, Vector2.ONE * tam_celda)
	var datos := _casillas[i]
	draw_rect(rect, paleta.casilla)
	var franja := paleta.color_barrio(datos["barrio"])
	if franja.a > 0.0:
		draw_rect(Rect2(rect.position, Vector2(tam_celda, tam_celda * ALTO_FRANJA)), franja)
	var origen := rect.position + Vector2(2.0, tam_celda * ALTO_FRANJA + TAM_LETRA + 2.0)
	draw_multiline_string(ThemeDB.fallback_font, origen, datos["nombre"], HORIZONTAL_ALIGNMENT_CENTER,
			tam_celda - 4.0, TAM_LETRA, 4, paleta.texto)
	draw_rect(rect, paleta.borde, false, 1.0)
