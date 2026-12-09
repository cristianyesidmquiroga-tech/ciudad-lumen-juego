// Piezas para armar en bloques lo que muestra la foto de cada carta. Todo se mide desde el piso del lote (y = 0)
// con el frente hacia +Z, que da a la calle. Al final, fundir junta las piezas por material para dibujar rápido.
import * as THREE from "./three.js";
import { mergeGeometries } from "./vendor/addons/utils/BufferGeometryUtils.js";
import { materiales as M } from "./texturas-lote.js";

export { M };
const colores = new Map();
// c: un solo material por color, para que fundir junte todas las piezas del mismo color.
export function c(hex, extra) {
  const clave = extra ? `${hex}-${JSON.stringify(extra)}` : hex;
  if (!colores.has(clave)) colores.set(clave, new THREE.MeshLambertMaterial({ color: hex, ...extra }));
  return colores.get(clave);
}
export const vidrio = (hex = "#9fd3f2") => c(hex, { transparent: true, opacity: .55 });
export const brillo = (hex) => c(hex, { emissive: hex, emissiveIntensity: .6 });

// Prisma de techo a dos aguas con la cumbrera a lo largo de X (a lo largo de Z si aLoLargo es false).
const prismas = new Map();
function prisma(w, h, d) {
  const clave = `${w}-${h}-${d}`;
  if (!prismas.has(clave)) {
    const forma = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const geo = new THREE.ExtrudeGeometry(forma, { depth: w, bevelEnabled: false });
    geo.translate(0, 0, -w / 2);
    geo.rotateY(Math.PI / 2);
    prismas.set(clave, geo);
  }
  return prismas.get(clave);
}

export function lienzo(g) {
  const poner = (geo, m, x, y, z) => {
    const malla = new THREE.Mesh(geo, m);
    malla.position.set(x, y, z);
    malla.castShadow = malla.receiveShadow = true;
    g.add(malla);
    return malla;
  };
  const L = {
    // caja con la base en y (no el centro): así se apilan pisos sin cuentas.
    caja: (w, h, d, m, x = 0, y = 0, z = 0) => poner(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z),
    cil: (r, h, m, x = 0, y = 0, z = 0, seg = 10, rArriba = r) => poner(new THREE.CylinderGeometry(rArriba, r, h, seg), m, x, y + h / 2, z),
    cono: (r, h, m, x = 0, y = 0, z = 0, seg = 8) => poner(new THREE.ConeGeometry(r, h, seg), m, x, y + h / 2, z),
    cupula: (r, m, x = 0, y = 0, z = 0) => poner(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, x, y, z),
    bola: (r, m, x = 0, y = 0, z = 0) => poner(new THREE.SphereGeometry(r, 10, 7), m, x, y + r, z),
    techo: (w, h, d, m, x = 0, y = 0, z = 0, aLoLargo = true) => {
      const t = poner(prisma(w, h, d), m, x, y, z);
      if (!aLoLargo) t.rotation.y = Math.PI / 2;
      return t;
    },
    piso: (w, d, m, x = 0, z = 0) => L.caja(w, .04, d, m, x, 0, z),
    agua: (w, d, x = 0, z = 0) => L.caja(w, .06, d, M.agua, x, -.02, z),
    arbol(x, z, { alto = 1.2, copa = "#3f7d3a", ancho = 1.3 } = {}) {
      L.caja(.3, alto, .3, M.tronco, x, 0, z);
      L.caja(ancho, ancho * .7, ancho, c(copa), x, alto - .1, z);
      L.caja(ancho * .65, ancho * .45, ancho * .65, c(copa), x, alto + ancho * .6, z);
    },
    palma(x, z, alto = 2.4) {
      L.caja(.18, alto, .18, M.tronco, x, 0, z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.caja(dx ? .9 : .22, .1, dz ? .9 : .22, c("#3d8b3d"), x + dx * .45, alto - .05, z + dz * .45);
      L.caja(.4, .3, .4, c("#2f6e2f"), x, alto - .1, z);
    },
    pino(x, z, alto = 2.6) {
      L.caja(.2, alto * .3, .2, M.tronco, x, 0, z);
      for (let k = 0; k < 3; k++) L.cono(.75 - k * .18, alto * .4, c(k % 2 ? "#2d5a32" : "#24492a"), x, alto * (.22 + k * .22), z, 7);
    },
    sauce(x, z, alto = 1.6, ancho = 2) {
      L.caja(.3, alto, .3, M.tronco, x, 0, z);
      L.caja(ancho, .6, ancho, c("#8fbf4a"), x, alto, z);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) L.caja(.35, alto * .75, .35, c("#a3cc5c"), x + dx * (ancho / 2 - .2), alto * .3, z + dz * (ancho / 2 - .2));
    },
    // casa: cuerpo, techo, puerta y ventanas al frente (+Z).
    casa({ x = 0, y = 0, z = 0, ancho = 1.4, fondo = 1.2, alto = 1.4, pared = "#e9d8b4", techo = "#b5543c", puerta = "#5a3b25", ventanas = true, alero = .5 }) {
      L.caja(ancho, alto, fondo, c(pared), x, y, z);
      if (techo) L.techo(ancho + .1, alero, fondo + .15, c(techo), x, y + alto, z);
      L.caja(.32, .6, .04, c(puerta), x, y, z + fondo / 2 + .01);
      if (ventanas) for (let p = 0; p < Math.max(1, Math.floor(alto / .8)); p++) for (const s of [-1, 1]) {
        if (p === 0 && ancho < .9) continue;
        L.caja(.22, .26, .04, c("#2f4560"), x + s * ancho * .3, y + .4 + p * .75, z + fondo / 2 + .01);
      }
    },
    // baranda: postes y pasamanos de hierro a lo largo de X.
    baranda(x1, x2, z, alto = .45, m = c("#2b2f38")) {
      L.caja(x2 - x1, .05, .05, m, (x1 + x2) / 2, alto, z);
      for (let x = x1; x <= x2 + .01; x += .4) L.caja(.04, alto, .04, m, x, 0, z);
    },
    farol(x, z, alto = 1.6) {
      L.caja(.07, alto, .07, c("#22262e"), x, 0, z);
      L.caja(.2, .22, .2, brillo("#ffe19a"), x, alto, z);
      L.caja(.26, .05, .26, c("#22262e"), x, alto + .22, z);
    },
    // sombrilla de rayas: palo y techo en anillos alternados.
    sombrilla(x, z, alto, colorA, colorB = "#fbfaf5", r = .7) {
      L.cil(.03, alto, c("#555"), x, 0, z, 6);
      L.cil(r, .14, c(colorA), x, alto, z, 8, .08);
      L.cil(r * .66, .1, c(colorB), x, alto + .06, z, 8, .05);
    },
    fruta(x, z, y = 0) {
      ["#f2c23a", "#e07a2f", "#d1453b", "#5fa040"].forEach((col, k) => L.caja(.18, .16, .18, c(col), x - .27 + k * .18, y, z));
    },
  };
  return L;
}

// fundir junta las mallas del grupo por material: el mismo dibujo con muchas menos llamadas a la tarjeta de video.
export function fundir(grupo) {
  grupo.updateMatrixWorld(true);
  const inversa = grupo.matrixWorld.clone().invert(), porMaterial = new Map();
  grupo.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inversa, o.matrixWorld));
    for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k);
    geo.clearGroups();
    if (!porMaterial.has(o.material)) porMaterial.set(o.material, []);
    porMaterial.get(o.material).push(geo);
  });
  const fundido = new THREE.Group();
  for (const [m, geos] of porMaterial) {
    const malla = new THREE.Mesh(mergeGeometries(geos), m);
    malla.castShadow = !m.transparent;
    malla.receiveShadow = true;
    fundido.add(malla);
    geos.forEach((x) => x.dispose());
  }
  return fundido;
}
