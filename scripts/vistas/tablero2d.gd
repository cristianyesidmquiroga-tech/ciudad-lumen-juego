class_name Tablero2D
extends Node2D
## Dibuja las 36 casillas con el nombre y el color de barrio que manda el servidor.

const TAM_LETRA := 9
const ALTO_FRANJA := 0.22

@export var paleta: PaletaTablero
@export var tam_celda := 64.0

var _casillas: Array[Dictionary] = []


func lado() -> float:
	return tam_celda * GeometriaTablero.LADO_CELDAS


func centro(indice: int) -> Vector2:
	return GeometriaTablero.centro(indice, tam_celda)


func mostrar(casillas: Array[Dictionary]) -> void:
	_casillas = casillas
	queue_redraw()


func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, Vector2.ONE * lado()), paleta.centro)
	for i in GeometriaTablero.NUM_CASILLAS:
		_dibujar_casilla(i)


func _dibujar_casilla(i: int) -> void:
	var rect := Rect2(Vector2(GeometriaTablero.celda(i)) * tam_celda, Vector2.ONE * tam_celda)
	draw_rect(rect, paleta.casilla)
	if i < _casillas.size():
		var datos := _casillas[i]
		var franja := paleta.color_barrio(datos["barrio"])
		if franja.a > 0.0:
			draw_rect(Rect2(rect.position, Vector2(tam_celda, tam_celda * ALTO_FRANJA)), franja)
		var origen := rect.position + Vector2(2.0, tam_celda * ALTO_FRANJA + TAM_LETRA + 2.0)
		draw_multiline_string(ThemeDB.fallback_font, origen, datos["nombre"], HORIZONTAL_ALIGNMENT_CENTER,
				tam_celda - 4.0, TAM_LETRA, 4, paleta.texto)
	draw_rect(rect, paleta.borde, false, 1.0)
