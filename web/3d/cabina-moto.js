import * as THREE from "./three.js";
import { material as M, perfil, caja, tubo, tuboCurvo } from "./piezas.js";
import { vidrio } from "./espejos.js";

// Lo que ve el piloto de la moto, pieza por pieza y en metros: tanque, carenado con parabrisas, tablero digital,
// manubrios con manetas, bomba de freno, botoneras, cables y mangueras, tijera con sus tapas y espejos que reflejan.
const ROJO = 0xc8202a;
const negro = new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.55 });
const ambar = new THREE.MeshPhysicalMaterial({ color: 0xd9a441, transparent: true, opacity: 0.65, roughness: 0.2 });

function hexagono(radio, alto, mat, pos) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, alto, 6), mat);
  m.position.set(...pos);
  return m;
}

function puno(lado) {
  const g = new THREE.Group();
  const agarre = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.1, 6, 14), M.goma);
  agarre.rotation.z = Math.PI / 2;
  g.add(agarre);
  for (let k = -4; k <= 4; k++) {
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.0235, 0.0025, 4, 16), negro);
    anillo.rotation.y = Math.PI / 2;
    anillo.position.x = k * 0.011;
    g.add(anillo);
  }
  g.add(hexagono(0.018, 0.03, M.metal, [lado * 0.075, 0, 0]).rotateZ(Math.PI / 2));
  g.position.set(lado * 0.3, -0.055, 0.075);
  g.rotation.y = -lado * 0.18;
  return g;
}

// manubrio gira con la dirección: tijera superior, tapas de la horquilla, manubrios, manetas, mandos y cables.
function manubrio(rojo) {
  const v = new THREE.Group();
  v.add(caja(0.3, 0.026, 0.13, M.metal, [0, 0.02, 0]));
  v.add(hexagono(0.024, 0.024, M.metal, [0, 0.045, 0.01]));
  for (const lado of [-1, 1]) {
    v.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 20), M.oro).translateX(lado * 0.1).translateY(0.05));
    v.add(hexagono(0.012, 0.02, M.metal, [lado * 0.1, 0.08, 0]));
    v.add(tubo([lado * 0.1, -0.01, 0], [lado * 0.32, -0.055, 0.075], 0.014, negro));
    v.add(puno(lado));
    v.add(tuboCurvo([[lado * 0.23, -0.035, -0.005], [lado * 0.31, -0.05, -0.03], [lado * 0.39, -0.06, -0.02]], 0.007, M.metal));
  }
  v.add(caja(0.05, 0.05, 0.055, negro, [0.22, -0.05, 0.06]));
  v.add(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.075, 14), negro).rotateZ(Math.PI / 2).translateY(-0.18).translateX(-0.015));
  const deposito = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 18), ambar);
  deposito.position.set(0.19, 0.03, -0.005);
  v.add(deposito, hexagono(0.024, 0.01, negro, [0.19, 0.057, -0.005]));
  v.add(caja(0.052, 0.046, 0.05, negro, [-0.22, -0.05, 0.06]));
  [[0xff3b3b, -0.205], [0xffd23f, -0.22], [0xf4f4f0, -0.235]].forEach(([c, x], k) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3 }));
    b.rotation.x = Math.PI / 2;
    b.position.set(x, -0.04 + (k % 2) * 0.014, 0.087);
    v.add(b);
  });
  v.add(tuboCurvo([[0.22, -0.07, 0.04], [0.16, -0.16, -0.06], [0.07, -0.33, -0.02]], 0.006, negro));
  v.add(tuboCurvo([[0.235, -0.07, 0.04], [0.18, -0.18, -0.04], [0.09, -0.35, 0.0]], 0.006, negro));
  v.add(tuboCurvo([[0.17, -0.02, -0.03], [0.2, -0.12, -0.18], [0.16, -0.45, -0.3]], 0.0075, negro));
  v.add(tuboCurvo([[-0.24, -0.04, 0.0], [-0.15, -0.2, -0.06], [-0.06, -0.42, 0.05]], 0.0065, negro));
  v.add(tuboCurvo([[-0.2, -0.07, 0.05], [-0.1, -0.12, -0.1], [0, -0.06, -0.2]], 0.009, negro));
  v.position.set(0, 1.06, -0.42);
  return v;
}

function espejo(retrovisor, lado, pintura) {
  const g = new THREE.Group();
  g.add(tubo([lado * 0.22, 1.1, -0.62], [lado * 0.34, 1.2, -0.58], 0.009, negro));
  const casco = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), pintura);
  casco.scale.set(0.085, 0.045, 0.025);
  casco.position.set(lado * 0.37, 1.21, -0.59);
  const cristal = vidrio(retrovisor.material, 0.15, 0.075, lado < 0 ? 0 : 0.5, lado < 0 ? 0.5 : 1);
  cristal.position.set(lado * 0.37, 1.21, -0.56);
  cristal.rotation.y = -lado * 0.12;
  g.add(casco, cristal);
  return g;
}

export function cabinaMoto({ retrovisor, pantalla }) {
  const g = new THREE.Group();
  const pintura = M.pintura(ROJO);
  g.add(perfil([[-0.3, 0.98], [-0.1, 1.1], [0.15, 1.15], [0.32, 1.09], [0.3, 0.97]], 0.36, pintura, { bisel: 0.09 }));
  g.add(perfil([[-0.32, 1.02], [-0.12, 1.11], [-0.04, 1.12], [-0.2, 1.0]], 0.24, M.goma, { bisel: 0.03 }));
  g.add(perfil([[0.52, 0.95], [0.56, 1.1], [0.64, 1.17], [0.8, 1.05], [0.92, 0.86], [0.7, 0.85], [0.55, 0.9]], 0.52, pintura, { bisel: 0.07 }));
  g.add(perfil([[0.53, 1.06], [0.6, 1.15], [0.64, 1.13], [0.57, 1.04]], 0.46, M.carbono, { bisel: 0.02 }));
  g.add(perfil([[0.58, 1.17], [0.74, 1.12], [0.64, 1.36], [0.52, 1.34]], 0.38, M.vidrio, { bisel: 0.02 }));
  const tablero = caja(0.22, 0.12, 0.05, M.carbono, [0, 1.2, -0.6], [-0.75, 0, 0]);
  const pantallita = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.09), pantalla.material);
  pantallita.position.set(0, 1.219, -0.58);
  pantallita.rotation.x = -0.75;
  g.add(tablero, pantallita);
  for (const [x, c] of [[-0.09, 0x3ddc84], [0.09, 0xff8a00]]) g.add(caja(0.012, 0.012, 0.01, new THREE.MeshBasicMaterial({ color: c }), [x, 1.17, -0.57], [-0.75, 0, 0]));
  for (const lado of [-1, 1]) g.add(espejo(retrovisor, lado, pintura));
  const mando = manubrio(ROJO);
  g.add(mando);
  return { grupo: g, volante: mando };
}
