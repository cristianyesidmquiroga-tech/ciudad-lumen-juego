extends Node
## Conexión WebSocket con el servidor. En web no hay cabeceras ni ping visibles: el token va
## en "hola" y el servidor manda "latido"; si pasan 45 s sin nada, se da por caída.

signal abierta
signal cerrada(motivo: String)
signal mensaje(tipo: String, numero: int, datos: Variant)

const URL_LOCAL := "ws://127.0.0.1:8080/ws"
const SILENCIO_MAXIMO := 45.0

var _socket := WebSocketPeer.new()
var _estado_anterior := WebSocketPeer.STATE_CLOSED
var _numero := 0
var _silencio := 0.0


func conectar(url: String = URL_LOCAL) -> Error:
	_socket = WebSocketPeer.new()
	_estado_anterior = WebSocketPeer.STATE_CLOSED
	_silencio = 0.0
	return _socket.connect_to_url(url)


func cerrar() -> void:
	_socket.close()


func conectada() -> bool:
	return _socket.get_ready_state() == WebSocketPeer.STATE_OPEN


## Envía un pedido y devuelve su número, o -1 si no se pudo.
func enviar(tipo: String, datos: Dictionary = {}) -> int:
	if not conectada():
		return -1
	_numero += 1
	var texto := Protocolo.armar(tipo, _numero, datos)
	if texto.is_empty() or _socket.send_text(texto) != OK:
		return -1
	return _numero


func _process(delta: float) -> void:
	_socket.poll()
	var estado := _socket.get_ready_state()
	if estado != _estado_anterior:
		_estado_anterior = estado
		if estado == WebSocketPeer.STATE_OPEN:
			abierta.emit()
		elif estado == WebSocketPeer.STATE_CLOSED:
			cerrada.emit(_socket.get_close_reason())
	if estado != WebSocketPeer.STATE_OPEN:
		return
	_silencio += delta
	while _socket.get_available_packet_count() > 0:
		_silencio = 0.0
		var m := Protocolo.leer(_socket.get_packet().get_string_from_utf8())
		if not m.is_empty():
			mensaje.emit(m["t"], m["n"], m["d"])
	if _silencio > SILENCIO_MAXIMO:
		_socket.close(4000, "sin latido")
