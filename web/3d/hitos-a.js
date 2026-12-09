// Lo que muestra la foto de cada carta, en bloques: Puerto Viejo, Barrio Jardín, Distrito Arte y Mercado Mayor.
// Cada función recibe el lienzo del lote; la franja de adelante (z > 1.1) queda libre para el letrero y las casas.
import { c, M } from "./hitos-base.js";

// 0 · Calle del Muelle: muelle de madera, bote pesquero azul, grúa roja, barriles y cajas.
function muelle(L) {
  L.agua(6, 3.4, 0, -1.3);
  L.caja(1.5, .12, 3.8, M.madera, 1.3, .05, -1);
  for (const z of [-2.6, -1.4, -.2]) for (const x of [.6, 2]) L.caja(.14, .5, .14, M.tronco, x, -.35, z);
  L.caja(2.6, .55, 1, c("#2f5fa7"), -1.1, -.05, -1.6);
  L.caja(2.6, .12, 1.02, c("#f4f1e8"), -1.1, .45, -1.6);
  L.caja(.9, .55, .7, c("#f4f1e8"), -1.6, .55, -1.6);
  L.caja(.07, 1.8, .07, M.tronco, -.6, .55, -1.6);
  L.caja(1, .05, .05, M.tronco, -.6, 1.9, -1.6);
  L.caja(.25, 2.4, .25, c("#c8392b"), 2.2, .15, -2.4);
  L.caja(1.9, .2, .2, c("#c8392b"), 1.4, 2.4, -2.4);
  L.caja(.03, .9, .03, c("#333"), .6, 1.5, -2.4);
  L.caja(.4, .3, .4, M.madera, .6, 1.2, -2.4);
  for (const [x, z] of [[1.9, .3], [2.3, -.1], [1.9, -.5]]) L.cil(.18, .42, c("#8a5a34"), x, .17, z, 8);
  L.caja(.45, .35, .45, M.madera, .8, .17, .4);
}

// 1 · Callejón de las Redes: casas angostas de colores, puertas pintadas, red colgada de lado a lado y matas.
function redes(L) {
  L.piso(6, 3.6, M.piedra, 0, -.9);
  [["#e8c87a", "#2a9d8f"], ["#d98a6a", "#e9c46a"], ["#f1e3c6", "#c8553d"]].forEach(([pared, puerta], k) =>
    L.casa({ x: -2 + k * 2, z: -1.9, ancho: 1.9, fondo: 2, alto: 2.2, pared, techo: "#b5543c", puerta }));
  L.caja(5.6, .04, .04, c("#6b5b45"), 0, 2.3, -.4);
  for (const x of [-2, -1, 0, 1, 2]) L.caja(.7, .8, .03, c(x % 2 ? "#8c7a5b" : "#a8977a"), x, 1.5, -.4);
  for (const x of [-2.6, -.9, 1.1, 2.6]) { L.cil(.18, .3, c("#b5543c"), x, 0, -.6, 8); L.caja(.32, .3, .32, c("#d1453b"), x, .3, -.6); }
}

// 2 · Puerto Viejo: casas de colores sobre el malecón, faro rojo y blanco, botes en el agua.
function puerto(L) {
  L.agua(2.2, 4.2, 1.9, -.9);
  L.piso(3.8, 4.2, M.piedra, -1.1, -.9);
  ["#e07a2f", "#c8553d", "#e9c46a", "#4d7ea8"].forEach((pared, k) =>
    L.casa({ x: -2.5 + k * .95, z: -2.1, ancho: .9, fondo: 1.4, alto: 2 - (k % 2) * .4, pared, techo: "#8c3b2b", alero: .4 }));
  L.caja(1.1, .4, 1.1, M.piedra, 2.1, 0, -2.4);
  for (let k = 0; k < 4; k++) L.cil(.32 - k * .02, .65, c(k % 2 ? "#c8392b" : "#fbfaf5"), 2.1, .4 + k * .65, -2.4, 10);
  L.cil(.26, .35, brilloFaro(), 2.1, 3, -2.4, 8);
  L.cono(.32, .4, c("#c8392b"), 2.1, 3.35, -2.4, 8);
  for (const [x, z, col] of [[1.6, -.6, "#c8392b"], [2.3, .4, "#2f5fa7"]]) { L.caja(.5, .3, 1.1, c(col), x, -.02, z); L.caja(.4, .2, .4, c("#fbfaf5"), x, .28, z - .1); }
}
const brilloFaro = () => c("#fff3c4", { emissive: "#ffd97a", emissiveIntensity: .7 });

// 3 · Calle Guayacán: casa blanca con reja y guayacanes amarillos en flor.
function guayacan(L) {
  L.casa({ x: -1.2, z: -1.9, ancho: 3, fondo: 2, alto: 2, pared: "#f4f1e8", techo: "#59606b" });
  L.baranda(-2.8, 1.4, -.5, .5, c("#fbfaf5"));
  for (const [x, z, a] of [[1.9, -2, 1.6], [.6, -.2, 1.3], [2.3, .2, 1.1], [-2.4, 0, 1.2]]) L.arbol(x, z, { alto: a, copa: "#f2c23a", ancho: 1.5 });
  L.piso(5, .8, c("#f5d76e"), .2, .6);
}

// 4 · Pasaje Orquídea: pasaje entre muros con balcones, arcos cubiertos de flores moradas y una mesita.
function orquidea(L) {
  L.piso(2.2, 4.4, M.piedra, 0, -.9);
  for (const s of [-1, 1]) {
    L.caja(1.8, 2.6, 4, c("#efe3c8"), s * 2.1, 0, -1);
    for (const z of [-2.4, -1, .4]) { L.caja(.08, .5, .9, c("#2b2f38"), s * 1.17, 1.4, z); L.caja(.3, .25, .9, c("#8e4ec6"), s * 1.05, 1.9, z); }
  }
  for (const z of [-2.6, -1.6, -.6, .4]) {
    L.caja(2.4, .25, .3, c("#5f9a4c"), 0, 2.4, z);
    L.caja(2.2, .3, .3, c(z % 1 ? "#a56ad6" : "#c77dff"), 0, 2.15, z);
  }
  for (const z of [-2.1, -1.1]) L.caja(.25, .4, .25, c("#d6409f"), 0, 1.75, z);
  L.cil(.3, .05, c("#2b2f38"), .3, .55, .2, 10);
  L.cil(.05, .55, c("#2b2f38"), .3, 0, .2, 6);
}

// 5 · Barrio Jardín: casona rosada con balcones, fuente, árboles en flor y canteros.
function jardin(L) {
  L.casa({ x: 0, z: -2.1, ancho: 3.8, fondo: 1.6, alto: 2.2, pared: "#e8b4b8", techo: "#6d7480" });
  L.caja(3.8, .08, .35, c("#fbfaf5"), 0, 1.1, -1.2);
  L.baranda(-1.8, 1.8, -1.05, 1.5, c("#fbfaf5"));
  L.piso(5, 2.2, c("#6aa84f"), 0, -.1);
  L.cil(.6, .3, M.piedra, 0, 0, -.2, 12);
  L.cil(.5, .06, M.agua, 0, .28, -.2, 12);
  L.cil(.08, .6, M.piedra, 0, .3, -.2, 6);
  L.arbol(-2.2, -.3, { alto: 1.1, copa: "#f4a6c0", ancho: 1.3 });
  L.arbol(2.2, -.3, { alto: 1.2, copa: "#f5f0e6", ancho: 1.3 });
  for (const [x, col] of [[-1.2, "#f2c23a"], [1.2, "#8e4ec6"]]) L.caja(.9, .2, .5, c(col), x, 0, .7);
}

// 6 · Calle del Mural: teatro con columnas, frontón y marquesina roja, entre edificios con murales.
function arte(L) {
  L.caja(2.6, 2.4, 2, c("#efe3c8"), 0, 0, -1.8);
  L.techo(2.7, .6, .5, c("#efe3c8"), 0, 2.4, -.85);
  for (const x of [-1, -.35, .35, 1]) L.cil(.1, 1.8, c("#fbfaf5"), x, .1, -.7, 8);
  L.caja(2.7, .2, .4, c("#fbfaf5"), 0, 1.9, -.75);
  L.caja(2, .35, .5, c("#c0392b"), 0, 1.1, -.55);
  L.caja(.8, .9, .05, c("#5a2a1e"), 0, 0, -.79);
  L.caja(1.5, 2.8, 2, c("#7b5ea7"), -2.2, 0, -1.8);
  L.caja(.8, 1.2, .04, c("#f2c23a"), -2.2, .9, -.79);
  L.caja(.4, .4, .05, c("#e07a2f"), -2.2, 1.3, -.77);
  L.caja(1.5, 2.2, 2, c("#3fa7a0"), 2.2, 0, -1.8);
  L.caja(.9, .9, .04, c("#f5d76e"), 2.2, .9, -.79);
  L.arbol(-2, .3, { alto: 1, ancho: 1.1 });
}

// 7 · Pasaje del Taller: talleres abiertos con techo de teja, estantes con cerámica azul y blanca, cuadros.
function taller(L) {
  L.piso(6, 1.4, M.piedra, 0, .2);
  for (const x of [-1.5, 1.5]) {
    L.caja(2.8, 1.8, .2, c("#e9dcc0"), x, 0, -2.7);
    for (const s of [-1, 1]) L.caja(.15, 1.8, 2, c("#e9dcc0"), x + s * 1.33, 0, -1.8);
    L.techo(3, .6, 2.6, c("#a65a3a"), x, 1.8, -1.7);
    L.caja(2.4, .1, .5, M.madera, x, .8, -2.3);
    for (let k = 0; k < 4; k++) L.cil(.14, .35, c(k % 2 ? "#2f5fa7" : "#f4f1e8"), x - .9 + k * .6, .9, -2.3, 8);
    L.cil(.25, .5, c("#2f5fa7"), x + .6, 0, -.9, 8);
    L.cil(.2, .35, c("#c97a4a"), x - .7, 0, -.8, 8);
  }
  L.caja(.6, .5, .05, c("#5fa040"), 0, .4, -.3);
  L.caja(.6, .5, .05, c("#4d7ea8"), .1, .5, .1);
}

// 8 · Avenida Paleta: casas en hilera con los colores del arcoíris, palmeras y el letrero de la paleta.
function paleta(L) {
  ["#d1453b", "#e07a2f", "#f2c23a", "#5fa040", "#2f9cd6", "#7b5ea7"].forEach((pared, k) =>
    L.casa({ x: -2.5 + k, z: -1.9, ancho: 1, fondo: 2, alto: 2.2 - (k % 2) * .3, pared, techo: null, alero: 0 }));
  for (const x of [-2.2, 1.2]) L.palma(x, -.4, 2.8);
  L.caja(.08, 2.4, .08, c("#22262e"), 2.4, 0, -.4);
  L.caja(.7, .05, .05, c("#22262e"), 2.1, 2.3, -.4);
  L.caja(.8, .55, .06, c("#d4a76a"), 1.85, 1.65, -.4);
  ["#d1453b", "#2f9cd6", "#f2c23a", "#5fa040"].forEach((col, k) => L.caja(.12, .12, .04, c(col), 1.6 + k * .16, 1.85 - (k % 2) * .15, -.36));
}

// 9 · Calle de la Plaza: plaza de mercado amarilla con arcos y cúpula, puestos de toldo naranja con fruta.
function mercado(L) {
  L.caja(4.6, 1.8, 2, c("#e9c46a"), 0, 0, -1.9);
  for (let k = 0; k < 5; k++) L.caja(.55, 1.1, .05, c("#7a5432"), -1.8 + k * .9, 0, -.88);
  L.techo(4.8, .6, 2.2, c("#b5543c"), 0, 1.8, -1.9);
  L.cil(.45, .5, c("#e9c46a"), 0, 2.2, -1.9, 10);
  L.cupula(.48, c("#b5543c"), 0, 2.7, -1.9);
  for (const x of [-1.8, 0, 1.8]) {
    for (const s of [-1, 1]) L.caja(.06, 1.1, .06, M.tronco, x + s * .6, 0, .2);
    for (let k = 0; k < 4; k++) L.caja(.3, .06, .9, c(k % 2 ? "#fbfaf5" : "#e07a2f"), x - .45 + k * .3, 1.1, .2);
    L.caja(1.2, .4, .7, M.madera, x, 0, .2);
    L.fruta(x, .2, .4);
  }
  L.palma(2.5, -.6, 2.6);
}

// 10 · Calle de las Frutas: carretas de fruta bajo sombrillas de rayas.
function frutas(L) {
  L.piso(6, 3.8, M.piedra, 0, -.9);
  [[-1.8, "#d1453b"], [0, "#5fa040"], [1.8, "#2f5fa7"]].forEach(([x, col], k) => {
    const z = -1.6 + (k % 2) * .9;
    L.caja(1.4, .2, .9, M.madera, x, .45, z);
    for (const s of [-1, 1]) L.caja(.5, .5, .06, c("#4a3423"), x + s * .5, 0, z + .48);
    L.fruta(x, z - .2, .65); L.fruta(x, z + .2, .65);
    L.sombrilla(x, z, 1.6, col, "#fbfaf5", .95);
  });
  for (const x of [-2.6, 2.6]) L.cil(.22, .3, c("#b08a52"), x, 0, .3, 8);
}

// 11 · Calle del Granero: bodega de ladrillo de varios pisos, cuatro silos blancos, andén de carga y camión.
function granero(L) {
  L.caja(3.2, 2.8, 2.4, M.ladrillo, -1.3, 0, -1.6);
  L.techo(3.3, .5, 2.5, c("#7a3a2a"), -1.3, 2.8, -1.6);
  for (let p = 0; p < 3; p++) for (let k = 0; k < 4; k++) L.caja(.35, .45, .04, c("#2f4560"), -2.5 + k * .8, .35 + p * .85, -.38);
  L.caja(3.2, .5, .8, M.madera, -1.3, 0, -.05);
  for (let k = 0; k < 4; k++) {
    const x = .75 + (k % 2) * .9, z = -2.4 + Math.floor(k / 2) * .9;
    L.cil(.42, 3.4, c("#e6e1d6"), x, 0, z, 12);
    L.cono(.44, .4, c("#c9c3b6"), x, 3.4, z, 12);
  }
  L.caja(1, .55, .6, c("#3f6b3a"), 1.9, .15, .1);
  L.caja(.5, .45, .6, c("#2f5530"), 1.25, .15, .1);
  for (const x of [1.3, 2.2]) L.caja(.34, .34, .64, c("#222"), x, 0, .1);
  L.caja(.4, .35, .4, M.madera, -.1, .5, -.1);
}

// Por el nombre de la foto de la carta (img de cada calle en impresos.js).
export const HITOS_A = { muelle, redes, puerto, guayacan, orquidea, jardin, arte, taller, paleta, mercado, frutas, granero };
