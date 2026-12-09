// Arte de cada casilla dentro de la ciudad de bloques. Un lote de 6 x 6 bloques con el frente hacia +Z.
import * as THREE from "./three.js";
import { DATOS } from "../js/mesa.js";
import { nombreSuerte, dinero } from "../js/impresos.js";
import { texturas, fachada, letrero, tarjeta, mat, color, materiales as M, caja } from "./texturas-lote.js";
import { edificio } from "./edificio-detallado.js";
import { lienzo, fundir, c as colorUnico } from "./hitos-base.js";
import { HITOS_A } from "./hitos-a.js";
import { HITOS_B } from "./hitos-b.js";

// Cada calle muestra en bloques lo mismo que la foto de su carta, para reconocerla desde el carro.
const HITOS = { ...HITOS_A, ...HITOS_B };

export { texturas };
const ALTO_SUELO = .3;

function suelo(g, material = M.bloquePasto) {
  g.add(caja(6, ALTO_SUELO, 6, material, 0, ALTO_SUELO / 2, 0));
  g.add(caja(6, .06, 1, M.piedra, 0, ALTO_SUELO + .03, 2.5));
}
function arbol(g, x, z, alto = 1.4) {
  g.add(caja(.4, alto, .4, M.tronco, x, ALTO_SUELO + alto / 2, z));
  g.add(caja(1.6, 1, 1.6, M.hojas, x, ALTO_SUELO + alto + .4, z));
  g.add(caja(1, .6, 1, M.hojas, x, ALTO_SUELO + alto + 1.1, z));
}
// Letrero en dos postes, mirando a la calle. Las casillas con tarjeta muestran la misma lámina del tablero.
function tablero(g, textura, { x = 0, z = 2.6, ancho = 3.2, alto = 1.6, y = 1.2 } = {}) {
  for (const sx of [-1, 1]) g.add(caja(.16, y + alto / 2, .16, M.madera, x + sx * (ancho / 2 - .2), ALTO_SUELO + (y + alto / 2) / 2, z));
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, .12), [M.madera, M.madera, M.madera, M.madera, mat(textura), M.madera]);
  tabla.position.set(x, ALTO_SUELO + y + alto / 2, z); tabla.castShadow = true;
  g.add(tabla);
  return tabla;
}

// ---------- Calles: lote en venta, casas o torre, con el color del dueño ----------
function calle(g, d) {
  const k = d.k;
  if (HITOS[k.img]) {
    const hito = new THREE.Group();
    HITOS[k.img](lienzo(hito));
    const fundido = fundir(hito);
    fundido.position.y = ALTO_SUELO;
    g.add(fundido);
  }
  g.userData.obra = new THREE.Group(); g.add(g.userData.obra);
  g.userData.cartel = tablero(g, tarjeta({ nombre: k.nombre, foto: k.img, precio: dinero(k.precio), banda: k.barrio.color }), { x: -1.3, z: 2.4, ancho: 2.2, alto: 2.86, y: .9 });
}

// Las construcciones tienen la forma de los íconos de la carta: casita de dos aguas con puerta blanca y
// edificio con ventanas, del color del barrio. Van adelante a la derecha, a la vista desde la calle.
function construcciones(obra, nivel, barrio) {
  const L = lienzo(obra), pared = colorUnico(barrio), techo = colorUnico(new THREE.Color(barrio).multiplyScalar(.72).getStyle()), blanco = colorUnico("#fbfaf5");
  if (nivel === 5) {
    L.caja(2, 2.6, .8, pared, 1.45, ALTO_SUELO, 1.55);
    for (let p = 0; p < 3; p++) for (const x of [.95, 1.95]) L.caja(.55, .22, .04, blanco, x, ALTO_SUELO + .7 + p * .7, 1.96);
    L.caja(2.1, .12, .9, techo, 1.45, ALTO_SUELO + 2.6, 1.55);
    return;
  }
  for (let n = 0; n < nivel; n++) {
    const x = .55 + n * .6;
    L.caja(.5, .42, .46, pared, x, ALTO_SUELO, 1.6);
    L.techo(.56, .3, .52, techo, x, ALTO_SUELO + .42, 1.6, false);
    L.caja(.12, .24, .03, blanco, x, ALTO_SUELO, 1.84);
  }
}
function pintarCalle(g, d, i, { dueno, color: c, nivel = 0, hipotecada = false }) {
  const obra = g.userData.obra;
  obra.clear();
  if (dueno === undefined || dueno < 0) return;
  const marca = color(c, { emissive: new THREE.Color(c), emissiveIntensity: .25 });
  // Borde del color del dueño alrededor del lote.
  for (const [w, dd, x, z] of [[6, .12, 0, -2.94], [.12, 6, -2.94, 0], [.12, 6, 2.94, 0], [6, .12, 0, 2.94]]) obra.add(caja(w, .14, dd, marca, x, ALTO_SUELO + .07, z));
  construcciones(obra, nivel, d.k.barrio.color);
  // Banderín del dueño en el poste del letrero.
  obra.add(caja(.08, 1.6, .08, M.piedra, -2.9, ALTO_SUELO + 4.2, 2.4));
  obra.add(caja(.7, .45, .05, marca, -2.5, ALTO_SUELO + 4.7, 2.4));
  if (hipotecada) obra.add(caja(2.6, .7, .1, mat(letrero([{ texto: "HIPOTECADA", tam: 60, color: "#fff" }], { fondo: "#55607a", borde: "#33394a", alto: 128 })), 1.2, ALTO_SUELO + 3.2, 2.42));
}

// ---------- Estación: andén con techo, rieles y letrero ----------
function estacion(g, d) {
  g.add(caja(6, .12, 1.6, M.piedra, 0, ALTO_SUELO + .06, -1.6));
  for (const z of [-.4, .4]) g.add(caja(6, .1, .14, color("#8a8f99"), 0, ALTO_SUELO + .05, z - 2.6 + 3.2));
  for (let x = -2.6; x <= 2.6; x += .6) g.add(caja(.2, .06, 1.2, M.madera, x, ALTO_SUELO + .03, .6));
  for (const x of [-2.4, 2.4]) g.add(caja(.2, 2.4, .2, color("#1c2b4b"), x, ALTO_SUELO + 1.2, -1.6));
  g.add(caja(5.6, .25, 2, color("#1c2b4b"), 0, ALTO_SUELO + 2.5, -1.6));
  const vagon = color("#2f5fa7");
  g.add(caja(4.2, 1.4, 1.1, vagon, -.3, ALTO_SUELO + .8, .6));
  g.add(caja(4.2, .4, 1.12, mat(fachada("#2f5fa7", 9)), -.3, ALTO_SUELO + 1.2, .6));
  tablero(g, tarjeta({ nombre: d.nombre, foto: "metro", precio: dinero(250) }), { x: 1.6, z: 2.4, ancho: 2.2, alto: 2.86, y: .9 });
}

// ---------- Sorpresa y Caja Vecinal: quiosco con su color ----------
function quiosco(g, d) {
  const esCaja = d.tipo === "caja", c = esCaja ? "#1f8a5b" : "#b8322a";
  g.add(caja(2.6, 2, 2.2, color(c), 0, ALTO_SUELO + 1, -.6));
  g.add(caja(3, .3, 2.6, color("#fbfaf5"), 0, ALTO_SUELO + 2.15, -.6));
  g.add(caja(1.8, .9, .06, mat(letrero([{ texto: esCaja ? "CAJA" : "?", tam: esCaja ? 90 : 160, color: "#fff" }], { fondo: c, borde: "#fbfaf5", ancho: 256, alto: 256 })), 0, ALTO_SUELO + 1.2, .52));
  tablero(g, tarjeta({ nombre: nombreSuerte[d.tipo], foto: d.tipo, redonda: true }), { x: -1.7, z: 2.5, ancho: 2, alto: 2.6, y: .6 });
  arbol(g, -2.2, -2.2, 1); arbol(g, 2.2, -2.2, 1.2);
}

// ---------- Esquinas ----------
function salida(g, d) {
  for (const x of [-2.4, 2.4]) g.add(caja(.7, 4.2, .7, M.piedra, x, ALTO_SUELO + 2.1, 1.6));
  g.add(caja(5.6, 1.2, .5, mat(letrero([{ texto: "SALIDA", tam: 110, color: "#fff" }], { fondo: d.color, borde: "#fbfaf5", alto: 128 })), 0, ALTO_SUELO + 4.4, 1.6));
  g.add(caja(4.6, .4, .3, mat(letrero([{ texto: "Cobras L 250 al pasar", tam: 60, color: "#1c2b4b" }], { borde: "#1f8a5b", alto: 96 })), 0, ALTO_SUELO + 3.6, 1.62));
  arbol(g, -2, -2); arbol(g, 2, -2);
}
function comisaria(g, d) {
  const sede = edificio({ ancho: 5, fondo: 3.4, pisos: 3, estilo: "concreto", acento: d.color, semilla: 9 });
  sede.position.set(0, ALTO_SUELO, -1); g.add(sede);
  g.add(caja(5.3, .5, .1, color(d.color), 0, ALTO_SUELO + 2.6, .72));
  for (let x = -1.8; x <= 1.8; x += .45) g.add(caja(.08, 1.2, .08, color("#c6cfe4"), x, ALTO_SUELO + 1.6, .72));
  g.add(caja(.4, .4, .4, color("#e5484d", { emissive: new THREE.Color("#e5484d"), emissiveIntensity: .8 }), -1, ALTO_SUELO + 3.8, -1));
  g.add(caja(.4, .4, .4, color("#0090ff", { emissive: new THREE.Color("#0090ff"), emissiveIntensity: .8 }), 1, ALTO_SUELO + 3.8, -1));
  tablero(g, letrero([{ texto: "COMISARÍA", tam: 70, color: "#fff", banda: d.color }, { texto: "Si solo caes, de visita", tam: 36, peso: 600 }]), { x: 0, z: 2.5, ancho: 3.6, alto: 1.3, y: .5 });
}
function parque(g, d) {
  g.add(caja(2.2, .2, 2.2, M.piedra, 0, ALTO_SUELO + .1, -.6));
  g.add(caja(1.4, .5, 1.4, M.piedra, 0, ALTO_SUELO + .35, -.6));
  g.add(caja(1, .2, 1, M.agua, 0, ALTO_SUELO + .55, -.6));
  for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, .9], [2.2, .9]]) arbol(g, x, z, 1.2 + Math.abs(x) * .1);
  g.add(caja(1.6, .3, .5, M.madera, 0, ALTO_SUELO + .45, 1.4));
  tablero(g, letrero([{ texto: "PARQUE CENTRAL", tam: 52, color: "#fff", banda: d.color }, { texto: "Descansa, no pasa nada", tam: 36, peso: 600 }]), { x: 0, z: 2.6, ancho: 3.4, alto: 1.2, y: .6 });
}
function aLaComisaria(g, d) {
  g.add(caja(.4, 4, .4, M.piedra, 0, ALTO_SUELO + 2, 0));
  g.add(caja(.7, .5, .7, color("#e5484d", { emissive: new THREE.Color("#e5484d"), emissiveIntensity: .9 }), 0, ALTO_SUELO + 4.2, 0));
  tablero(g, letrero([{ texto: "¡A LA COMISARÍA!", tam: 54, color: "#fff", banda: d.color }, { texto: "Vas sin cobrar Salida", tam: 38, peso: 600 }]), { x: 0, z: 2.5, ancho: 3.8, alto: 1.3, y: .6 });
  arbol(g, -2.2, -2.2); arbol(g, 2.2, -2.2);
}
const ESQUINAS = { S: salida, K: comisaria, P: parque, A: aLaComisaria };

// ---------- Contrato público ----------
export function crearCasilla(i, opciones = {}) {
  const d = DATOS[i], g = new THREE.Group();
  g.name = `casilla-${i}`;
  g.userData.indice = i;
  suelo(g);
  if (d.tipo === "calle") calle(g, d);
  else if (d.tipo === "metro") estacion(g, d);
  else if (d.tipo === "esquina") ESQUINAS[d.letra](g, d);
  else quiosco(g, d);
  actualizarCasilla(g, opciones);
  return g;
}

export function actualizarCasilla(g, opciones = {}) {
  const i = g.userData.indice, d = DATOS[i];
  if (d.tipo === "calle") pintarCalle(g, d, i, opciones);
  else if (d.tipo === "metro") {
    g.userData.marca?.removeFromParent();
    if (opciones.dueno !== undefined && opciones.dueno >= 0) {
      const marca = caja(6, .14, .12, color(opciones.color, { emissive: new THREE.Color(opciones.color), emissiveIntensity: .25 }), 0, ALTO_SUELO + .07, 2.94);
      g.add(marca); g.userData.marca = marca;
    }
  }
}
