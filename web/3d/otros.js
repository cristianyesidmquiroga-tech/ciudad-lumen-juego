import * as THREE from "./three.js";
import { crearVehiculo } from "./vehiculos.js";
import { puntoCasilla, CASILLAS, enCalle } from "./ciudad.js";
import { piloto } from "./personas.js";
import { TIPO_DE_FICHA } from "./sala-espera.js";

// Los demás jugadores manejan solos por la calle hasta la casilla que dice la foto, cada uno en su carril.
// Nunca atraviesan al jugador: si lo tienen adelante se corren al otro lado de la calle y, si no caben, frenan.
const VELOCIDAD = 9;
const SALTO = 24;
const RIVALES = ["hipercarro", "moto", "deportivo", "carro"];
const ANCHO_PASO = 1.5, MIRA = 4.5, FRENA = 2.2, RADIO = 1.05, MAX_DESVIO = 2.6;

function carril(j) {
  return j % 2 ? 1.25 : -1.25;
}

// sobreCalle: el punto donde para cada rival. Del tercero en adelante paran una cuadra corta más atrás,
// así dos en el mismo carril no quedan uno encima del otro.
function sobreCalle(i, j) {
  const { punto, fuera, dir } = puntoCasilla(i);
  return punto.clone().addScaledVector(fuera, -carril(j)).addScaledVector(dir, j >= 2 ? -2 : 0);
}

export function crearOtros(escena) {
  const autos = new Map();
  // tipos: el vehículo que cada máquina tomó a pie, por su puesto en la sala.
  let tipos = new Map();

  function quitar(j) {
    escena.remove(autos.get(j).v.grupo);
    autos.delete(j);
  }

  // actualizar crea o mueve el vehículo de cada rival; un salto largo (carta o Comisaría) es directo.
  function actualizar(foto) {
    foto.jugadores.forEach((jug, j) => {
      if (j === foto.yo) return;
      if (jug.quebrado) return autos.has(j) && quitar(j);
      if (!autos.has(j)) {
        // El vehículo sale de lo que tomó a pie (contra máquinas) o de su ficha (entre varias personas).
        const v = crearVehiculo(tipos.get(jug.puesto) ?? TIPO_DE_FICHA[jug.ficha] ?? RIVALES[j % RIVALES.length], jug.color);
        v.colocar(sobreCalle(jug.posicion, j), puntoCasilla(jug.posicion).dir);
        piloto(v, jug.color, (jug.puesto ?? j) + 1);
        escena.add(v.grupo);
        autos.set(j, { v, casilla: jug.posicion, cola: [], color: jug.color, nombre: jug.nombre, base: v.grupo.position.clone(), desvio: 0 });
        return;
      }
      const a = autos.get(j);
      if (a.casilla === jug.posicion) return;
      const adelante = (jug.posicion - a.casilla + CASILLAS) % CASILLAS;
      if (adelante > SALTO) {
        a.cola = [];
        a.v.colocar(sobreCalle(jug.posicion, j), puntoCasilla(jug.posicion).dir);
        a.base.copy(a.v.grupo.position);
        a.desvio = 0;
      } else {
        for (let k = 1; k <= adelante; k++) a.cola.push(sobreCalle((a.casilla + k) % CASILLAS, j));
      }
      a.casilla = jug.posicion;
    });
  }

  const hacia = new THREE.Vector3(), lado = new THREE.Vector3();
  // mover avanza a cada rival por su camino (base) y lo corre de lado (desvio) para esquivar al jugador,
  // que está en yo = { x, z }. Si al correrse se saldría de la calle, frena y espera detrás.
  function mover(dt, yo = null) {
    for (const a of autos.values()) {
      const { v, cola } = a;
      if (!cola.length && Math.abs(a.desvio) < .01) continue;
      if (cola.length) hacia.subVectors(cola[0], a.base).setY(0);
      else hacia.set(-Math.sin(v.rumbo), 0, -Math.cos(v.rumbo));
      const falta = hacia.length();
      hacia.normalize();
      lado.set(-hacia.z, 0, hacia.x);
      let quiere = 0, rapidez = 1;
      if (yo && cola.length) {
        const rx = yo.x - a.base.x, rz = yo.z - a.base.z, frente = rx * hacia.x + rz * hacia.z, costado = rx * lado.x + rz * lado.z;
        if (frente > -1 && frente < MIRA && Math.abs(costado) < ANCHO_PASO) {
          // Dos salidas: pasar por un lado o por el otro del jugador. Gana la más corta que quepa en la calle.
          const cabe = (d) => Math.abs(d) <= MAX_DESVIO && enCalle(a.base.x + lado.x * d, a.base.z + lado.z * d)
            && enCalle(a.base.x + hacia.x * 1.5 + lado.x * d, a.base.z + hacia.z * 1.5 + lado.z * d);
          const salida = [costado - ANCHO_PASO, costado + ANCHO_PASO].filter(cabe).sort((p, q) => Math.abs(p) - Math.abs(q))[0];
          if (salida !== undefined) quiere = salida;
          else if (frente > 0) {
            const r = (frente - FRENA) / 1.5;
            rapidez = r < .05 ? 0 : Math.min(1, r);
          }
        }
      }
      // Si lleva 5 s parado detrás del jugador, salta a su casilla para no quedarse trabado.
      a.espera = rapidez === 0 ? (a.espera ?? 0) + dt : 0;
      if (a.espera > 5) { a.base.copy(cola.at(-1)); cola.length = 0; a.espera = 0; quiere = 0; a.desvio = 0; }
      a.desvio += (quiere - a.desvio) * Math.min(1, 4 * dt);
      const paso = VELOCIDAD * rapidez * dt;
      if (cola.length) {
        if (falta <= paso) a.base.copy(cola.shift());
        else a.base.addScaledVector(hacia, paso);
        if (paso > 0) {
          v.rodar(dt, paso);
          v.rumbo = Math.atan2(-hacia.x, -hacia.z);
        }
      }
      v.grupo.position.copy(a.base).addScaledVector(lado, a.desvio);
      v.grupo.rotation.y = v.rumbo;
    }
  }

  // ocupa dice si en (x, z) hay un rival: el jugador choca con ellos en vez de atravesarlos.
  const ocupa = (x, z) => [...autos.values()].some(({ v }) => Math.hypot(v.grupo.position.x - x, v.grupo.position.z - z) < RADIO);

  // posiciones da dónde va cada rival, para el mapa.
  const posiciones = () => [...autos.values()].map(({ v, color, nombre, cola }) => ({ x: v.grupo.position.x, z: v.grupo.position.z, rumbo: v.rumbo, color, nombre, moviendo: cola.length > 0 }));

  return { actualizar, mover, posiciones, ocupa, asignar: (porPuesto) => { tipos = porPuesto; } };
}
