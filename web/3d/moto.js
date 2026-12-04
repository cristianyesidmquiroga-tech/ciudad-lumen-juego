import * as THREE from "./three.js";
import { material as M, perfil, curva, caja, tubo, tuboCurvo } from "./piezas.js";
import { ruedaMoto } from "./moto-ruedas.js";
import { crearMotor } from "./moto-motor.js";

// Moto de carreras completa, hecha pieza por pieza y sin marcas: chasis, dirección que gira de verdad, ruedas,
// motor, carenado, tanque, sillín, cola, luces, tablero y espejos. En metros; u hacia adelante y el frente mira a -Z.
const P = (u, v, x = 0) => [x, v, -u];
const RADIO = 0.31;
const PIVOTE = [0.5, 0.98];
const INCLINACION = Math.atan2(0.2, 0.67);
const LARGO_TIJERA = Math.hypot(0.2, 0.67);
const negro = new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.6 });
const cuero = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.85 });

function manubrios(g) {
  for (const lado of [-1, 1]) {
    g.add(tubo([lado * 0.1, -0.05, 0], [lado * 0.31, -0.08, 0.08], 0.014, negro));
    const puno = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.1, 6, 14), M.goma);
    puno.rotation.z = Math.PI / 2;
    puno.position.set(lado * 0.3, -0.085, 0.085);
    puno.rotation.y = -lado * 0.2;
    g.add(puno, caja(0.02, 0.02, 0.02, M.metal, [lado * 0.37, -0.09, 0.1]));
    g.add(tuboCurvo([[lado * 0.22, -0.06, 0.02], [lado * 0.32, -0.07, -0.02], [lado * 0.4, -0.08, -0.01]], 0.007, M.metal));
    g.add(caja(0.05, 0.045, 0.05, negro, [lado * 0.21, -0.08, 0.07]));
  }
  const deposito = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.045, 16), new THREE.MeshPhysicalMaterial({ color: 0xd9a441, transparent: true, opacity: 0.7 }));
  deposito.position.set(0.18, 0.0, 0.0);
  g.add(deposito, caja(0.045, 0.012, 0.045, negro, [0.18, 0.028, 0]));
  g.add(tuboCurvo([[0.2, -0.08, 0.05], [0.14, -0.2, -0.05], [0.06, -0.4, -0.02]], 0.006, negro));
  g.add(tuboCurvo([[-0.23, -0.07, 0.03], [-0.14, -0.22, -0.05], [-0.05, -0.45, 0.04]], 0.006, negro));
}

// direccion: tijera, barras, ruedas delantera y guardabarros sobre el eje inclinado; dentro, "giro" es lo que dobla.
function direccion(color) {
  const eje = new THREE.Group();
  eje.position.set(...P(...PIVOTE));
  eje.rotation.x = INCLINACION;
  const giro = new THREE.Group();
  eje.add(giro);
  giro.add(caja(0.3, 0.03, 0.12, M.metal, [0, 0.02, 0]), caja(0.28, 0.035, 0.1, M.metal, [0, -0.13, 0]));
  giro.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 6), M.metal).translateY(0.045));
  for (const lado of [-1, 1]) {
    giro.add(tubo([lado * 0.1, 0.05, 0], [lado * 0.1, -0.36, 0], 0.03, M.oro));
    giro.add(tubo([lado * 0.1, -0.36, 0], [lado * 0.1, -LARGO_TIJERA, 0], 0.022, M.titanio));
    giro.add(caja(0.035, 0.11, 0.06, M.pinza, [lado * 0.1, -LARGO_TIJERA + 0.12, -0.05]));
    giro.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 6), M.oro).translateX(lado * 0.1).translateY(0.065));
  }
  const delantera = ruedaMoto({ radio: RADIO, ancho: 0.12, discos: [-1, 1] });
  delantera.soporte.position.y = -LARGO_TIJERA;
  delantera.soporte.rotation.x = -INCLINACION;
  const guardabarros = perfil(curva([[0.02, 0.36], [0.2, 0.36], [0.3, 0.3], [0.28, 0.27], [0.15, 0.33], [0.0, 0.32]], 16), 0.14, M.pintura(color), { bisel: 0.02 });
  guardabarros.position.set(0, 0.015, 0);
  delantera.soporte.add(guardabarros);
  giro.add(delantera.soporte);
  manubrios(giro);
  return { eje, giro, rueda: delantera };
}

function carroceria(g, pintura) {
  const blanco = M.blanco;
  g.add(perfil(curva([[-0.24, 0.9], [-0.05, 1.01], [0.18, 1.05], [0.4, 0.99], [0.38, 0.88], [0.0, 0.84]], 24), 0.36, pintura, { bisel: 0.09 }));
  g.add(perfil([[-0.56, 0.9], [-0.26, 0.88], [-0.22, 0.95], [-0.52, 0.99]], 0.26, cuero, { bisel: 0.03 }));
  g.add(perfil(curva([[-0.25, 0.86], [-0.55, 0.93], [-0.92, 1.07], [-0.99, 1.05], [-0.86, 0.93], [-0.45, 0.8]], 24), 0.22, pintura, { bisel: 0.05 }));
  g.add(perfil([[-0.6, 0.97], [-0.9, 1.06], [-0.92, 1.03], [-0.6, 0.94]], 0.225, blanco, { bisel: 0.005 }));
  g.add(caja(0.14, 0.02, 0.012, M.luzRoja, P(-0.985, 1.04)));
  g.add(perfil(curva([[0.56, 0.82], [0.63, 1.02], [0.74, 1.06], [0.9, 0.97], [0.99, 0.83], [0.9, 0.74], [0.66, 0.74]], 24), 0.34, pintura, { bisel: 0.05 }));
  for (const lado of [-1, 1]) {
    g.add(caja(0.1, 0.02, 0.03, M.luzBlanca, P(0.95, 0.89, lado * 0.08), [0.3, lado * 0.3, 0]));
    g.add(perfil(curva([[0.32, 0.9], [0.62, 0.97], [0.93, 0.86], [0.9, 0.6], [0.68, 0.5], [0.48, 0.6]], 24), 0.07, pintura, { x: lado * 0.18, bisel: 0.03 }));
    for (let k = 0; k < 3; k++) g.add(caja(0.012, 0.022, 0.12, negro, P(0.66 - k * 0.04, 0.6 + k * 0.045, lado * 0.238), [0.5, 0, 0]));
    g.add(perfil([[0.4, 0.86], [0.66, 0.86], [0.72, 0.82], [0.44, 0.82]], 0.065, blanco, { x: lado * 0.207, bisel: 0.005 }));
    g.add(caja(0.03, 0.02, 0.04, new THREE.MeshStandardMaterial({ color: 0xffa31a, emissive: 0xff8a00, emissiveIntensity: 1 }), P(0.82, 0.86, lado * 0.23)));
  }
  g.add(caja(0.16, 0.06, 0.03, negro, P(0.96, 0.77)));
  g.add(perfil(curva([[0.5, 0.42], [0.75, 0.46], [0.62, 0.3], [0.0, 0.27], [-0.1, 0.36]], 20), 0.3, negro, { bisel: 0.03 }));
  g.add(perfil(curva([[0.62, 1.03], [0.76, 1.06], [0.7, 1.15], [0.6, 1.22], [0.57, 1.18]], 16), 0.3, M.vidrio, { bisel: 0.01 }));
  g.add(perfil([[0.53, 1.0], [0.62, 1.1], [0.66, 1.08], [0.58, 0.98]], 0.42, M.carbono, { bisel: 0.02 }));
  g.add(caja(0.21, 0.11, 0.05, M.carbono, P(0.6, 1.13), [-0.75, 0, 0]));
}

function chasis(g) {
  for (const lado of [-1, 1]) {
    g.add(tuboCurvo([P(0.48, 0.94, lado * 0.06), P(0.3, 0.86, lado * 0.16), P(0.02, 0.74, lado * 0.18), P(-0.15, 0.56, lado * 0.15)], 0.024, M.metal));
    g.add(tubo(P(-0.16, 0.82, lado * 0.09), P(-0.72, 0.96, lado * 0.07), 0.012, M.rin));
  }
  const cabezal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 16), M.metal);
  cabezal.position.set(...P(0.46, 0.9));
  cabezal.rotation.x = INCLINACION;
  g.add(cabezal);
}

function espejos(g, pintura) {
  const lista = [];
  for (const lado of [-1, 1]) {
    g.add(tubo(P(0.62, 1.05, lado * 0.21), P(0.6, 1.15, lado * 0.33), 0.009, negro));
    const casco = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), pintura);
    casco.scale.set(0.085, 0.045, 0.025);
    casco.position.set(...P(0.61, 1.16, lado * 0.36));
    g.add(casco);
    lista.push({ lado, posicion: P(0.582, 1.16, lado * 0.36), ancho: 0.15, alto: 0.075 });
  }
  return lista;
}

export function crearMoto(color) {
  const g = new THREE.Group();
  const pintura = M.pintura(color);
  chasis(g);
  g.add(crearMotor());
  carroceria(g, pintura);
  const frente = direccion(color);
  g.add(frente.eje);
  const trasera = ruedaMoto({ radio: RADIO, ancho: 0.19, discos: [1], corona: true });
  trasera.soporte.position.set(...P(-0.72, RADIO));
  g.add(trasera.soporte, caja(0.03, 0.08, 0.06, M.pinza, P(-0.62, 0.4, 0.13)));
  return {
    grupo: g, ojo: new THREE.Vector3(...P(-0.1, 1.42)), mirada: -0.2, volante: frente.giro,
    ruedas: [frente.rueda, trasera], espejos: espejos(g, pintura),
    pantalla: { posicion: P(0.578, 1.149), giro: -0.75, ancho: 0.18, alto: 0.09 },
  };
}
