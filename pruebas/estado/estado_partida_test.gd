extends GdUnitTestSuite


func test_cargar_foto_llena_el_espejo() -> void:
	var estado := AyudaPruebas.estado_con_foto()
	assert_int(estado.casillas.size()).is_equal(36)
	assert_str(estado.casillas[35]["nombre"]).is_equal("Cumbre Lumen")
	assert_int(estado.casillas[1]["barrio"]).is_equal(1)
	assert_int(estado.jugadores.size()).is_equal(3)
	assert_int(estado.jugadores[1]["efectivo"]).is_equal(1880)
	assert_bool(estado.jugadores[2]["en_comisaria"]).is_true()
	assert_int(estado.dueno_de(4)).is_equal(1)
	assert_int(estado.dueno_de(1)).is_equal(EstadoPartida.BANCO)


func test_cargar_foto_avisa_y_solo_reporta_efectivo_que_cambio() -> void:
	var estado := AyudaPruebas.estado_con_foto()
	var avisos := []
	var cambios := []
	estado.foto_cargada.connect(func(): avisos.append(true))
	estado.efectivo_cambiado.connect(func(j, e): cambios.append([j, e]))
	var foto := AyudaPruebas.foto()
	foto["jugadores"][0]["efectivo"] = 2150
	estado.cargar_foto(foto)
	assert_int(avisos.size()).is_equal(1)
	assert_array(cambios).is_equal([[0, 2150]])


func test_cargar_foto_ignora_datos_rotos() -> void:
	var estado := EstadoPartida.new()
	var foto := AyudaPruebas.foto()
	foto["jugadores"] = [7, {"nombre": "Ana", "posicion": 99}]
	foto["duenos"] = []
	assert_bool(estado.cargar_foto(foto)).is_true()
	assert_int(estado.jugadores.size()).is_equal(1)
	assert_int(estado.jugadores[0]["posicion"]).is_equal(35)
	assert_int(estado.duenos.size()).is_equal(0)


func test_cargar_foto_rechaza_tablero_que_no_cierra() -> void:
	for casillas in ["no es lista", [], AyudaPruebas.foto_de(37)["casillas"], AyudaPruebas.foto_de(4)["casillas"]]:
		var estado := AyudaPruebas.estado_con_foto()
		var avisos := []
		estado.foto_cargada.connect(func(): avisos.append(true))
		var foto := AyudaPruebas.foto()
		foto["casillas"] = casillas
		foto["jugadores"][0]["efectivo"] = 1
		assert_bool(estado.cargar_foto(foto)).is_false()
		assert_int(estado.casillas.size()).is_equal(36)
		assert_int(estado.jugadores[0]["efectivo"]).is_equal(2000)
		assert_array(avisos).is_empty()


func test_tablero_de_otro_tamano() -> void:
	var estado := EstadoPartida.new()
	assert_bool(estado.cargar_foto(AyudaPruebas.foto_de(48))).is_true()
	assert_bool(estado.aplicar_evento({"tipo": "movimiento", "jugador": 0, "casilla": 47})).is_true()
	assert_bool(estado.aplicar_evento({"tipo": "movimiento", "jugador": 0, "casilla": 48})).is_false()
	assert_int(estado.jugadores[0]["posicion"]).is_equal(47)


func test_evento_movimiento() -> void:
	var estado := AyudaPruebas.estado_con_foto()
	var movidas := []
	estado.ficha_movida.connect(func(j, c): movidas.append([j, c]))
	assert_bool(estado.aplicar_evento({"tipo": "movimiento", "jugador": 0, "casilla": 7.0})).is_true()
	assert_int(estado.jugadores[0]["posicion"]).is_equal(7)
	assert_array(movidas).is_equal([[0, 7]])


func test_evento_dados() -> void:
	var estado := AyudaPruebas.estado_con_foto()
	var tiradas := []
	estado.dados_lanzados.connect(func(j, a, b): tiradas.append([j, a, b]))
	assert_bool(estado.aplicar_evento({"tipo": "dados", "jugador": 1, "dados": [3, 4]})).is_true()
	assert_array(tiradas).is_equal([[1, 3, 4]])


func test_evento_compra() -> void:
	var estado := AyudaPruebas.estado_con_foto()
	var compras := []
	estado.propiedad_comprada.connect(func(j, c): compras.append([j, c]))
	assert_bool(estado.aplicar_evento({"tipo": "compra", "jugador": 0, "casilla": 1, "monto": 100})).is_true()
	assert_int(estado.dueno_de(1)).is_equal(0)
	assert_array(compras).is_equal([[0, 1]])


func test_evento_comisaria_mueve_y_encierra() -> void:
	var estado := AyudaPruebas.estado_con_foto()
	var movidas := []
	var cambios := []
	estado.ficha_movida.connect(func(j, c): movidas.append([j, c]))
	estado.comisaria_cambiada.connect(func(j, a): cambios.append([j, a]))
	assert_bool(estado.aplicar_evento({"tipo": "comisaria", "jugador": 0, "casilla": 9})).is_true()
	assert_bool(estado.aplicar_evento({"tipo": "libre", "jugador": 2, "casilla": 9})).is_true()
	assert_int(estado.jugadores[0]["posicion"]).is_equal(9)
	assert_array(movidas).is_equal([[0, 9]])
	assert_array(cambios).is_equal([[0, true], [2, false]])


func test_evento_turno() -> void:
	var estado := AyudaPruebas.estado_con_foto()
	var turnos := []
	estado.turno_cambiado.connect(func(j): turnos.append(j))
	assert_bool(estado.aplicar_evento({"tipo": "turno", "jugador": 2})).is_true()
	assert_int(estado.turno).is_equal(2)
	assert_array(turnos).is_equal([2])


func test_eventos_invalidos_no_tocan_el_estado() -> void:
	var casos := [
		{"tipo": "movimiento", "jugador": 5, "casilla": 3},
		{"tipo": "movimiento", "jugador": -1, "casilla": 3},
		{"tipo": "movimiento", "jugador": 0, "casilla": 36},
		{"tipo": "compra", "jugador": 0, "casilla": -2},
		{"tipo": "dados", "jugador": 0, "dados": [1]},
		{"tipo": "desconocido", "jugador": 0},
		{"jugador": 0},
	]
	for evento in casos:
		var estado := AyudaPruebas.estado_con_foto()
		var antes := estado.jugadores.duplicate(true)
		assert_bool(estado.aplicar_evento(evento)).override_failure_message("aceptó %s" % evento).is_false()
		assert_array(estado.jugadores).is_equal(antes)
		assert_int(estado.dueno_de(0)).is_equal(EstadoPartida.BANCO)
