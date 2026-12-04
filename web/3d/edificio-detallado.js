// Edificios de bloques con detalle: pisos marcados, ventanas con marco, puerta con marquesina, balcones y techo con equipos.
import * as THREE from "./three.js";
import { pixel, caja, color, materiales as M } from "./texturas-lote.js";

// Una ventana por bloque: marco, vidrio con reflejo y, a veces, luz encendida. Bordes oscuros como sombra de volumen.
const ESTILOS = {
  ladrillo: { pared: (x, y, azar) => ((y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 7) ? "#cfc6b6" : `hsl(12 46% ${40 + (azar() - .5) * 8}%)`), marco: "#efe8da" },
  concreto: { pared: (x, y, azar) => `hsl(30 8% ${74 + (azar() - .5) * 6}%)`, marco: "#5b6170" },
  vidrio: { pared: (x, y, azar) => `hsl(205 30% ${36 + (azar() - .5) * 5}%)`, marco: "#c9d6e6" },
  madera: { pared: (x, y, azar) => (y % 3 === 2 ? "#6e4b2e" : `hsl(30 42% ${50 + (azar() - .5) * 8}%)`), marco: "#f3ead8" },
  pastel: { pared: (x, y, azar) => `hsl(45 60% ${80 + (azar() - .5) * 5}%)`, marco: "#ffffff" },
};
const cache = new Map();
function texturaPiso(estilo, encendida, semilla) {
  const clave = `${estilo}-${encendida}-${semilla}`;
  if (cache.has(clave)) return cache.get(clave);
  const e = ESTILOS[estilo];
  const t = pixel((g, n, azar) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = e.pared(x, y, azar); g.fillRect(x, y, 1, 1); }
    // Ventana con marco y vidrio que refleja el cielo en diagonal.
    const vx = estilo === "vidrio" ? 1 : 4, vw = estilo === "vidrio" ? 14 : 8, vy = 3, vh = 9;
    g.fillStyle = e.marco; g.fillRect(vx - 1, vy - 1, vw + 2, vh + 2);
    for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
      const reflejo = (x + y) % 7 < 2;
      g.fillStyle = encendida ? (reflejo ? "#fff3c4" : "#ffd97a") : reflejo ? "#d9f0ff" : `hsl(205 55% ${48 + y * 2}%)`;
      g.fillRect(vx + x, vy + y, 1, 1);
    }
    g.fillStyle = e.marco; g.fillRect(vx + vw / 2 - 1, vy, 1, vh);
    // Sombra de volumen en los bordes del bloque.
    g.fillStyle = "#00000026"; g.fillRect(0, 0, n, 1); g.fillRect(0, 0, 1, n); g.fillStyle = "#0000001a"; g.fillRect(0, n - 1, n, 1); g.fillRect(n - 1, 0, 1, n);
  }, 16, semilla);
  cache.set(clave, t);
  return t;
}
// Material de fachada que repite una ventana por bloque a lo ancho y una por piso.
function fachada(estilo, ancho, pisos, semilla) {
  const mats = [];
  for (const enc of [false, true]) { const t = texturaPiso(estilo, enc, semilla).clone(); t.needsUpdate = true; t.repeat.set(Math.round(ancho), pisos); mats.push(new THREE.MeshLambertMaterial({ map: t })); }
  return mats[(semilla % 5 === 0) ? 1 : 0];
}

// edificio({ ancho, fondo, pisos, estilo, acento, semilla }) -> Group con la base en y = 0 y el frente hacia +Z.
export function edificio({ ancho = 3, fondo = 3, pisos = 3, estilo = "concreto", acento = "#0090ff", semilla = 1 }) {
  const g = new THREE.Group(), alto = pisos;
  const cara = fachada(estilo, ancho, pisos, semilla), lado = fachada(estilo, fondo, pisos, semilla + 1);
  const techoMat = M.piedra;
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), [lado, lado, techoMat, techoMat, cara, cara]);
  cuerpo.position.y = alto / 2; cuerpo.castShadow = cuerpo.receiveShadow = true; g.add(cuerpo);
  const banda = color(ESTILOS[estilo].marco);
  // Pisos marcados con una cornisa delgada.
  for (let p = 1; p < pisos; p++) g.add(caja(ancho + .08, .08, fondo + .08, banda, 0, p, 0));
  g.add(caja(ancho + .2, .2, fondo + .2, banda, 0, alto + .1, 0));
  // Parapeto del techo.
  for (const [w, d, x, z] of [[ancho, .12, 0, -fondo / 2 + .06], [ancho, .12, 0, fondo / 2 - .06], [.12, fondo, -ancho / 2 + .06, 0], [.12, fondo, ancho / 2 - .06, 0]]) g.add(caja(w, .3, d, techoMat, x, alto + .35, z));
  // Puerta con marquesina del color de acento.
  const puerta = color("#4a3423");
  g.add(caja(.8, .9, .06, puerta, 0, .45, fondo / 2 + .02));
  g.add(caja(1.3, .08, .5, color(acento), 0, 1.02, fondo / 2 + .25));
  // Balcones en los pisos altos.
  if (pisos >= 3) for (let p = 2; p < pisos; p += 2) {
    g.add(caja(ancho * .5, .08, .4, banda, -ancho * .2, p, fondo / 2 + .2));
    g.add(caja(ancho * .5, .25, .04, color("#2b2f38"), -ancho * .2, p + .15, fondo / 2 + .4));
  }
  // Techo: tanque de agua, aires acondicionados y antena.
  if (pisos >= 2) {
    g.add(caja(.6, .5, .6, color("#8a6a4a"), ancho / 2 - .6, alto + .6, -fondo / 2 + .6));
    g.add(caja(.7, .06, .7, color("#5b4632"), ancho / 2 - .6, alto + .88, -fondo / 2 + .6));
    for (let k = 0; k < Math.min(3, pisos - 1); k++) g.add(caja(.4, .25, .3, color("#c9ccd2"), -ancho / 2 + .5 + k * .55, alto + .33, fondo / 2 - .45));
    g.add(caja(.06, 1.2, .06, color("#9aa0aa"), -ancho / 2 + .4, alto + .8, -fondo / 2 + .4));
  }
  return g;
}

// Materiales por barrio, en el orden del tablero.
export const ESTILO_BARRIO = ["ladrillo", "madera", "pastel", "ladrillo", "concreto", "pastel", "vidrio", "concreto"];
export { M };
