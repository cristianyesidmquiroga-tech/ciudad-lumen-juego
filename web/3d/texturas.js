import * as THREE from "./three.js";

// Texturas pixeladas propias, pintadas en canvas: un cuadro de 16 x 16 es un bloque (o un piso de fachada).
const TAM = 16;

export function semilla(s) {
  let x = s >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

function tono(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function textura(pintar, s = 1) {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = TAM;
  const g = lienzo.getContext("2d");
  pintar(g, semilla(s));
  const t = new THREE.CanvasTexture(lienzo);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function ruido(g, azar, base, variacion, x = 0, y = 0, w = TAM, h = TAM) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      g.fillStyle = tono(base, 1 - variacion / 2 + azar() * variacion);
      g.fillRect(i, j, 1, 1);
    }
  }
}

function ladrillos(g, azar, base) {
  ruido(g, azar, base, 0.18);
  g.fillStyle = tono(base, 0.62);
  for (let y = 3; y < TAM; y += 4) g.fillRect(0, y, TAM, 1);
  for (let y = 0; y < TAM; y += 4) {
    const corrido = (y / 4) % 2 ? 2 : 6;
    for (let x = corrido; x < TAM; x += 8) g.fillRect(x, y, 1, 3);
  }
}

// ventana con marco, vidrio con reflejo en diagonal y alféizar: lo que hace que la fachada se vea real.
function ventana(g, azar, marco, vidrio, x, y, w, h) {
  g.fillStyle = marco;
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const brillo = (i + (h - j)) / (w + h);
      g.fillStyle = tono(vidrio, 0.75 + brillo * 0.55 + azar() * 0.06);
      g.fillRect(x + i, y + j, 1, 1);
    }
  }
  g.fillStyle = marco;
  g.fillRect(x + Math.floor(w / 2), y, 1, h);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(x - 1, y + h + 1, w + 2, 1);
}

const FACHADAS = {
  ladrillo: { pared: (g, a) => ladrillos(g, a, "#9a4a32"), marco: "#e8e2d4", vidrio: "#5d7f96" },
  concreto: { pared: (g, a) => ruido(g, a, "#b9b4aa", 0.12), marco: "#55524c", vidrio: "#6f93a8" },
  crema: { pared: (g, a) => ruido(g, a, "#e3d3b0", 0.1), marco: "#7a5b3a", vidrio: "#4f7488" },
  vidrio: { pared: (g, a) => ruido(g, a, "#2f4756", 0.08), marco: "#8fa3ad", vidrio: "#7fb2cc" },
  gris: { pared: (g, a) => ruido(g, a, "#7d8287", 0.14), marco: "#2b2e31", vidrio: "#90aec0" },
};

export const tiposFachada = Object.keys(FACHADAS);

// fachada: un piso con su ventana; las torres de vidrio llevan ventanal de piso a techo.
export function fachada(tipo) {
  const f = FACHADAS[tipo];
  return textura((g, a) => {
    f.pared(g, a);
    if (tipo === "vidrio") ventana(g, a, f.marco, f.vidrio, 1, 1, 14, 12);
    else ventana(g, a, f.marco, f.vidrio, 4, 3, 8, 8);
    g.fillStyle = "rgba(0,0,0,0.18)";
    g.fillRect(0, TAM - 1, TAM, 1);
  }, tipo.length * 7);
}

// planta baja: vitrina de local, con marquesina oscura arriba.
export function vitrina() {
  return textura((g, a) => {
    ruido(g, a, "#3a3f44", 0.1);
    ventana(g, a, "#1f2326", "#8db7c9", 1, 4, 14, 10);
    g.fillStyle = "#c8a050";
    g.fillRect(0, 0, TAM, 2);
  }, 99);
}

export const pasto = () => textura((g, a) => {
  ruido(g, a, "#4f8f3a", 0.3);
  g.fillStyle = "#6fae4c";
  for (let k = 0; k < 10; k++) g.fillRect(Math.floor(a() * TAM), Math.floor(a() * TAM), 1, 2);
}, 3);

export const asfalto = () => textura((g, a) => ruido(g, a, "#3b3d40", 0.22), 5);

export const acera = () => textura((g, a) => {
  ruido(g, a, "#a9a49a", 0.12);
  g.fillStyle = "#86817a";
  g.fillRect(0, 0, TAM, 1);
  g.fillRect(0, 0, 1, TAM);
}, 8);

export const techo = () => textura((g, a) => {
  ruido(g, a, "#6b6762", 0.16);
  g.fillStyle = "#5a5652";
  g.fillRect(0, 7, TAM, 1);
}, 11);

export const hojas = () => textura((g, a) => {
  ruido(g, a, "#3d7a2f", 0.35);
  g.fillStyle = "#2c5c22";
  for (let k = 0; k < 12; k++) g.fillRect(Math.floor(a() * TAM), Math.floor(a() * TAM), 2, 1);
}, 13);

export const tronco = () => textura((g, a) => {
  ruido(g, a, "#6b4a2b", 0.2);
  g.fillStyle = "#4e351e";
  for (let x = 2; x < TAM; x += 5) g.fillRect(x, 0, 1, TAM);
}, 17);

// linea: asfalto con la línea discontinua amarilla del centro de la calle.
export const linea = () => textura((g, a) => {
  ruido(g, a, "#3b3d40", 0.22);
  g.fillStyle = "#e6c34a";
  g.fillRect(7, 0, 2, 9);
}, 19);
