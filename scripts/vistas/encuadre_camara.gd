class_name EncuadreCamara
extends RefCounted
## Dónde mira la cámara y cuánto se acerca. La vista la mueve; aquí solo se calcula.

const ZOOM_SEGUIR := 1.8


## Sin seguir a nadie la cámara queda quieta en el centro: la vista ya escala el tablero para que quepa.
static func general(pantalla: Vector2) -> Vector2:
	return pantalla / 2.0


static func zoom_seguir(movimiento_reducido: bool) -> float:
	return 1.0 if movimiento_reducido else ZOOM_SEGUIR


## Centro para mirar `punto` sin mostrar nada fuera del tablero; si el tablero cabe en un eje, lo centra.
static func seguir(punto: Vector2, tablero: Rect2, pantalla: Vector2, zoom: float) -> Vector2:
	var medio := pantalla / zoom / 2.0
	return Vector2(_dentro(punto.x, tablero.position.x, tablero.end.x, medio.x),
			_dentro(punto.y, tablero.position.y, tablero.end.y, medio.y))


## Cuánto acercarse al objetivo en un cuadro; igual a 30 o a 144 fps.
static func peso(velocidad: float, delta: float) -> float:
	return 1.0 - exp(-velocidad * delta)


static func _dentro(valor: float, desde: float, hasta: float, medio: float) -> float:
	if hasta - desde <= medio * 2.0:
		return (desde + hasta) / 2.0
	return clampf(valor, desde + medio, hasta - medio)
