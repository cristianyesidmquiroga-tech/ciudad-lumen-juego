extends GdUnitTestSuite


func test_armar_hace_el_sobre() -> void:
	var texto := Protocolo.armar("accion", 7, {"accion": "tirar"})
	assert_dict(JSON.parse_string(texto)).is_equal({"t": "accion", "n": 7.0, "d": {"accion": "tirar"}})


func test_armar_rechaza_lo_que_pasa_del_limite() -> void:
	assert_str(Protocolo.armar("crear_sala", 1, {"nombre": "x".repeat(5000)})).is_empty()


func test_leer_devuelve_tipo_numero_y_datos() -> void:
	var m := Protocolo.leer('{"t":"bienvenida","n":2,"d":{"puesto":0}}')
	assert_str(m["t"]).is_equal("bienvenida")
	assert_int(m["n"]).is_equal(2)
	assert_dict(m["d"]).is_equal({"puesto": 0.0})


func test_leer_acepta_listas_y_sin_numero() -> void:
	var m := Protocolo.leer('{"t":"eventos","d":[{"tipo":"turno","jugador":1}]}')
	assert_int(m["n"]).is_equal(0)
	assert_array(m["d"]).has_size(1)


func test_leer_ignora_lo_invalido() -> void:
	for texto in ["", "no es json", "[]", '{"d":{}}', '{"t":""}', '{"t":3}', '{"t":"foto","d":"texto"}']:
		assert_dict(Protocolo.leer(texto)).is_empty()
