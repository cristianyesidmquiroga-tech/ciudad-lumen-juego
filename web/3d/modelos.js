import * as THREE from "./three.js";
import { GLTFLoader } from "./vendor/addons/loaders/GLTFLoader.js";

// Vehículos de vinish.dev (CC BY 4.0, ver modelos/LICENCIAS.md). Vienen en metros, con el frente a +Z y las ruedas,
// la dirección y el volante como piezas aparte. Se giran media vuelta para mirar a -Z como el resto del juego.
// ojo va en las medidas del archivo; pintura es el material que toma el color del jugador.
export const MODELOS = {
  hipercarro: { archivo: "hipercarro.glb", pintura: "Paint_Lava", ojo: [0.35, 0.93, -0.14], mirada: -0.04 },
  deportivo: { archivo: "deportivo.glb", pintura: "Paint_Race_White", ojo: [0.35, 0.93, -0.14], mirada: -0.04 },
  carro: { archivo: "formula.glb", pintura: "Paint_Red", ojo: [0, 1.06, -0.22], mirada: -0.13 },
  moto: { archivo: "moto.glb", pintura: "Paint_White", ojo: [0, 1.36, -0.24], mirada: -0.22, ocultar: ["Side_Stand"] },
};
const DELANTERAS = ["Wheel_FL", "Wheel_FR"];
const RUEDAS = [...DELANTERAS, "Wheel_RL", "Wheel_RR", "Wheel_Front", "Wheel_Rear"];

const plantillas = new Map();
const pinturas = new Map();

export async function cargarModelos(base = new URL("./modelos/", import.meta.url).href) {
  const cargador = new GLTFLoader();
  await Promise.all(Object.entries(MODELOS).map(async ([tipo, m]) => {
    const { scene } = await cargador.loadAsync(base + m.archivo);
    scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    const raiz = new THREE.Group();
    scene.rotation.y = Math.PI;
    raiz.add(scene);
    raiz.updateMatrixWorld(true);
    plantillas.set(tipo, raiz);
  }));
}

function pintura(tipo, color) {
  const clave = tipo + color;
  if (!pinturas.has(clave)) {
    let base = null;
    plantillas.get(tipo).traverse((o) => { if (o.isMesh && o.material.name === MODELOS[tipo].pintura) base = o.material; });
    const m = base.clone();
    m.color.set(color);
    pinturas.set(clave, m);
  }
  return pinturas.get(clave);
}

// eje mete cada llanta en dos grupos: soporte (dobla con la dirección) y giro (rueda al avanzar).
function eje(llanta, delantera) {
  const tam = new THREE.Box3().setFromObject(llanta).getSize(new THREE.Vector3());
  const soporte = new THREE.Group(), giro = new THREE.Group();
  soporte.position.copy(llanta.position);
  llanta.parent.add(soporte);
  soporte.add(giro);
  giro.add(llanta);
  llanta.position.set(0, 0, 0);
  return { soporte, giro, radio: tam.y / 2, delantera };
}

// copiaModelo arma un vehículo listo: pintado del color del jugador, con ruedas que giran y dirección que dobla.
export function copiaModelo(tipo, color) {
  const m = MODELOS[tipo];
  const grupo = plantillas.get(tipo).clone(true);
  grupo.updateMatrixWorld(true);
  const cola = new THREE.Box3().setFromObject(grupo).max.z;
  const propia = pintura(tipo, color);
  grupo.traverse((o) => { if (o.isMesh && o.material.name === m.pintura) o.material = propia; });
  for (const n of m.ocultar ?? []) grupo.getObjectByName(n).visible = false;
  const ruedas = RUEDAS.map((n) => grupo.getObjectByName(n)).filter(Boolean).map((l) => eje(l, DELANTERAS.includes(l.name)));
  const [x, y, z] = m.ojo;
  return {
    grupo, ruedas, cola,
    volante: grupo.getObjectByName("Fork") ?? grupo.getObjectByName("Steering_Wheel"),
    ojo: new THREE.Vector3(-x, y, -z),
    mirada: m.mirada ?? -0.05,
  };
}

// plano da coordenadas de textura a una pieza plana vista desde el piloto; en los espejos cada lado toma su mitad.
function plano(geo, espejo) {
  const pos = geo.attributes.position;
  const lados = [-1, 1].map((s) => {
    const xs = [], ys = [];
    for (let i = 0; i < pos.count; i++) {
      if (espejo && Math.sign(-pos.getX(i)) !== s) continue;
      xs.push(-pos.getX(i));
      ys.push(pos.getY(i));
    }
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = -pos.getX(i), l = lados[espejo && x > 0 ? 1 : 0];
    const t = (x - l.x0) / (l.x1 - l.x0 || 1);
    uv[i * 2] = espejo ? 1 - (x > 0 ? 0.5 : 0) - 0.5 * t : t;
    uv[i * 2 + 1] = (pos.getY(i) - l.y0) / (l.y1 - l.y0 || 1);
  }
  const copia = geo.clone();
  copia.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  // En la moto el vidrio queda al ras de la carcasa; 4 mm hacia el piloto evitan que se tapen.
  if (espejo) copia.translate(0, 0, -0.004);
  return copia;
}

// vestirCabina: los espejos del modelo muestran lo de atrás, la pantalla del volante o del tablero marca la velocidad
// y las pantallas de los carros llevan el tablero y el mapa de la ciudad.
export function vestirCabina(grupo, { espejo, tablero, pantallas }) {
  grupo.traverse((o) => {
    if (!o.isMesh) return;
    const nombre = o.material.name;
    if (nombre === "Mirror") {
      o.geometry = plano(o.geometry, true);
      o.material = espejo;
    } else if (nombre === "Dials" || (nombre === "Screen" && o.parent.name === "Steering_Wheel")) {
      o.geometry = plano(o.geometry, false);
      o.material = tablero;
    } else if (nombre === "Screens" && o.material.map) {
      o.material = pantallas(o.material, o.geometry);
    }
  });
}
