class_name VistaPartida
extends Node
## Contrato común de las vistas (2D hoy, 3D después): escuchan el estado y nunca lo cambian.

var estado: EstadoPartida


func conectar(nuevo: EstadoPartida) -> void:
	estado = nuevo
	estado.foto_cargada.connect(_al_cargar_foto)
	estado.dados_lanzados.connect(_al_lanzar_dados)
	estado.ficha_movida.connect(_al_mover_ficha)
	estado.propiedad_comprada.connect(_al_comprar)
	estado.efectivo_cambiado.connect(_al_cambiar_efectivo)
	estado.turno_cambiado.connect(_al_cambiar_turno)
	estado.comisaria_cambiada.connect(_al_cambiar_comisaria)
	if estado.jugadores.is_empty():
		return
	if is_node_ready():
		_al_cargar_foto()
	else:
		ready.connect(_al_cargar_foto, CONNECT_ONE_SHOT)


func _al_cargar_foto() -> void:
	pass


func _al_lanzar_dados(_jugador: int, _a: int, _b: int) -> void:
	pass


func _al_mover_ficha(_jugador: int, _casilla: int) -> void:
	pass


func _al_comprar(_jugador: int, _casilla: int) -> void:
	pass


func _al_cambiar_efectivo(_jugador: int, _efectivo: int) -> void:
	pass


func _al_cambiar_turno(_jugador: int) -> void:
	pass


func _al_cambiar_comisaria(_jugador: int, _adentro: bool) -> void:
	pass
