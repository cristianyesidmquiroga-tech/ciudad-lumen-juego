// Lo que muestra la foto de cada carta, en bloques: Ciudad Universitaria, La Ribera, Centro Financiero y Las Colinas.
// Cada función recibe el lienzo del lote; la franja de adelante (z > 1.1) queda libre para el letrero y las casas.
import { c, vidrio, brillo, M } from "./hitos-base.js";

// Columnata clásica: escalinata, columnas, cornisa y frontón.
function templo(L, { x = 0, z = -1.6, ancho = 3, fondo = 2, alto = 1.8, piedra = "#e7e1d2", columnas = 6 }) {
  L.caja(ancho + .4, .25, fondo + .5, c("#cfc8b8"), x, 0, z);
  L.caja(ancho, alto, fondo * .7, c(piedra), x, .25, z - fondo * .15);
  for (let k = 0; k < columnas; k++) L.cil(.11, alto - .2, c("#f4f1e8"), x - ancho / 2 + .2 + k * (ancho - .4) / (columnas - 1), .25, z + fondo / 2 - .1, 8);
  L.caja(ancho + .1, .25, fondo + .1, c(piedra), x, alto + .05, z);
  L.techo(ancho + .1, .55, fondo + .1, c(piedra), x, alto + .3, z);
}

// 12 · Calle del Campus: edificio de ladrillo con toldo verde, mesas de café, árbol grande y prado.
function campus(L) {
  L.piso(6, 3.8, c("#6aa84f"), 0, -.9);
  L.caja(2.8, 2.4, 1.8, M.ladrillo, -1.4, 0, -2);
  for (let k = 0; k < 3; k++) L.caja(.4, .6, .04, c("#2f4560"), -2.3 + k * .9, 1.3, -1.09);
  L.caja(2.6, .08, .9, c("#2f7a4a"), -1.4, 1, -.7);
  for (const x of [-2.2, -.9]) { L.cil(.25, .05, c("#fbfaf5"), x, .55, -.4, 10); L.cil(.04, .55, c("#555"), x, 0, -.4, 6); }
  L.piso(1, 3.8, M.piedra, .6, -.9);
  L.arbol(2, -1.6, { alto: 1.7, copa: "#3f7d3a", ancho: 2 });
  L.caja(.6, .35, .08, c("#c8392b"), 1, 0, .2);
}

// 13 · Avenida Biblioteca: edificio clásico con cúpula verde y torre de reloj de ladrillo.
function universidad(L) {
  templo(L, { x: -.6, z: -1.7, ancho: 3.2, fondo: 2, alto: 1.8 });
  L.cil(.7, .4, c("#e7e1d2"), -.6, 2.6, -1.9, 14);
  L.cupula(.72, c("#5aa89a"), -.6, 3, -1.9);
  L.caja(.8, 3.6, .8, M.ladrillo, 2.1, 0, -2.1);
  for (const [dx, dz] of [[0, .41], [.41, 0]]) L.caja(dx ? .04 : .45, .45, dz ? .04 : .45, c("#fbfaf5"), 2.1 + dx, 2.9, -2.1 + dz);
  L.cono(.6, 1, c("#6d3b2b"), 2.1, 3.6, -2.1, 4);
  L.arbol(2.2, -.2, { alto: 1, ancho: 1.1 });
  L.arbol(-2.6, -.1, { alto: 1, ancho: 1 });
}

// 14 · Calle de los Laboratorios: edificio de vidrio, observatorio con cúpula blanca e invernadero junto a un estanque.
function laboratorios(L) {
  L.caja(3.6, 1.8, 1.9, vidrio("#8fc8ee"), -1, 0, -1.9);
  for (let p = 0; p <= 2; p++) L.caja(3.7, .07, 2, c("#f4f1e8"), -1, p * .88, -1.9);
  for (let k = 0; k <= 4; k++) L.caja(.07, 1.8, 2, c("#f4f1e8"), -2.8 + k * .9, 0, -1.9);
  L.cil(.6, .6, c("#f4f1e8"), .2, 1.8, -2.2, 12);
  L.cupula(.62, c("#fbfaf5"), .2, 2.4, -2.2);
  L.caja(.15, .3, .7, c("#2b2f38"), .2, 2.7, -2);
  L.caja(1.6, .9, 1.2, vidrio("#c9ecd8"), 2, 0, -.9);
  L.techo(1.7, .5, 1.3, vidrio("#c9ecd8"), 2, .9, -.9);
  L.agua(1.8, .9, -.8, .3);
}

// 15 · Malecón del Río: paseo junto al agua con baranda, faroles, banca y carrito de helados con sombrilla.
function malecon(L) {
  L.agua(6, 2.6, 0, -1.7);
  L.piso(6, 1.6, M.piedra, 0, .3);
  L.baranda(-2.9, 2.9, -.4, .5);
  for (const x of [-1.6, 1.6]) L.farol(x, -.3, 1.9);
  L.caja(1.1, .1, .35, M.madera, .3, .35, .1);
  L.caja(1.1, .35, .06, M.madera, .3, .4, -.05);
  L.caja(.7, .6, .45, c("#fbfaf5"), 2.3, .1, .5);
  L.sombrilla(2.3, .5, 1.3, "#d1453b", "#fbfaf5", .6);
  L.arbol(-2.5, .4, { alto: 1, ancho: 1.1 });
  L.caja(1, .4, .5, c("#fbfaf5"), -.8, -.02, -2.2);
}

// 16 · Calle Puente: río con puente colgante azul, sauce en la orilla y bote rojo.
function ribera(L) {
  L.agua(6, 3, 0, -1.6);
  for (const x of [-2.2, 2.2]) { L.caja(.3, 2.6, .3, c("#2f5fa7"), x, 0, -1.8); L.caja(.3, .2, .9, c("#2f5fa7"), x, 2.4, -1.8); }
  L.caja(5.4, .15, .7, c("#3d4a5c"), 0, .7, -1.8);
  // Cable principal en curva de torre a torre y tirantes verticales hasta el tablero.
  const cableY = (x) => 1.1 + .28 * x * x;
  for (const s of [-1, 1]) for (let x = -2; x <= 2.01; x += .4) {
    L.caja(.42, .05, .05, c("#9aa0aa"), x, cableY(x), -1.8 + s * .3);
    L.caja(.03, cableY(x) - .85, .03, c("#9aa0aa"), x, .85, -1.8 + s * .3);
  }
  L.caja(.5, .25, 1, c("#c8392b"), 1, -.02, -.8);
  L.sauce(-2, .2, 1.5, 1.8);
  L.farol(.6, .4, 1.6);
}

// 17 · Camino de los Sauces: estanque con patos, sauces llorones y puentecito de madera.
function sauces(L) {
  L.agua(4, 2.4, .6, -1.2);
  L.sauce(-2, -1.8, 1.9, 2.2);
  L.sauce(2.1, -2.3, 1.6, 1.7);
  L.caja(.8, .12, 2.6, M.madera, .6, .25, -1.2);
  for (const s of [-1, 1]) L.caja(.05, .35, 2.6, M.madera, .6 + s * .38, .37, -1.2);
  for (const [x, z] of [[1.6, -.7], [1.9, -1.5], [-.6, -.5]]) { L.caja(.22, .14, .3, c("#fbfaf5"), x, .02, z); L.caja(.08, .06, .1, c("#f2c23a"), x, .1, z + .18); }
  L.piso(1, 1.4, M.arena, -1.6, .4);
}

// 18 · Avenida de las Torres: rascacielos de vidrio azul y la torre de televisión con antena.
function centro(L) {
  [[-2.1, -2, 1.3, 5.5], [-.6, -2.3, 1.2, 7.5], [2.2, -2.1, 1.2, 6.5], [.9, -.8, 1, 4], [-1.8, -.4, 1, 3.2]].forEach(([x, z, a, h], k) => {
    L.caja(a, h, a, vidrio(k % 2 ? "#5b8fc9" : "#3f74b5"), x, 0, z);
    for (let p = 1; p < h; p += 1.1) L.caja(a + .04, .06, a + .04, c("#cfe0f2"), x, p, z);
  });
  L.cil(.14, 7, c("#d7dbe2"), .9, 0, -2.4, 8);
  L.bola(.42, c("#cfd5de"), .9, 5.6, -2.4);
  L.cil(.04, 1.6, c("#e5484d"), .9, 7, -2.4, 6);
  L.caja(.06, .06, .06, brillo("#ff4d4d"), .9, 8.6, -2.4);
}

// 19 · Calle de la Bolsa: fachada clásica gris con seis columnas y frontón, banderas y taxi amarillo.
function bolsa(L) {
  L.caja(4, 2.8, 1.6, c("#cfcbc2"), 0, 0, -2.4);
  templo(L, { x: 0, z: -1.2, ancho: 3.4, fondo: 1.4, alto: 2.2, piedra: "#dcd8cf", columnas: 6 });
  for (const x of [-2.6, 2.6]) { L.caja(.05, 2.4, .05, c("#555"), x, 0, -.3); L.caja(.5, .3, .03, c(x < 0 ? "#2f5fa7" : "#c8392b"), x + .26, 2, -.3); }
  L.caja(1.1, .35, .55, c("#f2c23a"), 1.5, .12, .5);
  L.caja(.6, .25, .5, c("#f2c23a"), 1.45, .47, .5);
  L.caja(1.12, .06, .56, c("#22262e"), 1.5, .3, .5);
}

// 20 · Calle del Cristal: invernadero de cúpula de vidrio, fuente con chorros y torres de cristal detrás.
function cristal(L) {
  for (const [x, h] of [[-2.3, 5], [2.3, 4.2]]) L.caja(1.2, h, 1.2, vidrio("#6fa6d6"), x, 0, -2.4);
  L.cil(1.5, .3, c("#e9e6dd"), 0, 0, -1.9, 16);
  L.cupula(1.45, vidrio("#bfe3f5"), 0, .3, -1.9);
  L.cupula(1.47, c("#f4f1e8", { wireframe: true }), 0, .3, -1.9);
  L.cil(.9, .25, M.piedra, 0, 0, .3, 14);
  L.cil(.8, .06, M.agua, 0, .22, .3, 14);
  for (const [x, z, h] of [[0, .3, 1.2], [-.4, .3, .7], [.4, .3, .7], [0, -.05, .6], [0, .65, .6]]) L.caja(.07, h, .07, c("#dff3ff", { transparent: true, opacity: .8 }), x, .25, z);
}

// 21 · Mirador Alto: colina verde escalonada con casas de techo rojo en las terrazas.
function colinas(L) {
  [[5.6, 3.6, .6, -1.2], [4.4, 2.8, 1.2, -1.5], [3, 2, 1.8, -1.8], [1.6, 1.2, 2.3, -2]].forEach(([w, d, h, z]) => L.caja(w, h, d, c("#5f9a4c"), 0, 0, z));
  for (const [x, y, z] of [[-1.8, .6, -.3], [1.6, 1.2, -.9], [-.9, 1.8, -1.3], [.3, 2.3, -2]]) L.casa({ x, y, z, ancho: .9, fondo: .7, alto: .5, pared: "#f1e3c6", techo: "#c8553d", alero: .3, ventanas: false });
  for (const [x, y, z] of [[2.2, .6, .1], [-2.4, 1.2, -1.8], [1.4, 1.8, -2.3]]) { L.caja(.2, .3, .2, M.tronco, x, y, z); L.cono(.35, 1, c("#2d5a32"), x, y + .3, z, 6); }
}

// 22 · Camino del Bosque: pinos altos a lado y lado de un camino de tierra con un carro antiguo verde.
function bosque(L) {
  L.piso(1.4, 4.2, M.arena, .2, -.9);
  for (const [x, z, a] of [[-2.3, -2.3, 3.2], [-1.3, -1.4, 2.6], [-2.4, -.4, 2.4], [-1.2, .3, 2], [1.7, -2.4, 3.4], [2.5, -1.3, 2.8], [1.5, -.5, 2.2], [2.5, .4, 2.4], [-.3, -2.6, 2.8]]) L.pino(x, z, a);
  L.caja(.7, .3, 1.2, c("#2f6b3a"), .2, .12, -.6);
  L.caja(.6, .3, .6, c("#2f6b3a"), .2, .42, -.7);
  for (const z of [-1.05, -.15]) L.caja(.8, .25, .25, c("#222"), .2, 0, z);
}

// 23 · La Cumbre: montaña de roca con refugio en la cima y teleférico rojo colgado del cable.
function cumbre(L) {
  [[5.4, 3.4, .7, -1.4, "#8a8f99"], [4, 2.6, 1.4, -1.7, "#7c818b"], [2.8, 1.8, 2.2, -1.9, "#8a8f99"], [1.8, 1.4, 2.9, -2.1, "#9aa0aa"]].forEach(([w, d, h, z, col]) => L.caja(w, h, d, c(col), 0, 0, z));
  for (const [x, z] of [[-2.2, -.1], [1.9, -.6], [-1.2, -.9]]) L.caja(.8, .15, .6, c("#5f9a4c"), x, x < -2 ? .7 : 1.4, z);
  L.casa({ x: -.2, z: -2.1, ancho: 1.2, fondo: .9, alto: .7, pared: "#efe3c8", techo: "#6d3b2b", alero: .35, ventanas: false });
  L.caja(.12, 3.2, .12, c("#3d4a5c"), 2.5, 0, .6);
  L.caja(.6, .1, .12, c("#3d4a5c"), 2.5, 3.2, .6);
  // Cable de la cima al poste de abajo, en diagonal; la cabina cuelga en la mitad.
  L.caja(3.8, .03, .03, c("#22262e"), 1.15, 3.25, -.75).rotation.y = -Math.PI / 4;
  L.caja(.03, .35, .03, c("#22262e"), 1.15, 2.9, -.75);
  L.caja(.6, .5, .5, c("#d1453b"), 1.15, 2.4, -.75);
  L.caja(.45, .2, .52, c("#bfe3f5"), 1.15, 2.6, -.75);
}

// Por el nombre de la foto de la carta (img de cada calle en impresos.js).
export const HITOS_B = { campus, universidad, laboratorios, malecon, ribera, sauces, centro, bolsa, cristal, colinas, bosque, cumbre };
