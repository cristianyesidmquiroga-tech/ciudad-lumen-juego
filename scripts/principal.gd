extends Node
## Arma la vista activa y le pasa el estado. Cambiar a 3D es cambiar esta escena.

@export var escena_vista: PackedScene


func _ready() -> void:
	var vista := escena_vista.instantiate() as VistaPartida
	add_child(vista)
	vista.conectar(Partida.estado)
