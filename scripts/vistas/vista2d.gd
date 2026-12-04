class_name Vista2D
extends VistaPartida
## Vista 2D del tablero. La 3D cumplirá el mismo contrato de VistaPartida.

const DURACION_PASO := 0.35
const SEPARACION_FICHAS := 13.0
const ALTURA_FICHAS := 0.2
const MARGEN := 0.94

@onready var _tablero: Tablero2D = $Tablero
@onready var _fichas: Node2D = $Tablero/Fichas
@onready var _aviso: Label = $Interfaz/Aviso


func _ready() -> void:
	get_viewport().size_changed.connect(_ajustar)
	_ajustar()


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


func _ajustar() -> void:
	var tam := get_viewport().get_visible_rect().size
	var escala := minf(tam.x, tam.y) * MARGEN / _tablero.lado()
	_tablero.scale = Vector2.ONE * escala
	_tablero.position = (tam - Vector2.ONE * _tablero.lado() * escala) / 2.0
