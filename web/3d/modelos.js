import * as THREE from "./three.js";
import { GLTFLoader } from "./vendor/addons/loaders/GLTFLoader.js";

// Modelos 3D realistas (CC0, de mint.gg; ver modelos/LICENCIAS.md). Cada uno se mide, se lleva a su largo real,
// se centra, se apoya en el piso y se gira para que el frente mire a -Z, como los vehículos hechos en código.
// giro: cuánto rotar el modelo para que el frente quede a -Z; ojo: dónde va la cámara en primera persona.
export const MODELOS = {
  hipercarro: { archivo: "hipercarro.glb", largo: 4.6, giro: Math.PI, ojo: [-0.36, 0.98, 0.1], color: 0x5b6168, ancho: 0.96 },
  deportivo: { archivo: "deportivo.glb", largo: 4.5, giro: Math.PI, ojo: [-0.38, 1.04, 0.1], color: 0xc8202a, ancho: 1.0 },
  moto: { archivo: "moto-deportiva.glb", largo: 2.05, giro: Math.PI, ojo: [0, 1.42, 0.05], mirada: -0.2 },
};

const plantillas = new Map();

function ajustar(escena, { largo, giro }) {
  escena.rotation.y = giro;
  escena.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(escena);
  const tam = caja.getSize(new THREE.Vector3());
  const escala = largo / Math.max(tam.x, tam.z);
  const raiz = new THREE.Group();
  raiz.add(escena);
  escena.scale.multiplyScalar(escala);
  escena.updateMatrixWorld(true);
  const c = new THREE.Box3().setFromObject(escena);
  escena.position.set(-(c.min.x + c.max.x) / 2, -c.min.y, -(c.min.z + c.max.z) / 2);
  escena.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  return raiz;
}

// cargarModelos baja los tres .glb una sola vez; los vehículos usan copias.
export async function cargarModelos(base = new URL("./modelos/", import.meta.url).href) {
  const cargador = new GLTFLoader();
  await Promise.all(Object.entries(MODELOS).map(async ([tipo, m]) => {
    const gltf = await cargador.loadAsync(base + m.archivo);
    plantillas.set(tipo, ajustar(gltf.scene, m));
  }));
}

export function hayModelo(tipo) {
  return plantillas.has(tipo);
}

// copiaModelo devuelve el modelo listo en metros, con la misma forma que crearCarro y crearMoto.
export function copiaModelo(tipo) {
  const m = MODELOS[tipo];
  return { grupo: plantillas.get(tipo).clone(true), ojo: new THREE.Vector3(...m.ojo), volante: new THREE.Group(), ruedas: [] };
}
