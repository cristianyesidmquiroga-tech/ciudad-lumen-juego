extends GdUnitTestSuite

const ESCENA := "res://escenas/vistas/vista2d.tscn"


func _vista() -> Vista2D:
	var vista: Vista2D = auto_free(load(ESCENA).instantiate())
	add_child(vista)
	return vista


func test_espera_al_servidor_sin_foto() -> void:
	var vista := _vista()
	vista.conectar(EstadoPartida.new())
	assert_bool(vista.get_node("Interfaz/Aviso").visible).is_true()
	assert_int(vista.get_node("Tablero/Fichas").get_child_count()).is_equal(0)


func test_con_foto_pone_una_ficha_por_jugador() -> void:
	var vista := _vista()
	vista.conectar(AyudaPruebas.estado_con_foto())
	var fichas := vista.get_node("Tablero/Fichas")
	assert_bool(vista.get_node("Interfaz/Aviso").visible).is_false()
	assert_int(fichas.get_child_count()).is_equal(3)
	assert_that(fichas.get_child(1).position).is_equal(vista.posicion_ficha(1, 4))


func test_conectar_antes_de_entrar_al_arbol() -> void:
	var vista: Vista2D = auto_free(load(ESCENA).instantiate())
	vista.conectar(AyudaPruebas.estado_con_foto())
	add_child(vista)
	assert_int(vista.get_node("Tablero/Fichas").get_child_count()).is_equal(3)


func test_mueve_la_ficha_con_el_evento() -> void:
	var vista := _vista()
	var estado := AyudaPruebas.estado_con_foto()
	vista.conectar(estado)
	estado.aplicar_evento({"tipo": "movimiento", "jugador": 0, "casilla": 7})
	await await_millis(600)
	assert_that(vista.get_node("Tablero/Fichas").get_child(0).position).is_equal(vista.posicion_ficha(0, 7))


func test_la_vista_no_cambia_el_estado() -> void:
	var vista := _vista()
	var estado := AyudaPruebas.estado_con_foto()
	var antes := estado.jugadores.duplicate(true)
	vista.conectar(estado)
	await await_millis(100)
	assert_array(estado.jugadores).is_equal(antes)


func test_fichas_del_mismo_lugar_no_se_tapan() -> void:
	var vista := _vista()
	vista.conectar(AyudaPruebas.estado_con_foto())
	var posiciones := {}
	for j in 6:
		posiciones[vista.posicion_ficha(j, 0)] = true
	assert_int(posiciones.size()).is_equal(6)


func test_tablero_de_otro_tamano_cabe_en_pantalla() -> void:
	var vista := _vista()
	var estado := EstadoPartida.new()
	estado.cargar_foto(AyudaPruebas.foto_de(48))
	vista.conectar(estado)
	var tablero: Tablero2D = vista.get_node("Tablero")
	assert_float(tablero.lado()).is_equal(13 * tablero.tam_celda)
	assert_that(vista.get_node("Tablero/Fichas").get_child(0).position).is_equal(vista.posicion_ficha(0, 0))
	var pantalla := get_viewport().get_visible_rect().size
	assert_bool(tablero.lado() * tablero.scale.x <= minf(pantalla.x, pantalla.y)).is_true()


func _pasos(vista: Vista2D, segundos: float) -> void:
	for i in roundi(segundos / 0.05):
		vista.actualizar_camara(0.05)


func _vista_quieta() -> Array:
	var vista := _vista()
	vista.set_process(false)
	var estado := AyudaPruebas.estado_con_foto()
	vista.conectar(estado)
	return [vista, estado]


func test_camara_muestra_todo_el_tablero_sin_movimiento() -> void:
	var vista: Vista2D = _vista_quieta()[0]
	_pasos(vista, 0.5)
	var camara: Camera2D = vista.get_node("Camara")
	assert_that(camara.position).is_equal(get_viewport().get_visible_rect().size / 2.0)
	assert_that(camara.zoom).is_equal(Vector2.ONE)


func test_camara_sigue_la_ficha_y_vuelve() -> void:
	var partes := _vista_quieta()
	var vista: Vista2D = partes[0]
	var camara: Camera2D = vista.get_node("Camara")
	var centro := camara.position
	partes[1].aplicar_evento({"tipo": "movimiento", "jugador": 0, "casilla": 18})
	await await_millis(500)
	_pasos(vista, 0.6)
	assert_float(camara.zoom.x).is_greater(1.5)
	assert_float(camara.position.y).is_less(centro.y)
	_pasos(vista, 2.0)
	assert_float(camara.zoom.x).is_equal_approx(1.0, 0.01)
	assert_float(camara.position.distance_to(centro)).is_less(1.0)


func test_movimiento_reducido_no_acerca_la_camara() -> void:
	var partes := _vista_quieta()
	var vista: Vista2D = partes[0]
	vista.movimiento_reducido = true
	partes[1].aplicar_evento({"tipo": "movimiento", "jugador": 0, "casilla": 18})
	vista.actualizar_camara(0.05)
	var camara: Camera2D = vista.get_node("Camara")
	assert_that(camara.zoom).is_equal(Vector2.ONE)
	assert_that(camara.position).is_equal(get_viewport().get_visible_rect().size / 2.0)


func test_camara_no_se_sale_en_tablero_grande() -> void:
	var vista := _vista()
	vista.set_process(false)
	var estado := EstadoPartida.new()
	estado.cargar_foto(AyudaPruebas.foto_de(48))
	vista.conectar(estado)
	estado.aplicar_evento({"tipo": "movimiento", "jugador": 0, "casilla": 24})
	_pasos(vista, 1.0)
	var camara: Camera2D = vista.get_node("Camara")
	var tablero: Tablero2D = vista.get_node("Tablero")
	var visto_arriba := camara.position.y - get_viewport().get_visible_rect().size.y / camara.zoom.y / 2.0
	assert_float(visto_arriba).is_greater_equal(tablero.position.y - 0.5)
