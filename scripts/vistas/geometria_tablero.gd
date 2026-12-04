class_name GeometriaTablero
extends RefCounted
## Dónde cae cada casilla en un anillo cuadrado; Salida abajo a la derecha. El tamaño sale de la foto.


@warning_ignore("integer_division")
static func por_lado(num_casillas: int) -> int:
	return num_casillas / 4


static func lado_celdas(num_casillas: int) -> int:
	return por_lado(num_casillas) + 1


static func valido(num_casillas: int) -> bool:
	return num_casillas >= 8 and num_casillas % 4 == 0


@warning_ignore("integer_division")
static func celda(indice: int, num_casillas: int) -> Vector2i:
	if not valido(num_casillas):
		return Vector2i.ZERO
	var lado := por_lado(num_casillas)
	var i := posmod(indice, num_casillas)
	var paso := i % lado
	match i / lado:
		0:
			return Vector2i(lado - paso, lado)
		1:
			return Vector2i(0, lado - paso)
		2:
			return Vector2i(paso, 0)
		_:
			return Vector2i(lado, paso)


static func centro(indice: int, num_casillas: int, tam_celda: float) -> Vector2:
	return (Vector2(celda(indice, num_casillas)) + Vector2(0.5, 0.5)) * tam_celda
