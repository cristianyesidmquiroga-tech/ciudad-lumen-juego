extends GdUnitTestSuite

const PANTALLA := Vector2(1280, 720)
const TABLERO := Rect2(302, 20, 676, 676)


func test_general_mira_el_centro() -> void:
	assert_that(EncuadreCamara.general(PANTALLA)).is_equal(Vector2(640, 360))


func test_movimiento_reducido_no_acerca() -> void:
	assert_float(EncuadreCamara.zoom_seguir(true)).is_equal(1.0)
	assert_float(EncuadreCamara.zoom_seguir(false)).is_greater(1.0)


func test_sin_zoom_el_tablero_cabe_y_queda_centrado() -> void:
	for punto: Vector2 in [TABLERO.position, TABLERO.end, TABLERO.get_center()]:
		assert_that(EncuadreCamara.seguir(punto, TABLERO, PANTALLA, 1.0)).is_equal(TABLERO.get_center())


func test_con_zoom_sigue_el_punto_por_dentro() -> void:
	var zoom := 3.0
	var punto := TABLERO.get_center() + Vector2(50, -40)
	assert_that(EncuadreCamara.seguir(punto, TABLERO, PANTALLA, zoom)).is_equal(punto)


func test_con_zoom_no_muestra_fuera_del_tablero() -> void:
	for zoom: float in [1.8, 3.0]:
		var medio := PANTALLA / zoom / 2.0
		for punto: Vector2 in [TABLERO.position, TABLERO.end, Vector2(TABLERO.position.x, TABLERO.end.y)]:
			var centro := EncuadreCamara.seguir(punto, TABLERO, PANTALLA, zoom)
			var visto := Rect2(centro - medio, medio * 2.0)
			if visto.size.y <= TABLERO.size.y:
				assert_bool(visto.position.y >= TABLERO.position.y - 0.01 and visto.end.y <= TABLERO.end.y + 0.01) \
						.override_failure_message("zoom %s en %s se sale" % [zoom, punto]).is_true()
			if visto.size.x <= TABLERO.size.x:
				assert_bool(visto.position.x >= TABLERO.position.x - 0.01 and visto.end.x <= TABLERO.end.x + 0.01).is_true()


func test_peso_no_depende_de_los_fps() -> void:
	assert_float(EncuadreCamara.peso(6.0, 0.0)).is_equal(0.0)
	var un_paso := EncuadreCamara.peso(6.0, 1.0 / 30.0)
	var medio_paso := EncuadreCamara.peso(6.0, 1.0 / 60.0)
	assert_float(1.0 - pow(1.0 - medio_paso, 2)).is_equal_approx(un_paso, 0.0001)
	assert_float(EncuadreCamara.peso(6.0, 10.0)).is_equal_approx(1.0, 0.0001)
