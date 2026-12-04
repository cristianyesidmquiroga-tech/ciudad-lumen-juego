class_name Vista2D
extends VistaPartida
## Vista 2D del tablero. La 3D cumplirá el mismo contrato de VistaPartida.

const DURACION_PASO := 0.35
const SEPARACION_FICHAS := 13.0
const ALTURA_FICHAS := 0.2
const MARGEN := 0.94
const PAUSA_ANTES_DE_VOLVER := 0.8
const VELOCIDAD_CAMARA := 6.0
const AJUSTE_MOVIMIENTO_REDUCIDO := "accesibilidad/movimiento_reducido"

## Sin acercamientos ni barridos de cámara: el tablero queda quieto y completo.
var movimiento_reducido: bool = ProjectSettings.get_setting(AJUSTE_MOVIMIENTO_REDUCIDO, false)

var _siguiendo: Node2D
var _tiempo_siguiendo := 0.0

@onready var _tablero: Tablero2D = $Tablero
@onready var _fichas: Node2D = $Tablero/Fichas
@onready var _aviso: Label = $Interfaz/Aviso
@onready var _camara: Camera2D = $Camara


func _ready() -> void:
	get_viewport().size_changed.connect(_ajustar)
	_ajustar()


func _process(delta: float) -> void:
	actualizar_camara(delta)


## Las fichas van en la mitad de abajo de la casilla para no tapar el nombre.
func posicion_ficha(jugador: int, casilla: int) -> Vector2:
	@warning_ignore("integer_division")
	var fila := jugador / 3
	var desfase := Vector2(((jugador % 3) - 1) * SEPARACION_FICHAS,
			_tablero.tam_celda * ALTURA_FICHAS + fila * SEPARACION_FICHAS)
	return _tablero.centro(casilla) + desfase


func _al_cargar_foto() -> void:
	_aviso.hide()
	_tablero.mostrar(estado.casillas)
	_siguiendo = null
	_ajustar()
	for f in _fichas.get_children():
		f.free()
	for j in estado.jugadores.size():
		var ficha := Ficha2D.new()
		ficha.color = _tablero.paleta.color_ficha(j)
		ficha.position = posicion_ficha(j, estado.jugadores[j]["posicion"])
		_fichas.add_child(ficha)


func _al_mover_ficha(jugador: int, casilla: int) -> void:
	if jugador >= _fichas.get_child_count():
		return
	var ficha := _fichas.get_child(jugador) as Node2D
	var tween := create_tween()
	tween.tween_property(ficha, "position", posicion_ficha(jugador, casilla), DURACION_PASO) \
			.set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	_siguiendo = ficha
	_tiempo_siguiendo = DURACION_PASO + PAUSA_ANTES_DE_VOLVER


## Sigue la ficha que se movió y, pasada la pausa, vuelve a mostrar todo el tablero.
func actualizar_camara(delta: float) -> void:
	_tiempo_siguiendo -= delta
	if _tiempo_siguiendo <= 0.0 or not is_instance_valid(_siguiendo):
		_siguiendo = null
	var pantalla := get_viewport().get_visible_rect().size
	var zoom := 1.0
	var objetivo := EncuadreCamara.general(pantalla)
	if _siguiendo:
		zoom = EncuadreCamara.zoom_seguir(movimiento_reducido)
		var tablero := Rect2(_tablero.position, Vector2.ONE * _tablero.lado() * _tablero.scale.x)
		objetivo = EncuadreCamara.seguir(_tablero.transform * _siguiendo.position, tablero, pantalla, zoom)
	if movimiento_reducido:
		_camara.position = objetivo
		_camara.zoom = Vector2.ONE * zoom
		return
	var peso := EncuadreCamara.peso(VELOCIDAD_CAMARA, delta)
	_camara.position = _camara.position.lerp(objetivo, peso)
	_camara.zoom = _camara.zoom.lerp(Vector2.ONE * zoom, peso)


func _ajustar() -> void:
	var tam := get_viewport().get_visible_rect().size
	var escala := minf(tam.x, tam.y) * MARGEN / _tablero.lado()
	_tablero.scale = Vector2.ONE * escala
	_tablero.position = (tam - Vector2.ONE * _tablero.lado() * escala) / 2.0
	if not _siguiendo:
		_camara.position = EncuadreCamara.general(tam)
		_camara.zoom = Vector2.ONE
