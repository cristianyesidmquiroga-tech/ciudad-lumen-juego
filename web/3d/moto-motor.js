import * as THREE from "./three.js";
import { material as M, perfil, curva, caja, tubo, tuboCurvo } from "./piezas.js";
import { pinon } from "./moto-ruedas.js";

// Motor de cuatro cilindros en línea con todo lo que se le ve: cárter, cilindros con aletas, culata con bobinas,
// tapas de clutch y alternador, filtro, radiador con mangueras, cuatro múltiples de escape, silenciador,
// cadena con piñón, amortiguador con resorte, basculante, posapiés y palancas. En metros; u hacia adelante.
const P = (u, v, x = 0) => [x, v, -u];
const bloque = new THREE.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.7, roughness: 0.42 });
const pulido = new THREE.MeshStandardMaterial({ color: 0xd7dade, metalness: 1, roughness: 0.18 });
const negro = new THREE.MeshStandardMaterial({ color: 0x0f1012, roughness: 0.6 });
const manguera = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.8 });

function rejilla() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#2b2f33";
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#0b0c0d";
  for (let k = 0; k < 64; k += 4) g.fillRect(k, 0, 2, 64);
  for (let k = 0; k < 64; k += 8) g.fillRect(0, k, 64, 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function tapa(radio, x, u, v, mat) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio * 1.04, 0.04, 32), mat);
  t.rotation.z = Math.PI / 2;
  t.position.set(...P(u, v, x));
  const g = new THREE.Group();
  g.add(t);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const perno = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 6), pulido);
    perno.rotation.z = Math.PI / 2;
    perno.position.set(x + Math.sign(x) * 0.022, v + Math.sin(a) * radio * 0.85, -u + Math.cos(a) * radio * 0.85);
    g.add(perno);
  }
  return g;
}

function cilindros() {
  const g = new THREE.Group();
  g.add(caja(0.34, 0.2, 0.2, bloque, [0, 0.1, 0]));
  for (let k = 0; k < 6; k++) g.add(caja(0.38, 0.012, 0.24, bloque, [0, 0.03 + k * 0.03, 0]));
  g.add(caja(0.36, 0.08, 0.22, bloque, [0, 0.24, 0]));
  g.add(caja(0.34, 0.05, 0.19, pulido, [0, 0.3, 0]));
  for (let k = 0; k < 4; k++) {
    const x = -0.12 + k * 0.08;
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 12), negro).translateX(x).translateY(0.35));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12), new THREE.MeshStandardMaterial({ color: 0xc8202a })).translateX(x).translateY(0.38));
  }
  g.position.set(...P(0.18, 0.52));
  g.rotation.x = -0.5;
  return g;
}

function escape(g) {
  for (const x of [-0.12, -0.04, 0.04, 0.12]) {
    g.add(tuboCurvo([P(0.4, 0.66, x), P(0.52, 0.55, x * 1.1), P(0.5, 0.35, x * 0.9), P(0.35, 0.22, x * 0.5), P(0.12, 0.2, x * 0.2)], 0.022, M.titanio));
  }
  g.add(tuboCurvo([P(0.12, 0.2, 0), P(-0.15, 0.22, 0.06), P(-0.4, 0.38, 0.16), P(-0.55, 0.52, 0.19)], 0.032, M.titanio));
  const silenciador = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.36, 6), M.titanio);
  silenciador.position.set(...P(-0.68, 0.6, 0.2));
  silenciador.rotation.x = Math.PI / 2 - 0.55;
  g.add(silenciador);
  const punta = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 6), M.carbono);
  punta.position.set(...P(-0.84, 0.7, 0.2));
  punta.rotation.x = Math.PI / 2 - 0.55;
  g.add(punta);
}

function radiador(g) {
  const panal = new THREE.MeshStandardMaterial({ map: rejilla(), metalness: 0.5, roughness: 0.6 });
  g.add(caja(0.42, 0.3, 0.05, panal, P(0.5, 0.62), [0.25, 0, 0]));
  g.add(tuboCurvo([P(0.47, 0.76, 0.18), P(0.38, 0.72, 0.17), P(0.28, 0.68, 0.12)], 0.016, manguera));
  g.add(tuboCurvo([P(0.47, 0.48, -0.18), P(0.38, 0.4, -0.17), P(0.25, 0.36, -0.15)], 0.016, manguera));
}

// resorte: la espiral del amortiguador como un tubo que sube dando vueltas.
function resorte(desde, hasta, radio, vueltas, mat) {
  const a = new THREE.Vector3(...desde), b = new THREE.Vector3(...hasta);
  const eje = b.clone().sub(a), largo = eje.length();
  const puntos = [];
  for (let k = 0; k <= vueltas * 16; k++) {
    const t = k / (vueltas * 16), ang = t * vueltas * Math.PI * 2;
    puntos.push(new THREE.Vector3(Math.cos(ang) * radio, t * largo, Math.sin(ang) * radio));
  }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), vueltas * 16, 0.006, 6), mat);
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), eje.normalize());
  return m;
}

function trasera(g) {
  for (const x of [-0.13, 0.13]) g.add(perfil([[-0.12, 0.56], [-0.72, 0.36], [-0.76, 0.29], [-0.7, 0.25], [-0.12, 0.42]], 0.05, M.metal, { x, bisel: 0.015 }));
  g.add(perfil([[-0.2, 0.56], [-0.55, 0.48], [-0.6, 0.42], [-0.25, 0.48]], 0.04, M.metal, { x: 0.13, bisel: 0.01 }));
  for (const x of [-0.13, 0.13]) g.add(caja(0.05, 0.035, 0.06, pulido, P(-0.72, 0.31, x)));
  g.add(tubo(P(-0.22, 0.78), P(-0.3, 0.44), 0.022, M.oro));
  g.add(resorte(P(-0.235, 0.72), P(-0.29, 0.47), 0.042, 9, new THREE.MeshStandardMaterial({ color: 0xc8202a, metalness: 0.4, roughness: 0.35 })));
  g.add(tubo(P(-0.2, 0.8, 0.05), P(-0.15, 0.86, 0.09), 0.02, M.oro));
  const corona = pinon(0.04, 15);
  corona.position.set(...P(-0.05, 0.4, -0.145));
  g.add(corona);
  for (const [v0, v1] of [[0.44, 0.41], [0.36, 0.21]]) g.add(tubo(P(-0.05, v0, -0.15), P(-0.72, v1, -0.15), 0.008, M.rin));
  g.add(caja(0.02, 0.1, 0.12, negro, P(-0.05, 0.42, -0.165)));
  for (const lado of [-1, 1]) {
    const pie = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.07, 4, 10), pulido);
    pie.rotation.z = Math.PI / 2;
    pie.position.set(...P(-0.32, 0.47, lado * 0.23));
    g.add(pie, caja(0.012, 0.16, 0.09, M.metal, P(-0.32, 0.53, lado * 0.19)));
    g.add(tubo(P(-0.3, 0.45, lado * 0.21), P(-0.12, 0.42, lado * 0.22), 0.007, M.metal));
  }
}

// crearMotor devuelve todo el conjunto mecánico de la moto, fijo al chasis.
export function crearMotor() {
  const g = new THREE.Group();
  g.add(perfil(curva([[-0.18, 0.32], [0.3, 0.26], [0.42, 0.38], [0.36, 0.52], [0.0, 0.6], [-0.2, 0.5]], 20), 0.34, bloque, { bisel: 0.04 }));
  g.add(cilindros());
  g.add(tapa(0.085, 0.19, -0.02, 0.42, bloque), tapa(0.07, -0.19, 0.12, 0.45, bloque));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0x1f4fb0, roughness: 0.4 })).translateZ(-0.38).translateY(0.3));
  g.add(caja(0.26, 0.06, 0.3, bloque, P(0.12, 0.26)));
  radiador(g);
  escape(g);
  trasera(g);
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return g;
}
