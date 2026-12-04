import * as THREE from "./three.js";
import { asfalto, linea, pasto, acera, hojas, tronco, tiposFachada } from "./texturas.js";
import { construirEdificio, instanciar, aMundo } from "./edificios.js";

// El tablero es un anillo de calle: 36 casillas, 9 por lado, cada una en un lote de 6 x 6 afuera de la calle.
export const LOTE = 6;
export const CALLE = 4;
export const CASILLAS = 36;
const POR_LADO = CASILLAS / 4;
export const MEDIO = (POR_LADO * LOTE) / 2;

const ESQ = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const DIR = [[-1, 0], [0, -1], [1, 0], [0, 1]];
const FUERA = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const v3 = ([x, z]) => new THREE.Vector3(x, 0, z);

// puntoCasilla da el centro de la calle frente a la casilla i, el sentido de avance y el lado de afuera.
export function puntoCasilla(i) {
  const lado = Math.floor(i / POR_LADO) % 4, pos = i % POR_LADO;
  const [ex, ez] = ESQ[lado], [dx, dz] = DIR[lado];
  return {
    punto: new THREE.Vector3(ex * MEDIO + dx * pos * LOTE, 0, ez * MEDIO + dz * pos * LOTE),
    dir: new THREE.Vector3(dx, 0, dz),
    fuera: v3(FUERA[lado]),
    esquina: pos === 0,
    lado,
  };
}

// enCalle: el anillo de calle con las esquinas; fuera de ahí el vehículo choca.
export function enCalle(x, z) {
  const ax = Math.abs(x), az = Math.abs(z), b = CALLE / 2;
  return ax <= MEDIO + b && az <= MEDIO + b && (ax >= MEDIO - b || az >= MEDIO - b);
}

function plano(textura, ancho, fondo, repetir, y) {
  const t = textura();
  t.repeat.set(repetir[0], repetir[1]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, fondo), new THREE.MeshLambertMaterial({ map: t }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

function calles(escena) {
  escena.add(plano(pasto, 400, 400, [400, 400], 0));
  const largo = MEDIO * 2 + CALLE;
  for (let lado = 0; lado < 4; lado++) {
    const tramo = plano(linea, CALLE, largo, [1, largo], 0.02);
    const [ex, ez] = ESQ[lado], horizontal = lado % 2 === 0;
    tramo.rotation.z = horizontal ? Math.PI / 2 : 0;
    tramo.position.set(horizontal ? 0 : ex * MEDIO, 0.02, horizontal ? ez * MEDIO : 0);
    escena.add(tramo);
  }
  for (const [ex, ez] of ESQ) {
    const cruce = plano(asfalto, CALLE, CALLE, [CALLE, CALLE], 0.03);
    cruce.position.set(ex * MEDIO, 0.03, ez * MEDIO);
    escena.add(cruce);
  }
  const interior = MEDIO * 2 - CALLE;
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(interior, 0.25, interior), new THREE.MeshLambertMaterial({ map: acera() }));
  plaza.material.map.repeat.set(interior, interior);
  plaza.position.y = 0.125;
  plaza.receiveShadow = true;
  escena.add(plaza);
}

function lotes(escena, crearCasilla) {
  const grupos = [];
  for (let i = 0; i < CASILLAS; i++) {
    const { punto, fuera, esquina, lado } = puntoCasilla(i);
    const g = crearCasilla(i, {});
    const afuera = fuera.clone();
    if (esquina) afuera.add(v3(FUERA[(lado + 3) % 4]));
    const centro = punto.clone().addScaledVector(afuera, CALLE / 2 + LOTE / 2);
    g.position.copy(centro);
    g.rotation.y = Math.atan2(-afuera.x, -afuera.z);
    escena.add(g);
    grupos.push(g);
  }
  return grupos;
}

// edificiosAfuera llena una cuadrícula de manzanas alrededor del anillo, dejando libres los lotes y la calle.
function edificiosAfuera(azar, detalles, arboles, escena) {
  const borde = MEDIO + CALLE / 2 + LOTE + 3;
  for (let x = -90; x <= 90; x += 11) {
    for (let z = -90; z <= 90; z += 11) {
      if (Math.max(Math.abs(x), Math.abs(z)) < borde + 4) continue;
      if (azar() < 0.18) {
        for (let k = 0; k < 3; k++) arboles.push([x + (azar() - 0.5) * 7, z + (azar() - 0.5) * 7]);
        continue;
      }
      const lejos = Math.max(Math.abs(x), Math.abs(z));
      const pisos = 3 + Math.floor(azar() * (lejos > 60 ? 16 : 9));
      edificio(escena, detalles, azar, x, z, Math.atan2(-x, -z), pisos);
    }
  }
}

function edificio(escena, detalles, azar, x, z, giro, pisos) {
  const tipo = tiposFachada[Math.floor(azar() * tiposFachada.length)];
  const e = construirEdificio({ ancho: 5 + Math.floor(azar() * 3), fondo: 5 + Math.floor(azar() * 3), pisos, tipo, azar });
  e.grupo.position.set(x, 0, z);
  e.grupo.rotation.y = Math.round(giro / (Math.PI / 2)) * (Math.PI / 2);
  escena.add(e.grupo);
  detalles.push(...aMundo(e.detalles, x, z, e.grupo.rotation.y));
}

// centro: un parque con árboles y cuatro torres, para que desde la calle se vea ciudad por los dos lados.
function centro(escena, detalles, azar, arboles) {
  const r = MEDIO - CALLE / 2 - 4;
  for (const [sx, sz] of ESQ) edificio(escena, detalles, azar, sx * r * 0.55, sz * r * 0.55, Math.atan2(-sx, -sz), 10 + Math.floor(azar() * 8));
  for (let k = 0; k < 40; k++) {
    const x = (azar() - 0.5) * 2 * r, z = (azar() - 0.5) * 2 * r;
    if (Math.abs(x) > r * 0.3 || Math.abs(z) > r * 0.3) arboles.push([x, z]);
  }
}

function plantarArboles(escena, arboles) {
  const caja = new THREE.BoxGeometry(1, 1, 1);
  const troncos = new THREE.InstancedMesh(caja, new THREE.MeshLambertMaterial({ map: tronco() }), arboles.length);
  const copas = new THREE.InstancedMesh(caja, new THREE.MeshLambertMaterial({ map: hojas() }), arboles.length);
  const m = new THREE.Matrix4();
  arboles.forEach(([x, z], i) => {
    troncos.setMatrixAt(i, m.makeScale(0.35, 1.2, 0.35).setPosition(x, 0.6, z));
    copas.setMatrixAt(i, m.makeScale(1.8, 1.6, 1.8).setPosition(x, 1.9, z));
  });
  for (const malla of [troncos, copas]) {
    malla.castShadow = malla.receiveShadow = true;
    escena.add(malla);
  }
}

export function crearCiudad(escena, azar, crearCasilla) {
  calles(escena);
  const detalles = [], arboles = [];
  const grupos = lotes(escena, crearCasilla);
  edificiosAfuera(azar, detalles, arboles, escena);
  centro(escena, detalles, azar, arboles);
  instanciar(escena, detalles);
  plantarArboles(escena, arboles);
  return { lotes: grupos };
}
