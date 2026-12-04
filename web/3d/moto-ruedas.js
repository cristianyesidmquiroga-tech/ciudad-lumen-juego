import * as THREE from "./three.js";
import { material as M } from "./piezas.js";

// Ruedas de moto de verdad: llanta redonda con trillos, rin de cinco rayos en Y, discos perforados y piñón.
// En metros; el eje de giro es X.

let trillos = null;
// texturaTrillos dibuja las ranuras en diagonal de la banda de rodamiento; se comparte entre todas las llantas.
function texturaTrillos() {
  if (trillos) return trillos;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 32;
  const g = c.getContext("2d");
  g.fillStyle = "#1a1a1b";
  g.fillRect(0, 0, 128, 32);
  g.strokeStyle = "#060606";
  g.lineWidth = 3;
  for (let x = -32; x < 160; x += 16) {
    g.beginPath();
    g.moveTo(x, 9);
    g.lineTo(x + 12, 15);
    g.moveTo(x + 8, 23);
    g.lineTo(x + 20, 17);
    g.stroke();
  }
  trillos = new THREE.CanvasTexture(c);
  trillos.colorSpace = THREE.SRGBColorSpace;
  trillos.wrapS = trillos.wrapT = THREE.RepeatWrapping;
  trillos.repeat.set(18, 1);
  return trillos;
}

const goma = () => new THREE.MeshStandardMaterial({ map: texturaTrillos(), roughness: 0.9, metalness: 0 });

function sombra(m) {
  m.castShadow = m.receiveShadow = true;
  return m;
}

// discoPerforado: el anillo del freno con su fila de huecos y los botones que lo unen al centro.
export function discoPerforado(radio, interior, mat = M.metal) {
  const forma = new THREE.Shape().absarc(0, 0, radio, 0, Math.PI * 2);
  forma.holes.push(new THREE.Path().absarc(0, 0, interior, 0, Math.PI * 2, true));
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2, r = (radio + interior) / 2 + (k % 2 ? 0.012 : -0.012);
    forma.holes.push(new THREE.Path().absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0045, 0, Math.PI * 2, true));
  }
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.005, bevelEnabled: false, curveSegments: 24 });
  geo.rotateY(Math.PI / 2);
  const g = new THREE.Group();
  g.add(sombra(new THREE.Mesh(geo, mat)));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 10), M.oro);
    b.rotation.z = Math.PI / 2;
    b.position.set(0, Math.sin(a) * interior, Math.cos(a) * interior);
    g.add(b);
  }
  return g;
}

// pinon: corona dentada para la cadena.
export function pinon(radio, dientes) {
  const forma = new THREE.Shape();
  for (let k = 0; k <= dientes * 2; k++) {
    const a = (k / (dientes * 2)) * Math.PI * 2, r = k % 2 ? radio : radio - 0.008;
    if (k === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  forma.holes.push(new THREE.Path().absarc(0, 0, radio * 0.45, 0, Math.PI * 2, true));
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.006, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  return sombra(new THREE.Mesh(geo, M.rin));
}

function rin(radio, ancho, colorRayos) {
  const g = new THREE.Group();
  const rayos = new THREE.MeshPhysicalMaterial({ color: colorRayos, metalness: 0.6, roughness: 0.3, clearcoat: 1 });
  const barril = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, ancho * 0.8, 40, 1, true), M.rin);
  barril.rotation.z = Math.PI / 2;
  g.add(barril);
  for (const lado of [-1, 1]) {
    const labio = new THREE.Mesh(new THREE.TorusGeometry(radio, 0.006, 8, 48), M.metal);
    labio.rotation.y = Math.PI / 2;
    labio.position.x = (lado * ancho * 0.4);
    g.add(labio);
  }
  const caja = (largo, grueso, a, r0) => {
    const m = sombra(new THREE.Mesh(new THREE.BoxGeometry(0.018, largo, grueso), rayos));
    m.geometry.translate(0, r0 + largo / 2, 0);
    m.rotation.x = a;
    g.add(m);
  };
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    caja(radio * 0.5, 0.03, a, 0.04);
    caja(radio * 0.5, 0.02, a + 0.22, radio * 0.48);
    caja(radio * 0.5, 0.02, a - 0.22, radio * 0.48);
  }
  const buje = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, ancho * 0.9, 20), M.metal);
  buje.rotation.z = Math.PI / 2;
  g.add(buje);
  return g;
}

// ruedaMoto arma la llanta, el rin y los discos que giran juntos; soporte queda quieto para colgar las mordazas.
export function ruedaMoto({ radio = 0.31, ancho, discos = [], corona = false, colorRayos = 0x15171a }) {
  const giro = new THREE.Group();
  const llanta = sombra(new THREE.Mesh(new THREE.TorusGeometry(radio - ancho / 2, ancho / 2, 18, 72), goma()));
  llanta.rotation.y = Math.PI / 2;
  giro.add(llanta, rin(radio - ancho * 0.75, ancho, colorRayos));
  for (const lado of discos) {
    const d = discoPerforado(radio * (discos.length > 1 ? 0.52 : 0.38), radio * (discos.length > 1 ? 0.36 : 0.24));
    d.position.x = lado * (ancho / 2 + 0.02);
    giro.add(d);
  }
  if (corona) {
    const p = pinon(0.1, 21);
    p.position.x = -(ancho / 2 + 0.02);
    giro.add(p);
  }
  const soporte = new THREE.Group();
  soporte.add(giro);
  return { soporte, giro, radio, delantera: false };
}
