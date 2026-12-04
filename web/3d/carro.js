import * as THREE from "./three.js";
import { material as M, perfil, curva, caja, tubo, tuboCurvo, rueda } from "./piezas.js";

// Carro de fórmula genérico, sin marcas, con proporciones de uno de verdad: 5,2 m de largo y bajo.
// u es el eje hacia adelante (el modelo mira a -Z) y v hacia arriba, en metros.
const CASCO = curva([
  [0.9, 0.12], [1.2, 0.2], [1.2, 0.47], [0.55, 0.58], [0.2, 0.61], [-0.25, 0.61],
  [-0.42, 0.9], [-0.75, 0.97], [-1.2, 0.78], [-1.8, 0.55], [-2.2, 0.38], [-2.26, 0.18], [-1.6, 0.1], [0.6, 0.1],
]);
// La nariz es más angosta que la cabina, como en los de verdad.
const NARIZ = curva([[0.95, 0.14], [2.6, 0.12], [2.64, 0.18], [1.9, 0.33], [1.15, 0.46], [0.95, 0.46]], 30);
const PONTON = curva([[0.5, 0.12], [0.56, 0.3], [0.46, 0.5], [-0.1, 0.52], [-0.9, 0.42], [-1.5, 0.26], [-1.55, 0.12]], 30);
const BOCA = [[0.5, 0.3], [0.57, 0.32], [0.49, 0.48], [0.43, 0.46]];
const ALETA = curva([[-0.8, 0.92], [-1.4, 0.82], [-2.0, 0.6], [-2.0, 0.5], [-1.2, 0.7], [-0.8, 0.85]], 20);

function alaDelantera(g, pintura) {
  g.add(caja(1.9, 0.03, 0.34, M.negroBrillo, [0, 0.07, -2.42], [0.05, 0, 0]));
  g.add(caja(1.7, 0.025, 0.22, pintura, [0, 0.13, -2.33], [-0.25, 0, 0]));
  g.add(caja(1.45, 0.022, 0.15, M.blanco, [0, 0.19, -2.25], [-0.45, 0, 0]));
  for (const x of [-0.96, 0.96]) g.add(perfil([[2.25, 0.05], [2.62, 0.05], [2.58, 0.28], [2.25, 0.3]], 0.03, pintura, { x, bisel: 0.01 }));
}

function alaTrasera(g, pintura) {
  g.add(caja(1.0, 0.035, 0.3, M.negroBrillo, [0, 0.86, 2.32], [0.1, 0, 0]));
  g.add(caja(0.98, 0.025, 0.17, pintura, [0, 0.97, 2.2], [0.4, 0, 0]));
  g.add(caja(0.9, 0.025, 0.16, M.negroBrillo, [0, 0.46, 2.3], [0.2, 0, 0]));
  for (const x of [-0.52, 0.52]) g.add(perfil([[-2.5, 0.4], [-2.1, 0.5], [-2.05, 1.05], [-2.5, 1.07]], 0.03, pintura, { x, bisel: 0.01 }));
  g.add(caja(0.04, 0.42, 0.1, M.carbono, [0, 0.64, 2.27]));
}

function suspension(g, x, u, alto) {
  const lado = Math.sign(x);
  for (const dy of [-0.05, 0.07]) {
    g.add(tubo([lado * 0.27, alto + dy, -u + 0.2], [x * 0.92, alto + dy * 0.4, -u], 0.016, M.carbono));
    g.add(tubo([lado * 0.27, alto + dy, -u - 0.2], [x * 0.92, alto + dy * 0.4, -u], 0.016, M.carbono));
  }
  g.add(tubo([lado * 0.27, alto + 0.12, -u], [x * 0.92, alto - 0.04, -u], 0.012, M.metal));
}

// halo: el aro que protege la cabeza, con su pilar al frente; desde la cabina se ve fino, como en la realidad.
function halo(g) {
  const aro = [];
  for (let k = 0; k <= 12; k++) {
    const a = Math.PI * (k / 12);
    aro.push([Math.cos(a) * 0.3, 0.83, -0.08 - Math.sin(a) * 0.42]);
  }
  g.add(tuboCurvo(aro, 0.022, M.titanio));
  g.add(tubo([0.3, 0.83, -0.08], [0.3, 0.6, 0.15], 0.022, M.titanio));
  g.add(tubo([-0.3, 0.83, -0.08], [-0.3, 0.6, 0.15], 0.022, M.titanio));
  g.add(tubo([0, 0.83, -0.5], [0, 0.6, -0.62], 0.024, M.titanio));
}

function volante() {
  const v = new THREE.Group();
  v.add(caja(0.28, 0.12, 0.035, M.carbono, [0, 0, 0]));
  for (const x of [-0.155, 0.155]) {
    const agarre = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.11, 4, 10), M.goma);
    agarre.position.set(x, -0.01, 0);
    v.add(agarre);
  }
  v.add(caja(0.11, 0.05, 0.008, M.pantalla, [0, 0.02, -0.022]));
  [0xffd23f, 0x2f9bff, 0xff4d4d, 0x3ddc84, 0xffffff, 0xff8a00].forEach((c, k) => {
    const boton = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 }));
    boton.rotation.x = Math.PI / 2;
    boton.position.set(k < 3 ? -0.095 : 0.095, 0.035 - (k % 3) * 0.035, -0.024);
    v.add(boton);
  });
  v.position.set(0, 0.67, -0.34);
  v.rotation.x = -0.4;
  return v;
}

export function crearCarro(color) {
  const g = new THREE.Group();
  const pintura = M.pintura(color);
  g.add(perfil(CASCO, 0.56, pintura, { bisel: 0.06 }));
  g.add(perfil(NARIZ, 0.34, pintura, { bisel: 0.07 }));
  g.add(perfil([[1.7, 0.31], [2.6, 0.13], [2.64, 0.18], [1.75, 0.36]], 0.2, M.blanco, { bisel: 0.02 }));
  g.add(perfil([[-0.42, 0.9], [-0.75, 0.97], [-0.9, 0.9], [-0.5, 0.82]], 0.3, M.negroBrillo, { bisel: 0.03 }));
  g.add(perfil(ALETA, 0.03, pintura, { bisel: 0.01 }));
  g.add(caja(0.08, 0.05, 0.12, new THREE.MeshStandardMaterial({ color: 0xffd23f }), [0, 1.0, 0.62]));
  g.add(perfil([[-0.05, 0.6], [-0.25, 0.6], [-0.25, 0.72], [-0.08, 0.7]], 0.46, M.carbono, { bisel: 0.03 }));
  for (const x of [-0.5, 0.5]) {
    g.add(perfil(PONTON, 0.36, pintura, { x, bisel: 0.04 }));
    g.add(perfil([[0.3, 0.5], [-0.8, 0.43], [-0.8, 0.46], [0.3, 0.53]], 0.36, M.negroBrillo, { x, bisel: 0.01 }));
    g.add(perfil(BOCA, 0.26, M.carbono, { x: x * 1.02, bisel: 0.02 }));
    g.add(tubo([x * 0.55, 0.62, -0.42], [x * 0.84, 0.72, -0.45], 0.01, M.carbono));
    g.add(caja(0.13, 0.055, 0.04, M.negroBrillo, [x * 0.92, 0.72, -0.46]));
    g.add(caja(0.1, 0.04, 0.005, M.metal, [x * 0.92, 0.72, -0.483]));
  }
  g.add(caja(1.5, 0.025, 3.2, M.carbono, [0, 0.05, 0.1]));
  for (const x of [-0.75, 0.75]) g.add(caja(0.02, 0.08, 1.8, M.carbono, [x, 0.08, 0.5]));
  g.add(caja(0.95, 0.2, 0.4, M.carbono, [0, 0.13, 2.0], [-0.3, 0, 0]));
  alaDelantera(g, pintura);
  alaTrasera(g, pintura);
  halo(g);
  const escape = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.2, 16), M.titanio);
  escape.rotation.x = Math.PI / 2 - 0.25;
  escape.position.set(0, 0.42, 2.15);
  g.add(escape, caja(0.14, 0.05, 0.02, M.luzRoja, [0, 0.3, 2.26]));
  const ruedas = [];
  for (const [x, u, r, ancho] of [[-0.8, 1.6, 0.36, 0.3], [0.8, 1.6, 0.36, 0.3], [-0.78, -1.62, 0.37, 0.4], [0.78, -1.62, 0.37, 0.4]]) {
    const w = rueda(r, ancho, 0xffd23f, { rayos: 10 });
    w.soporte.position.set(x, r, -u);
    g.add(w.soporte);
    suspension(g, x, u, r + 0.02);
    ruedas.push({ ...w, delantera: u > 0 });
  }
  const mando = volante();
  g.add(mando);
  return { grupo: g, ojo: new THREE.Vector3(0, 0.98, 0.06), volante: mando, ruedas };
}
