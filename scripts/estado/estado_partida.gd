class_name EstadoPartida
extends RefCounted
## Espejo del estado que manda el servidor. No decide reglas: guarda y avisa a las vistas.

signal foto_cargada
signal dados_lanzados(jugador: int, a: int, b: int)
signal ficha_movida(jugador: int, casilla: int)
signal propiedad_comprada(jugador: int, casilla: int)
signal efectivo_cambiado(jugador: int, efectivo: int)
signal turno_cambiado(jugador: int)
signal comisaria_cambiada(jugador: int, adentro: bool)

const BANCO := -1

var casillas: Array[Dictionary] = []
var jugadores: Array[Dictionary] = []
var duenos: Dictionary[int, int] = {}
var turno := 0


## Reemplaza todo con la foto del servidor; el dinero solo cambia por aquí.
## Rechaza la foto entera si el tablero no forma un anillo cuadrado.
func cargar_foto(foto: Dictionary) -> bool:
	var nuevas: Array[Dictionary] = []
	for c in _lista(foto, "casillas"):
		if c is Dictionary:
			nuevas.append({"nombre": str(c.get("nombre", "")), "tipo": int(c.get("tipo", 0)), "barrio": int(c.get("barrio", 0))})
	if not GeometriaTablero.valido(nuevas.size()):
		return false
	var anteriores := jugadores.duplicate(true)
	casillas = nuevas
	jugadores.clear()
	for j in _lista(foto, "jugadores"):
		if j is Dictionary:
			jugadores.append(_jugador(j))
	duenos.clear()
	var lista_duenos = foto.get("duenos", {})
	if lista_duenos is Dictionary:
		for clave in lista_duenos:
			duenos[int(clave)] = int(lista_duenos[clave])
	turno = int(foto.get("turno", 0))
	foto_cargada.emit()
	for i in jugadores.size():
		if i >= anteriores.size() or anteriores[i]["efectivo"] != jugadores[i]["efectivo"]:
			efectivo_cambiado.emit(i, jugadores[i]["efectivo"])
	return true


## Aplica un evento del servidor en orden. Devuelve false si lo ignora por datos inválidos.
func aplicar_evento(evento: Dictionary) -> bool:
	var j := int(evento.get("jugador", -1))
	if j < 0 or j >= jugadores.size():
		return false
	var casilla := int(evento.get("casilla", 0))
	match str(evento.get("tipo", "")):
		"dados":
			var d = evento.get("dados")
			if not (d is Array and d.size() == 2):
				return false
			dados_lanzados.emit(j, int(d[0]), int(d[1]))
		"movimiento":
			return _mover(j, casilla)
		"compra":
			if not _casilla_valida(casilla):
				return false
			duenos[casilla] = j
			propiedad_comprada.emit(j, casilla)
		"comisaria":
			if not _mover(j, casilla):
				return false
			_cambiar_comisaria(j, true)
		"libre":
			_cambiar_comisaria(j, false)
		"turno":
			turno = j
			turno_cambiado.emit(j)
		_:
			return false
	return true


func dueno_de(casilla: int) -> int:
	return duenos.get(casilla, BANCO)


func _mover(j: int, casilla: int) -> bool:
	if not _casilla_valida(casilla):
		return false
	jugadores[j]["posicion"] = casilla
	ficha_movida.emit(j, casilla)
	return true


func _cambiar_comisaria(j: int, adentro: bool) -> void:
	jugadores[j]["en_comisaria"] = adentro
	comisaria_cambiada.emit(j, adentro)


func _casilla_valida(casilla: int) -> bool:
	return casilla >= 0 and casilla < casillas.size()


func _lista(foto: Dictionary, clave: String) -> Array:
	var valor = foto.get(clave, [])
	return valor if valor is Array else []


func _jugador(d: Dictionary) -> Dictionary:
	return {
		"nombre": str(d.get("nombre", "")),
		"efectivo": int(d.get("efectivo", 0)),
		"posicion": clampi(int(d.get("posicion", 0)), 0, casillas.size() - 1),
		"en_comisaria": bool(d.get("en_comisaria", false)),
	}
