import * as THREE from "./three.js";
import { material as M, perfil, curva, caja, tubo, tuboCurvo, rueda } from "./piezas.js";

// Moto de carreras genérica, sin marcas: unos 2 m de largo y carenado completo.
// u es el eje hacia adelante (el modelo mira a -Z) y v hacia arriba, en metros.
// Piezas separadas, como en una moto de verdad: carenado al frente, tanque, sillín y cola delgada, y abajo el motor y el chasis.
const CARENADO = curva([[0.2, 0.42], [0.55, 0.38], [0.76, 0.5], [0.88, 0.7], [0.82, 0.86], [0.62, 0.98], [0.4, 1.0], [0.25, 0.9], [0.18, 0.66]], 40);
const TANQUE = curva([[-0.32, 0.84], [-0.12, 0.99], [0.15, 1.04], [0.32, 0.98], [0.28, 0.84], [0.0, 0.8]], 30);
const COLA = curva([[-0.3, 0.86], [-0.55, 0.9], [-0.84, 1.04], [-0.95, 1.03], [-0.86, 0.94], [-0.5, 0.82], [-0.3, 0.8]], 30);
const MOTOR = [[-0.22, 0.38], [0.28, 0.36], [0.32, 0.62], [0.1, 0.8], [-0.24, 0.74]];
const PARABRISAS = curva([[0.38, 1.0], [0.63, 0.97], [0.52, 1.12], [0.36, 1.16]], 16);
const GUARDABARROS = curva([[0.56, 0.62], [0.78, 0.66], [0.94, 0.56], [0.9, 0.53], [0.74, 0.6], [0.58, 0.58]], 16);

function manubrio() {
  const v = new THREE.Group();
  for (const lado of [-1, 1]) {
    v.add(tubo([lado * 0.08, 0, 0], [lado * 0.29, -0.04, 0.05], 0.016, M.metal));
    const puno = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.09, 4, 10), M.goma);
    puno.rotation.z = Math.PI / 2 + lado * 0.15;
    puno.position.set(lado * 0.3, -0.045, 0.055);
    v.add(puno);
    v.add(caja(0.012, 0.01, 0.11, M.metal, [lado * 0.26, -0.015, -0.03], [0, lado * 0.35, 0]));
    v.add(caja(0.05, 0.03, 0.03, M.carbono, [lado * 0.2, -0.02, 0.03]));
  }
  v.add(caja(0.15, 0.08, 0.01, M.pantalla, [0, 0.07, -0.09], [-0.65, 0, 0]));
  v.add(caja(0.19, 0.11, 0.03, M.carbono, [0, 0.065, -0.075], [-0.65, 0, 0]));
  v.position.set(0, 0.97, -0.42);
  return v;
}

export function crearMoto(color) {
  const g = new THREE.Group();
  const pintura = M.pintura(color);
  g.add(perfil(CARENADO, 0.42, pintura, { bisel: 0.07 }));
  g.add(perfil(TANQUE, 0.34, pintura, { bisel: 0.08 }));
  g.add(perfil(COLA, 0.2, pintura, { bisel: 0.05 }));
  g.add(perfil(MOTOR, 0.3, M.carbono, { bisel: 0.03 }));
  g.add(perfil([[0.25, 0.48], [0.7, 0.44], [0.78, 0.54], [0.28, 0.58]], 0.44, M.blanco, { bisel: 0.02 }));
  g.add(perfil([[-0.52, 0.86], [-0.3, 0.84], [-0.3, 0.89], [-0.5, 0.92]], 0.24, M.goma, { bisel: 0.03 }));
  for (const x of [-0.13, 0.13]) g.add(tubo([x, 0.95, -0.45], [x * 1.1, 0.5, 0.22], 0.035, M.metal));
  g.add(perfil(PARABRISAS, 0.3, M.vidrio, { bisel: 0.02 }));
  g.add(perfil(GUARDABARROS, 0.14, pintura, { bisel: 0.02 }));
  for (const x of [-0.07, 0.07]) g.add(caja(0.06, 0.035, 0.02, M.luzBlanca, [x, 0.76, -0.87]));
  for (const x of [-0.2, 0.2]) {
    g.add(caja(0.012, 0.06, 0.18, M.negroBrillo, [x, 0.66, -0.4], [0.35, 0, 0]));
    g.add(caja(0.012, 0.06, 0.18, M.negroBrillo, [x, 0.6, -0.33], [0.35, 0, 0]));
  }
  for (const x of [-0.09, 0.09]) {
    g.add(tubo([x, 0.98, -0.5], [x, 0.55, -0.64], 0.032, M.oro));
    g.add(tubo([x, 0.55, -0.64], [x, 0.3, -0.73], 0.024, M.metal));
    g.add(caja(0.045, 0.06, 0.6, M.metal, [x * 1.25, 0.37, 0.43], [0.24, 0, 0]));
    g.add(tubo([x * 2.2, 0.48, 0.26], [x * 2.2, 0.48, 0.18], 0.012, M.metal));
  }
  g.add(caja(0.2, 0.05, 0.08, M.carbono, [0, 0.99, -0.5]));
  const resorte = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 12), M.pinza);
  resorte.position.set(0, 0.58, 0.28);
  resorte.rotation.x = -0.5;
  g.add(resorte);
  g.add(tuboCurvo([[0.13, 0.4, 0.05], [0.15, 0.42, 0.35], [0.14, 0.58, 0.6], [0.12, 0.76, 0.8]], 0.042, M.titanio));
  g.add(caja(0.05, 0.03, 0.04, M.luzRoja, [0, 0.99, 0.93]));
  const ruedas = [];
  for (const [u, disco] of [[0.73, 2], [-0.72, 1]]) {
    const w = rueda(0.3, 0.17, 0xf4f4f0, { rayos: 3, disco, pinza: true });
    w.soporte.position.set(0, 0.3, -u);
    g.add(w.soporte);
    ruedas.push({ ...w, delantera: u > 0 });
  }
  const mando = manubrio();
  g.add(mando);
  return { grupo: g, ojo: new THREE.Vector3(0, 1.3, 0.1), volante: mando, ruedas };
}
