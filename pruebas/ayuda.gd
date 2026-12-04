class_name AyudaPruebas
extends RefCounted

const FOTO := "res://pruebas/fixtures/foto.json"


static func foto() -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(FOTO))


static func estado_con_foto() -> EstadoPartida:
	var estado := EstadoPartida.new()
	estado.cargar_foto(foto())
	return estado


## Foto con un tablero de n casillas de relleno y los jugadores de la foto de ejemplo.
static func foto_de(n: int) -> Dictionary:
	var f := foto()
	var casillas := []
	for i in n:
		casillas.append({"nombre": "Casilla %d" % i, "tipo": 1, "barrio": i % 10 + 1})
	f["casillas"] = casillas
	return f
