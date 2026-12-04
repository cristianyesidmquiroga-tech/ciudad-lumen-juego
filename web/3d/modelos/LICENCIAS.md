# Licencias de los modelos 3D

Bajados el 2026-12-04 de [vinish.dev](https://vinish.dev/free-3d-models/). Van con licencia **Creative Commons Atribución 4.0** ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)): se pueden usar en un producto comercial siempre que se dé el crédito. Son diseños propios del autor, sin marcas ni logos.

| Archivo | Crédito | Bytes |
|---|---|---|
| `hipercarro.glb` | "Hypercar" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 4.039.504 |
| `deportivo.glb` | "GT Race Supercar" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 3.970.140 |
| `formula.glb` | "Formula Racer" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 1.104.328 |
| `moto.glb` | "Sport Motorcycle" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 | 3.603.788 |

Cambios hechos en el juego, sin tocar los archivos: la pintura principal toma el color de cada jugador, los espejos muestran lo que hay detrás, la pantalla del volante (fórmula) y del tablero (moto) marcan la velocidad, y a la moto se le esconde el gato lateral mientras rueda.

El cargador `vendor/addons/` es de Three.js 0.187.0 (MIT, ver `vendor/LICENSE-three.txt`). Solo se cambió la línea `from 'three'` por la ruta a `three.js`, porque la CSP publicada no deja usar importmap.
