class_name AyudaPruebas
extends RefCounted

const FOTO := "res://pruebas/fixtures/foto.json"


static func foto() -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(FOTO))


static func estado_con_foto() -> EstadoPartida:
	var estado := EstadoPartida.new()
	estado.cargar_foto(foto())
	return estado
