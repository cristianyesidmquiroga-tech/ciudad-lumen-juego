import * as THREE from "./three.js";

// Relleno con la misma firma que web/3d/casillas.js (del diseño): se cambia por ese archivo cuando llegue.
// Cada casilla cabe en un lote de 6 x 6 bloques con el frente hacia +Z.
const ESQUINAS = [0, 9, 18, 27];

export function crearCasilla(i, opciones = {}) {
  const grupo = new THREE.Group();
  const esquina = ESQUINAS.includes(i);
  const piso = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 6), new THREE.MeshLambertMaterial({ color: esquina ? 0xd8cfa8 : 0xbfb9ad }));
  piso.position.y = 0.1;
  piso.receiveShadow = true;
  const franja = new THREE.Mesh(new THREE.BoxGeometry(6, 0.25, 0.6), new THREE.MeshLambertMaterial({ color: 0x888888 }));
  franja.position.set(0, 0.12, 2.7);
  const letrero = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.15), new THREE.MeshLambertMaterial({ color: 0xf4efe2 }));
  letrero.position.set(-1.6, 1.4, 2.6);
  const poste = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.8, 0.15), new THREE.MeshLambertMaterial({ color: 0x34383c }));
  poste.position.set(-1.6, 0.4, 2.6);
  grupo.add(piso, franja, letrero, poste);
  grupo.userData = { franja, casas: [] };
  actualizarCasilla(grupo, opciones);
  return grupo;
}

export function actualizarCasilla(grupo, { color, nivel = 0 } = {}) {
  grupo.userData.franja.material.color.set(color ?? 0x888888);
  for (const c of grupo.userData.casas) grupo.remove(c);
  grupo.userData.casas = [];
  for (let k = 0; k < Math.min(nivel, 4); k++) {
    const casa = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshLambertMaterial({ color: color ?? 0x2e8b57 }));
    casa.position.set(-1.8 + k * 1.3, 0.75, -1.2);
    casa.castShadow = true;
    grupo.add(casa);
    grupo.userData.casas.push(casa);
  }
}
