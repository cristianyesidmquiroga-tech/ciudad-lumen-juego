class_name Protocolo
extends RefCounted
## Sobre de los mensajes con el servidor: {t, n, d}. Solo arma y valida; no decide reglas.

const VERSION := 1
const MAXIMO_SALIDA := 4096


## Arma un mensaje listo para enviar. Devuelve "" si pasa del tamaño que acepta el servidor.
static func armar(tipo: String, numero: int, datos: Dictionary = {}) -> String:
	var texto := JSON.stringify({"t": tipo, "n": numero, "d": datos})
	return texto if texto.to_utf8_buffer().size() <= MAXIMO_SALIDA else ""


## Lee un mensaje del servidor. Devuelve {} si no es un sobre válido.
static func leer(texto: String) -> Dictionary:
	var json := JSON.new()
	if json.parse(texto) != OK:
		return {}
	var datos = json.data
	if not datos is Dictionary:
		return {}
	var tipo = datos.get("t")
	if not tipo is String or tipo.is_empty():
		return {}
	var cuerpo = datos.get("d", {})
	if not (cuerpo is Dictionary or cuerpo is Array):
		return {}
	var numero = datos.get("n", 0)
	return {"t": tipo, "n": int(numero) if numero is float or numero is int else 0, "d": cuerpo}
