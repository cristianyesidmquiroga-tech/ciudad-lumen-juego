// Parque Lumen: el centro del anillo es un parque con pasto, caminos en cruz, una plaza redonda con fuente,
// flores, faroles, bancas y árboles; en cada cuarto hay algo distinto: el letrero de la ciudad mirando a la
// Salida, un lago con puente, un parque infantil y una glorieta. Todo se funde por material para dibujar rápido.
import * as THREE from "./three.js";
import { lienzo, fundir, c, M } from "./hitos-base.js";
import { texturas, letrero, mat } from "./texturas-lote.js";

const FLORES = ["#e5484d", "#ffc53d", "#8e4ec6", "#d6409f", "#fbfaf5", "#f76b15"];

// crearParque arma el parque sobre la plaza (alto: su superficie) y devuelve dónde van los árboles.
export function crearParque(escena, lado, alto) {
  const g = new THREE.Group(), L = lienzo(g), arboles = [], medio = lado / 2, camino = 3;
  // Pasto con su textura repetida y una franja de acera alrededor.
  const pasto = texturas.pasto.clone();
  pasto.repeat.set(lado - 4, lado - 4);
  pasto.needsUpdate = true;
  const verde = new THREE.Mesh(new THREE.BoxGeometry(lado - 4, .06, lado - 4), mat(pasto));
  verde.position.y = alto + .03;
  verde.receiveShadow = true;
  escena.add(verde);

  const piedra = c("#d9d2c3"), borde = c("#b9b1a2");
  // Caminos en cruz del borde a la plaza del centro, con bordillo.
  for (const giro of [0, 1]) {
    const w = giro ? camino : lado - 4, d = giro ? lado - 4 : camino;
    L.caja(w, .08, d, piedra, 0, .04, 0);
  }
  L.cil(9, .1, piedra, 0, .04, 0, 32);
  L.cil(9.3, .06, borde, 0, .02, 0, 32);

  // Fuente: taza grande, agua, dos pisos y chorros.
  L.cil(4.2, .7, borde, 0, .1, 0, 24);
  L.cil(3.8, .1, M.agua, 0, .72, 0, 24);
  L.cil(.8, 1.6, piedra, 0, .1, 0, 12);
  L.cil(1.8, .25, borde, 0, 1.7, 0, 16);
  L.cil(1.6, .08, M.agua, 0, 1.92, 0, 16);
  L.cil(.35, 1, piedra, 0, 1.9, 0, 8);
  L.bola(.45, piedra, 0, 2.8, 0);
  const chorro = c("#dff3ff", { transparent: true, opacity: .75 });
  L.caja(.12, 1.4, .12, chorro, 0, 3.6, 0);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    L.caja(.08, .9, .08, chorro, Math.cos(a) * 2.6, .8, Math.sin(a) * 2.6);
  }

  // Flores en canteros a los lados de los caminos, faroles y bancas cada tanto.
  for (let d = 12; d < medio - 4; d += 6) for (const s of [-1, 1]) for (const eje of [0, 1]) {
    const x = eje ? s * d : 0, z = eje ? 0 : s * d, lx = eje ? 0 : 1, lz = eje ? 1 : 0;
    for (const lado2 of [-1, 1]) {
      const fx = x + lx * lado2 * 2.6, fz = z + lz * lado2 * 2.6;
      L.caja(eje ? 3 : 1.2, .25, eje ? 1.2 : 3, c("#6b4a2e"), fx, .04, fz);
      for (let f = -1; f <= 1; f++) L.caja(.5, .3, .5, c(FLORES[(Math.abs(d) + f + lado2 + 6) % FLORES.length]), fx + (eje ? f * .9 : 0), .25, fz + (eje ? 0 : f * .9));
      arboles.push([x + lx * lado2 * 4.6, z + lz * lado2 * 4.6]);
    }
    L.farol(x + lx * 1.9, z + lz * 1.9, 2.2);
    L.caja(eje ? 1.6 : .5, .12, eje ? .5 : 1.6, M.madera, x - lx * 1.9, .45, z - lz * 1.9);
    L.caja(eje ? 1.6 : .1, .4, eje ? .1 : 1.6, M.madera, x - lx * 2.15, .5, z - lz * 2.15);
  }
  // Faroles alrededor de la plaza redonda.
  for (let k = 0; k < 8; k++) L.farol(Math.cos(k * Math.PI / 4 + .39) * 8.4, Math.sin(k * Math.PI / 4 + .39) * 8.4, 2.4);

  const q = medio / 2 + 1;
  // Cuarto de la Salida (+x, +z): letrero grande de la ciudad mirando hacia allá.
  const cartel = new THREE.Mesh(new THREE.BoxGeometry(10, 2.6, .3), [M.madera, M.madera, M.madera, M.madera,
    mat(letrero([{ texto: "CIUDAD LUMEN", tam: 92, color: "#fff", banda: "#1c2b4b" }, { texto: "Compra, construye y cobra", tam: 40, peso: 700 }], { borde: "#ffd23f" })), M.madera]);
  cartel.position.set(q, alto + 3.2, q);
  cartel.rotation.y = Math.PI / 4;
  cartel.castShadow = true;
  escena.add(cartel);
  for (const s of [-1, 1]) L.caja(.3, 2, .3, M.madera, q + s * 3.2, 0, q - s * 3.2);
  for (let k = 0; k < 7; k++) L.caja(1, .3, 1, c(FLORES[k % FLORES.length]), q - 4 + k * 1.3 + 1.2, .04, q + 4 - k * 1.3 + 1.2);

  // Cuarto (-x, +z): lago con borde de piedra, puente de madera, patos y sauces.
  L.caja(16, .12, 12, borde, -q, .04, q);
  L.caja(15, .1, 11, M.agua, -q, .1, q);
  L.caja(2, .25, 12.6, M.madera, -q + 2, .3, q);
  for (const s of [-1, 1]) L.caja(.1, .45, 12.6, M.madera, -q + 2 + s * .95, .55, q);
  for (const [x, z] of [[-q - 4, q - 2], [-q - 2, q + 3], [-q + 5, q + 2], [-q - 5, q + 3.5]]) {
    L.caja(.45, .3, .6, c("#fbfaf5"), x, .15, z);
    L.caja(.2, .2, .2, c("#fbfaf5"), x, .45, z - .25);
    L.caja(.12, .06, .15, c("#f2c23a"), x, .48, z - .42);
  }
  for (const [x, z] of [[-q - 9, q - 5], [-q + 8, q + 5]]) L.sauce(x, z, 2, 2.6);

  // Cuarto (-x, -z): parque infantil con resbaladero, columpios y arenero.
  L.caja(12, .1, 10, M.arena, -q, .04, -q);
  L.caja(2, 2, 2, c("#e5484d"), -q - 3, .1, -q);
  L.caja(1.6, .15, 4, c("#ffc53d"), -q - 3, 1.2, -q + 2.6).rotation.x = .5;
  for (const s of [-1, 1]) L.caja(.15, 2.6, .15, c("#0090ff"), -q + 1 + s * 2, .1, -q - 2);
  L.caja(4.3, .15, .15, c("#0090ff"), -q + 1, 2.7, -q - 2);
  for (const s of [-1, 1]) { L.caja(.03, 1.8, .03, c("#555"), -q + 1 + s * .8, .9, -q - 2); L.caja(.7, .08, .35, c("#e5484d"), -q + 1 + s * .8, .85, -q - 2); }
  L.cil(1.4, .3, c("#30a46c"), -q + 3, .1, -q + 2.5, 12);

  // Cuarto (+x, -z): glorieta de ocho columnas con techo y bancas alrededor.
  L.cil(4, .3, piedra, q, .04, -q, 8);
  for (let k = 0; k < 8; k++) L.cil(.15, 2.6, c("#fbfaf5"), q + Math.cos(k * Math.PI / 4) * 3.4, .34, -q + Math.sin(k * Math.PI / 4) * 3.4, 8);
  L.cono(4.6, 1.8, c("#b5543c"), q, 2.94, -q, 8);
  L.bola(.3, c("#ffd23f"), q, 4.6, -q);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    L.caja(1.8, .12, .5, M.madera, q + Math.cos(a) * 6, .45, -q + Math.sin(a) * 6).rotation.y = -a + Math.PI / 2;
  }

  // Árboles en grupos por los cuartos, lejos del lago, el juego, la glorieta y el letrero.
  let s = 11;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 90 && arboles.length < 120; k++) {
    const x = (azar() - .5) * (lado - 10), z = (azar() - .5) * (lado - 10);
    const lejos = Math.abs(x) > 4.5 && Math.abs(z) > 4.5 && Math.hypot(x, z) > 12;
    const libreDeCosas = Math.hypot(Math.abs(x) - q, Math.abs(z) - q) > 9;
    if (lejos && libreDeCosas) arboles.push([x, z]);
  }

  const fundido = fundir(g);
  fundido.position.y = alto;
  escena.add(fundido);
  return arboles;
}

