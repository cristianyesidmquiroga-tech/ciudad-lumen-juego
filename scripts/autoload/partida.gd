extends Node
## Punto único de la sesión: recibe lo que manda el servidor y lo pasa al estado. Las vistas solo leen.

signal sala_cambiada(sala: Dictionary)
signal fallo(codigo: String, texto: String)

var estado := EstadoPartida.new()
var puesto := -1
var sala: Dictionary = {}
var _token := ""


func _ready() -> void:
	Red.mensaje.connect(recibir)


## Pide al servidor una acción del turno. El asiento lo pone el servidor, nunca el cliente.
func accion(nombre: String, datos: Dictionary = {}) -> int:
	var cuerpo := datos.duplicate()
	cuerpo["accion"] = nombre
	return Red.enviar("accion", cuerpo)


func recibir(tipo: String, _numero: int, datos: Variant) -> void:
	match tipo:
		"bienvenida":
			if datos is Dictionary:
				puesto = int(datos.get("puesto", -1))
				_token = str(datos.get("token", ""))
		"sala":
			if datos is Dictionary:
				sala = datos
				sala_cambiada.emit(sala)
		"foto":
			if datos is Dictionary:
				estado.cargar_foto(datos)
		"eventos":
			if datos is Array:
				for e in datos:
					if e is Dictionary:
						estado.aplicar_evento(e)
		"error":
			if datos is Dictionary:
				fallo.emit(str(datos.get("codigo", "")), str(datos.get("texto", "")))


func token() -> String:
	return _token
