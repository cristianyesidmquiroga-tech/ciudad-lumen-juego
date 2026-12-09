import * as THREE from "./three.js";
import { crearVehiculo } from "./vehiculos.js";
import { puntoCasilla, CASILLAS } from "./ciudad.js";

// Los demás jugadores manejan solos por la calle hasta la casilla que dice la foto, cada uno en su carril.
const VELOCIDAD = 9;
const SALTO = 24;
const RIVALES = ["hipercarro", "moto", "deportivo", "carro"];

function carril(j) {
  return j % 2 ? 1.2 : -1.2;
}

function sobreCalle(i, j) {
  const { punto, fuera } = puntoCasilla(i);
  return punto.clone().addScaledVector(fuera, -carril(j));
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
        const v = crearVehiculo(tipos.get(jug.puesto) ?? RIVALES[j % RIVALES.length], jug.color);
        v.colocar(sobreCalle(jug.posicion, j), puntoCasilla(jug.posicion).dir);
        escena.add(v.grupo);
        autos.set(j, { v, casilla: jug.posicion, cola: [], color: jug.color });
        return;
      }
      const a = autos.get(j);
      if (a.casilla === jug.posicion) return;
      const adelante = (jug.posicion - a.casilla + CASILLAS) % CASILLAS;
      if (adelante > SALTO) {
        a.cola = [];
        a.v.colocar(sobreCalle(jug.posicion, j), puntoCasilla(jug.posicion).dir);
      } else {
        for (let k = 1; k <= adelante; k++) a.cola.push(sobreCalle((a.casilla + k) % CASILLAS, j));
      }
      a.casilla = jug.posicion;
    });
  }

  const hacia = new THREE.Vector3();
  function mover(dt) {
    for (const { v, cola } of autos.values()) {
      if (!cola.length) continue;
      const pos = v.grupo.position;
      hacia.subVectors(cola[0], pos).setY(0);
      const paso = VELOCIDAD * dt;
      if (hacia.length() <= paso) {
        pos.copy(cola.shift());
      } else {
        pos.addScaledVector(hacia.normalize(), paso);
        v.rodar(dt, paso);
        v.rumbo = Math.atan2(-hacia.x, -hacia.z);
        v.grupo.rotation.y = v.rumbo;
      }
    }
  }

  // posiciones da dónde va cada rival, para el mapa.
  const posiciones = () => [...autos.values()].map(({ v, color }) => ({ x: v.grupo.position.x, z: v.grupo.position.z, color }));

  return { actualizar, mover, posiciones, asignar: (porPuesto) => { tipos = porPuesto; } };
}
