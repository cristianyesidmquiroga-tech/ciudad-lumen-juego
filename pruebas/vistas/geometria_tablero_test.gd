extends GdUnitTestSuite


func test_esquinas() -> void:
	assert_that(GeometriaTablero.celda(0)).is_equal(Vector2i(9, 9))
	assert_that(GeometriaTablero.celda(9)).is_equal(Vector2i(0, 9))
	assert_that(GeometriaTablero.celda(18)).is_equal(Vector2i(0, 0))
	assert_that(GeometriaTablero.celda(27)).is_equal(Vector2i(9, 0))


func test_las_36_casillas_son_distintas_y_van_por_el_borde() -> void:
	var vistas := {}
	for i in GeometriaTablero.NUM_CASILLAS:
		var c := GeometriaTablero.celda(i)
		assert_bool(c.x == 0 or c.x == 9 or c.y == 0 or c.y == 9).override_failure_message("casilla %d fuera del borde" % i).is_true()
		vistas[c] = true
	assert_int(vistas.size()).is_equal(36)


func test_casillas_seguidas_son_vecinas() -> void:
	for i in GeometriaTablero.NUM_CASILLAS:
		var paso := GeometriaTablero.celda(i + 1) - GeometriaTablero.celda(i)
		assert_int(absi(paso.x) + absi(paso.y)).override_failure_message("salto entre %d y %d" % [i, i + 1]).is_equal(1)


func test_da_la_vuelta() -> void:
	assert_that(GeometriaTablero.celda(36)).is_equal(GeometriaTablero.celda(0))
	assert_that(GeometriaTablero.celda(-1)).is_equal(GeometriaTablero.celda(35))


func test_centro() -> void:
	assert_that(GeometriaTablero.centro(18, 10.0)).is_equal(Vector2(5, 5))
	assert_that(GeometriaTablero.centro(0, 10.0)).is_equal(Vector2(95, 95))
