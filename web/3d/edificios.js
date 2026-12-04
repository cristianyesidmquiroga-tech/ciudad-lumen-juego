import * as THREE from "./three.js";
import { fachada, vitrina, techo } from "./texturas.js";

// Misma escala que los lotes del diseño: un piso es un bloque.
export const ALTO_PISO = 1;
const ALTO_BAJA = 1.2;

const materiales = new Map();
function material(clave, crear) {
  if (!materiales.has(clave)) materiales.set(clave, crear());
  return materiales.get(clave);
}

const matFachada = (tipo) => material(`f-${tipo}`, () => new THREE.MeshLambertMaterial({ map: fachada(tipo) }));
const matVitrina = () => material("vitrina", () => new THREE.MeshLambertMaterial({ map: vitrina() }));
const matTecho = () => material("techo", () => new THREE.MeshLambertMaterial({ map: techo() }));

// cajaConUV estira las coordenadas de textura para que cada bloque (o piso) muestre un cuadro entero.
function cajaConUV(ancho, alto, fondo, altoCuadro) {
  const geo = new THREE.BoxGeometry(ancho, alto, fondo);
  const uv = geo.attributes.uv;
  const escalas = [[fondo, alto / altoCuadro], [fondo, alto / altoCuadro], [ancho, fondo], [ancho, fondo], [ancho, alto / altoCuadro], [ancho, alto / altoCuadro]];
  for (let cara = 0; cara < 6; cara++) {
    for (let k = 0; k < 4; k++) {
      const i = cara * 4 + k;
      uv.setXY(i, uv.getX(i) * escalas[cara][0], uv.getY(i) * escalas[cara][1]);
    }
  }
  return geo;
}

function cuerpo(geo, lados, arriba) {
  const m = new THREE.Mesh(geo, [lados, lados, arriba, arriba, lados, lados]);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// construirEdificio arma la planta baja y los pisos; los detalles salen aparte para dibujarlos en bloque.
export function construirEdificio({ ancho, fondo, pisos, tipo, azar }) {
  const grupo = new THREE.Group();
  const baja = cuerpo(cajaConUV(ancho, ALTO_BAJA, fondo, ALTO_BAJA), matVitrina(), matTecho());
  baja.position.y = ALTO_BAJA / 2;
  const alto = pisos * ALTO_PISO;
  const torre = cuerpo(cajaConUV(ancho, alto, fondo, ALTO_PISO), matFachada(tipo), matTecho());
  torre.position.y = ALTO_BAJA + alto / 2;
  grupo.add(baja, torre);
  const tope = ALTO_BAJA + alto;
  const detalles = [];
  const d = (clase, x, y, z, sx, sy, sz, color) => detalles.push({ clase, x, y, z, sx, sy, sz, color });
  d("concreto", 0, ALTO_BAJA, 0, ancho + 0.12, 0.12, fondo + 0.12);
  d("concreto", 0, tope + 0.1, 0, ancho + 0.25, 0.2, fondo + 0.25);
  entrada(d, fondo, azar);
  if (tipo !== "vidrio" && azar() < 0.65) balcones(d, ancho, fondo, pisos);
  aires(d, ancho, fondo, pisos, azar);
  azotea(d, ancho, fondo, tope, azar);
  return { grupo, detalles, alto: tope };
}

const TOLDOS = [0xc0392b, 0x1f6f8b, 0x2e8b57, 0xd98e04, 0x6c3483];

function entrada(d, fondo, azar) {
  const z = fondo / 2;
  d("madera", 0, 0.45, z + 0.03, 0.8, 0.9, 0.06);
  d("toldo", 0, 1.02, z + 0.25, 1.3, 0.08, 0.5, TOLDOS[Math.floor(azar() * TOLDOS.length)]);
}

function balcones(d, ancho, fondo, pisos) {
  const z = fondo / 2;
  for (let p = 1; p < pisos; p++) {
    const y = ALTO_BAJA + p * ALTO_PISO;
    for (let c = 0; c < Math.floor(ancho); c += 2) {
      const x = -ancho / 2 + c + 0.5;
      d("concreto", x, y + 0.04, z + 0.2, 0.9, 0.08, 0.4);
      d("metal", x, y + 0.2, z + 0.39, 0.9, 0.25, 0.04);
    }
  }
}

function aires(d, ancho, fondo, pisos, azar) {
  for (let p = 1; p <= pisos; p++) {
    if (azar() > 0.35) continue;
    const y = ALTO_BAJA + (p - 0.6) * ALTO_PISO;
    const lado = azar() < 0.5 ? -1 : 1;
    d("aire", lado * (ancho / 2 + 0.12), y, (azar() - 0.5) * (fondo - 1), 0.25, 0.25, 0.4);
  }
}

// azotea: tanque de agua en patas, caseta de escalera, aires y antena, como en los techos de verdad.
function azotea(d, ancho, fondo, tope, azar) {
  const tx = (azar() - 0.5) * (ancho - 1.6), tz = (azar() - 0.5) * (fondo - 1.6);
  for (const [px, pz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) {
    d("metal", tx + px * 0.7, tope + 0.15, tz + pz * 0.7, 0.06, 0.3, 0.06);
  }
  d("tanque", tx, tope + 0.55, tz, 0.6, 0.5, 0.6);
  d("concreto", -tx * 0.5, tope + 0.35, -tz * 0.5 - 0.2, 0.8, 0.7, 0.8);
  const n = 1 + Math.floor(azar() * 3);
  for (let k = 0; k < n; k++) {
    d("aire", (azar() - 0.5) * (ancho - 1), tope + 0.15, (azar() - 0.5) * (fondo - 1), 0.4, 0.3, 0.35);
  }
  if (azar() < 0.5) d("metal", ancho / 2 - 0.4, tope + 0.6, -fondo / 2 + 0.4, 0.05, 1.2, 0.05);
}

const COLORES = { concreto: 0xd6d1c4, metal: 0x34383c, madera: 0x5b3b22, toldo: 0xffffff, aire: 0xd0d4d7, tanque: 0x1f2224 };

// instanciar dibuja todos los detalles de la ciudad con un InstancedMesh por clase.
export function instanciar(escena, detalles) {
  const porClase = Map.groupBy(detalles, (x) => x.clase);
  const caja = new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const [clase, lista] of porClase) {
    const malla = new THREE.InstancedMesh(caja, new THREE.MeshLambertMaterial({ color: COLORES[clase] }), lista.length);
    lista.forEach((x, i) => {
      q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, x.giro ?? 0);
      malla.setMatrixAt(i, m.compose(p.set(x.x, x.y, x.z), q, s.set(x.sx, x.sy, x.sz)));
      if (x.color !== undefined) malla.setColorAt(i, new THREE.Color(x.color));
    });
    malla.castShadow = malla.receiveShadow = true;
    escena.add(malla);
  }
}

// aMundo pasa los detalles de un edificio a coordenadas de la ciudad, con su posición y giro.
export function aMundo(detalles, x, z, giro) {
  const c = Math.cos(giro), s = Math.sin(giro);
  return detalles.map((t) => ({ ...t, x: x + t.x * c + t.z * s, z: z - t.x * s + t.z * c, giro }));
}
