class_name Ficha2D
extends Node2D

@export var color := Color.BLACK
@export var radio := 6.0


func _draw() -> void:
	draw_circle(Vector2.ZERO, radio, color)
	draw_arc(Vector2.ZERO, radio, 0.0, TAU, 32, Color(1, 1, 1, 0.9), 2.0, true)
