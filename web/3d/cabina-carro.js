import * as THREE from "./three.js";
import { material as M, perfil, caja, tubo } from "./piezas.js";
import { vidrio } from "./espejos.js";

// Interior de los carros realistas, en metros: tablero con pantalla viva, volante con levas y botones que gira,
// pilares del parabrisas, techo, retrovisor central y espejos laterales que reflejan lo de atrás.
const cuero = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.75 });
const costura = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: 0.6 });

function volante() {
  const v = new THREE.Group();
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 14, 48), cuero);
  v.add(aro);
  for (const a of [Math.PI / 2 - 0.06, Math.PI / 2 + 0.06]) {
    const marca = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.023, 8, 6, 0.06), costura);
    marca.rotation.z = a;
    v.add(marca);
  }
  for (const a of [0, Math.PI, -Math.PI / 2]) {
    const rayo = caja(0.16, 0.035, 0.02, M.carbono, [Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0]);
    rayo.rotation.z = a;
    v.add(rayo);
  }
  v.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 24), M.carbono).rotateX(Math.PI / 2));
  for (const lado of [-1, 1]) {
    v.add(caja(0.05, 0.11, 0.008, M.metal, [lado * 0.2, 0.02, 0.04]));
    [0xff3b3b, 0x2f9bff].forEach((c, k) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3 }));
      b.rotation.x = Math.PI / 2;
      b.position.set(lado * 0.1, 0.03 - k * 0.03, -0.02);
      v.add(b);
    });
  }
  return v;
}

function espejoLateral(retrovisor, lado, pintura, x, z) {
  const g = new THREE.Group();
  const casco = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), pintura);
  casco.scale.set(0.11, 0.065, 0.04);
  casco.position.z = -0.01;
  const cristal = vidrio(retrovisor.material, 0.19, 0.1, lado < 0 ? 0 : 0.5, lado < 0 ? 0.5 : 1);
  cristal.position.z = 0.04;
  g.add(casco, cristal, tubo([0, -0.02, 0], [-lado * 0.1, -0.06, -0.02], 0.012, M.carbono));
  g.position.set(lado * x, 0.98, z);
  g.rotation.y = lado * 0.32;
  return g;
}

// cabinaCarro: ojo es la cabeza del piloto; todo se arma alrededor para que el volante quede frente a él.
export function cabinaCarro({ retrovisor, pantalla, color, ojo, ancho = 0.96 }) {
  const g = new THREE.Group();
  const pintura = M.pintura(color);
  const [ox, oy, oz] = ojo;
  g.add(perfil([[0.35, 0.58], [0.75, 0.62], [0.95, 0.74], [0.66, 0.81], [0.42, 0.78]], 1.5, cuero, { bisel: 0.04 }).translateZ(oz));
  g.add(perfil([[0.44, 0.78], [0.62, 0.8], [0.6, 0.85], [0.47, 0.84]], 0.36, M.carbono, { x: ox, bisel: 0.02 }).translateZ(oz));
  const pantallita = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), pantalla.material);
  pantallita.position.set(ox, oy - 0.19, oz - 0.5);
  pantallita.rotation.x = -0.25;
  g.add(pantallita);
  for (const x of [-0.25, 0.25]) g.add(caja(0.12, 0.04, 0.02, M.negroBrillo, [x + 0.1, 0.74, oz - 0.66]));
  const mando = volante();
  mando.position.set(ox, oy - 0.27, oz - 0.36);
  mando.rotation.x = -0.35;
  g.add(mando);
  for (const lado of [-1, 1]) {
    g.add(tubo([lado * (ancho * 0.75), 0.78, oz - 0.9], [lado * (ancho * 0.66), oy + 0.26, oz - 0.25], 0.035, cuero));
    g.add(caja(0.06, 0.26, 1.2, cuero, [lado * ancho * 0.8, 0.66, oz - 0.05]));
    g.add(espejoLateral(retrovisor, lado, pintura, ancho, oz - 0.65));
  }
  g.add(caja(ancho * 1.4, 0.04, 0.9, new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.9 }), [0, oy + 0.28, oz + 0.2]));
  g.add(caja(0.22, 0.14, 0.7, cuero, [0, 0.62, oz - 0.05]));
  g.add(caja(0.25, 0.075, 0.035, M.carbono, [0, oy + 0.2, oz - 0.45]));
  const central = vidrio(retrovisor.material, 0.23, 0.065, 0, 1);
  central.position.set(0, oy + 0.2, oz - 0.43);
  g.add(central);
  return { grupo: g, volante: mando };
}
