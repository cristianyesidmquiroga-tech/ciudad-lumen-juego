extends GdUnitTestSuite

const SESION := preload("res://scripts/autoload/partida.gd")


func _sesion() -> Node:
	return auto_free(SESION.new())


func test_bienvenida_guarda_puesto_y_token() -> void:
	var s := _sesion()
	s.recibir("bienvenida", 1, {"puesto": 2.0, "token": "abc"})
	assert_int(s.puesto).is_equal(2)
	assert_str(s.token()).is_equal("abc")


func test_foto_y_eventos_llegan_al_estado() -> void:
	var s := _sesion()
	s.recibir("foto", 0, AyudaPruebas.foto())
	assert_int(s.estado.jugadores.size()).is_equal(3)
	s.recibir("eventos", 0, [{"tipo": "movimiento", "jugador": 0, "casilla": 5}, "basura", {"tipo": "turno", "jugador": 1}])
	assert_int(s.estado.jugadores[0]["posicion"]).is_equal(5)
	assert_int(s.estado.turno).is_equal(1)


func test_sala_y_error_avisan() -> void:
	var s := _sesion()
	var salas := []
	var fallos := []
	s.sala_cambiada.connect(func(d): salas.append(d))
	s.fallo.connect(func(c, t): fallos.append([c, t]))
	s.recibir("sala", 3, {"codigo": "K7M2QX"})
	s.recibir("error", 4, {"codigo": "sala_llena", "texto": "La sala ya tiene 6 jugadores."})
	assert_array(salas).has_size(1)
	assert_array(fallos).is_equal([["sala_llena", "La sala ya tiene 6 jugadores."]])


func test_ignora_datos_con_forma_equivocada() -> void:
	var s := _sesion()
	s.recibir("foto", 0, [1, 2])
	s.recibir("eventos", 0, {"tipo": "turno"})
	s.recibir("bienvenida", 0, "x")
	assert_int(s.puesto).is_equal(-1)
	assert_array(s.estado.jugadores).is_empty()
