// Texturas pixeladas propias de Ciudad Lumen, generadas en el navegador (sin archivos de terceros).
import * as THREE from "./three.js";

export function pixel(dibujar, n = 16, semilla = 1) {
  const c = document.createElement("canvas"); c.width = c.height = n;
  const g = c.getContext("2d");
  let s = semilla;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  dibujar(g, n, azar);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const ruido = (h, s, l, v) => (g, n, azar) => {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = `hsl(${h} ${s}% ${l + (azar() - .5) * v}%)`; g.fillRect(x, y, 1, 1); }
};
export const texturas = {
  pasto: pixel(ruido(98, 42, 46, 14)),
  tierra: pixel((g, n, azar) => { ruido(28, 38, 36, 12)(g, n, azar); for (let x = 0; x < n; x++) for (let y = 0; y < 3 + Math.floor(azar() * 3); y++) { g.fillStyle = `hsl(98 42% ${44 + (azar() - .5) * 12}%)`; g.fillRect(x, y, 1, 1); } }),
  piedra: pixel(ruido(215, 6, 58, 16)),
  asfalto: pixel(ruido(220, 6, 32, 8)),
  hojas: pixel(ruido(110, 45, 30, 18)),
  tronco: pixel((g, n, azar) => { for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { g.fillStyle = `hsl(28 40% ${(x % 4 === 0 ? 22 : 30) + (azar() - .5) * 6}%)`; g.fillRect(x, y, 1, 1); } }),
  ladrillo: pixel((g, n, azar) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const junta = y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 7; g.fillStyle = junta ? "#d8d2c4" : `hsl(12 48% ${42 + (azar() - .5) * 8}%)`; g.fillRect(x, y, 1, 1); } }),
  madera: pixel((g, n, azar) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = y % 4 === 3 ? "#7a5636" : `hsl(32 45% ${52 + (azar() - .5) * 8}%)`; g.fillRect(x, y, 1, 1); } }),
  agua: pixel(ruido(200, 70, 52, 10)),
  arena: pixel(ruido(42, 55, 72, 8)),
};

// Fachada con ventanas: pared del color pedido y vidrios, algunos encendidos.
const fachadas = new Map();
export function fachada(color, semilla = 3) {
  const clave = `${color}-${semilla}`;
  if (!fachadas.has(clave)) fachadas.set(clave, pixel((g, n, azar) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = color; g.globalAlpha = .9 + azar() * .1; g.fillRect(x, y, 1, 1); }
    g.globalAlpha = 1;
    for (let y = 2; y < n - 1; y += 5) for (let x = 2; x < n - 1; x += 5) { g.fillStyle = azar() < .22 ? "#ffe7a3" : "#8fc4ea"; g.fillRect(x, y, 3, 3); g.fillStyle = "#ffffff55"; g.fillRect(x, y, 1, 1); }
  }, 16, semilla));
  return fachadas.get(clave);
}

// Letrero legible: texto nítido sobre una tabla (aquí sí se suaviza para que se lea de lejos).
export function letrero(lineas, { fondo = "#fbfaf5", borde = "#1c2b4b", ancho = 512, alto = 256 } = {}) {
  const c = document.createElement("canvas"); c.width = ancho; c.height = alto;
  const g = c.getContext("2d");
  g.fillStyle = borde; g.fillRect(0, 0, ancho, alto);
  g.fillStyle = fondo; g.fillRect(10, 10, ancho - 20, alto - 20);
  g.textAlign = "center"; g.textBaseline = "middle";
  const paso = (alto - 20) / (lineas.length + .4);
  lineas.forEach(({ texto, tam = 46, color = "#1c2b4b", peso = 800, banda }, k) => {
    const y = 10 + paso * (k + .7);
    if (banda) { g.fillStyle = banda; g.fillRect(10, y - paso / 2, ancho - 20, paso); }
    g.fillStyle = color; g.font = `${peso} ${tam}px "Exo 2", "Arial Narrow", sans-serif`;
    g.fillText(texto, ancho / 2, y, ancho - 40);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// tarjeta dibuja la misma lámina del tablero: banda del barrio, nombre, foto y precio. La foto llega después y se repinta.
export function tarjeta({ nombre, foto, precio, banda, redonda = false }) {
  const W = 400, H = 520, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const img = new Image();
  function pintar() {
    g.fillStyle = "#1c2b4b"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#fbfaf5"; g.fillRect(8, 8, W - 16, H - 16);
    let y = 8;
    if (banda) { g.fillStyle = banda; g.fillRect(8, 8, W - 16, 86); y += 86; }
    g.textAlign = "center"; g.textBaseline = "top"; g.fillStyle = "#1c2b4b";
    g.font = '700 46px "Exo 2", "Arial Narrow", sans-serif';
    g.fillText(nombre.toUpperCase(), W / 2, y + 16, W - 40);
    const fy = y + 78, fh = H - fy - (precio ? 84 : 24), fw = redonda ? Math.min(fh, W * .66) : W * .84;
    if (img.complete && img.naturalWidth) {
      g.save(); g.beginPath();
      if (redonda) g.arc(W / 2, fy + fh / 2, fw / 2, 0, Math.PI * 2); else g.rect((W - fw) / 2, fy, fw, fh);
      g.clip();
      const r = Math.max(fw / img.naturalWidth, fh / img.naturalHeight), iw = img.naturalWidth * r, ih = img.naturalHeight * r;
      g.drawImage(img, (W - iw) / 2, fy + (fh - ih) / 2, iw, ih);
      g.restore();
    }
    if (precio) { g.fillStyle = "#3b4a66"; g.font = '700 52px "Exo 2", "Arial Narrow", sans-serif'; g.fillText(precio, W / 2, H - 76); }
    t.needsUpdate = true;
  }
  img.onload = pintar;
  img.src = new URL(`../img/${foto}.webp`, import.meta.url).href;
  pintar();
  return t;
}

export const mat = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, ...extra });
export const color = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
export const materiales = {
  bloquePasto: [mat(texturas.tierra), mat(texturas.tierra), mat(texturas.pasto), mat(texturas.tierra), mat(texturas.tierra), mat(texturas.tierra)],
  asfalto: mat(texturas.asfalto), piedra: mat(texturas.piedra), hojas: mat(texturas.hojas), tronco: mat(texturas.tronco),
  ladrillo: mat(texturas.ladrillo), madera: mat(texturas.madera), agua: mat(texturas.agua), arena: mat(texturas.arena),
};
export function caja(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  return m;
}
