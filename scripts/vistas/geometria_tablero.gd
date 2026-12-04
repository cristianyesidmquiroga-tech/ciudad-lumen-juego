class_name GeometriaTablero
extends RefCounted
## Dónde cae cada casilla en un anillo de 10 x 10 celdas; Salida abajo a la derecha.

const NUM_CASILLAS := 36
const POR_LADO := 9
const LADO_CELDAS := POR_LADO + 1


@warning_ignore("integer_division")
static func celda(indice: int) -> Vector2i:
	var i := posmod(indice, NUM_CASILLAS)
	var paso := i % POR_LADO
	match i / POR_LADO:
		0:
			return Vector2i(POR_LADO - paso, POR_LADO)
		1:
			return Vector2i(0, POR_LADO - paso)
		2:
			return Vector2i(paso, 0)
		_:
			return Vector2i(POR_LADO, paso)


static func centro(indice: int, tam_celda: float) -> Vector2:
	return (Vector2(celda(indice)) + Vector2(0.5, 0.5)) * tam_celda
