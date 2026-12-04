extends GdUnitTestSuite

const TAMANOS := [8, 20, 36, 48]


func test_esquinas_del_tablero_de_ejemplo() -> void:
	assert_that(GeometriaTablero.celda(0, 36)).is_equal(Vector2i(9, 9))
	assert_that(GeometriaTablero.celda(9, 36)).is_equal(Vector2i(0, 9))
	assert_that(GeometriaTablero.celda(18, 36)).is_equal(Vector2i(0, 0))
	assert_that(GeometriaTablero.celda(27, 36)).is_equal(Vector2i(9, 0))


func test_esquinas_en_cualquier_tamano() -> void:
	for n in TAMANOS:
		var lado := GeometriaTablero.por_lado(n)
		assert_that(GeometriaTablero.celda(0, n)).is_equal(Vector2i(lado, lado))
		assert_that(GeometriaTablero.celda(lado, n)).is_equal(Vector2i(0, lado))
		assert_that(GeometriaTablero.celda(2 * lado, n)).is_equal(Vector2i(0, 0))
		assert_that(GeometriaTablero.celda(3 * lado, n)).is_equal(Vector2i(lado, 0))


func test_casillas_distintas_y_por_el_borde() -> void:
	for n in TAMANOS:
		var lado := GeometriaTablero.por_lado(n)
		var vistas := {}
		for i in n:
			var c := GeometriaTablero.celda(i, n)
			assert_bool(c.x == 0 or c.x == lado or c.y == 0 or c.y == lado) \
					.override_failure_message("casilla %d de %d fuera del borde" % [i, n]).is_true()
			vistas[c] = true
		assert_int(vistas.size()).is_equal(n)


func test_casillas_seguidas_son_vecinas() -> void:
	for n in TAMANOS:
		for i in n:
			var paso := GeometriaTablero.celda(i + 1, n) - GeometriaTablero.celda(i, n)
			assert_int(absi(paso.x) + absi(paso.y)).override_failure_message("salto entre %d y %d de %d" % [i, i + 1, n]).is_equal(1)


func test_da_la_vuelta() -> void:
	for n in TAMANOS:
		assert_that(GeometriaTablero.celda(n, n)).is_equal(GeometriaTablero.celda(0, n))
		assert_that(GeometriaTablero.celda(-1, n)).is_equal(GeometriaTablero.celda(n - 1, n))


func test_centro() -> void:
	assert_that(GeometriaTablero.centro(18, 36, 10.0)).is_equal(Vector2(5, 5))
	assert_that(GeometriaTablero.centro(0, 36, 10.0)).is_equal(Vector2(95, 95))
	assert_that(GeometriaTablero.centro(0, 48, 10.0)).is_equal(Vector2(125, 125))


func test_tamanos_validos() -> void:
	for n in TAMANOS:
		assert_bool(GeometriaTablero.valido(n)).is_true()
	for n in [0, 4, 37, 50]:
		assert_bool(GeometriaTablero.valido(n)).override_failure_message("aceptó %d" % n).is_false()
		assert_that(GeometriaTablero.celda(3, n)).is_equal(Vector2i.ZERO)
