import * as THREE from "./three.js";
import { dibujarMapa } from "./mapa.js";

// Tablero digital: velocidad real, barra de revoluciones y marcha, dibujado en un canvas que se actualiza 12 veces por segundo.
// En los carros, las pantallas del modelo pasan a mostrar ese tablero y el mapa de la ciudad.
const ANCHO = 256, ALTO = 128;

export function crearPantalla() {
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const g = lienzo.getContext("2d");
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: textura, toneMapped: false });
  let espera = 0, carro = null;

  // regiones busca en la textura del modelo el rectángulo de cada pantalla: la del piloto y la del centro.
  function regiones(geo, W, H) {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    let x0 = Infinity, x1 = -Infinity;
    for (let i = 0; i < pos.count; i++) { x0 = Math.min(x0, pos.getX(i)); x1 = Math.max(x1, pos.getX(i)); }
    const mitad = (x0 + x1) / 2;
    const caja = () => ({ u0: 1, u1: 0, v0: 1, v1: 0, caja: new THREE.Box3() }), piloto = caja(), centro = caja(), p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const r = pos.getX(i) > mitad ? piloto : centro;
      r.u0 = Math.min(r.u0, uv.getX(i)); r.u1 = Math.max(r.u1, uv.getX(i));
      r.v0 = Math.min(r.v0, uv.getY(i)); r.v1 = Math.max(r.v1, uv.getY(i));
      r.caja.expandByPoint(p.fromBufferAttribute(pos, i));
    }
    const px = (r) => [r.u0 * W, r.v0 * H, (r.u1 - r.u0) * W, (r.v1 - r.v0) * H];
    const t = centro.caja.getSize(p);
    return { piloto: px(piloto), centro: px(centro), aspecto: t.x / Math.hypot(t.y, t.z) };
  }

  function dibujar(kmh, fraccion) {
    g.fillStyle = "#05090c";
    g.fillRect(0, 0, ANCHO, ALTO);
    const marcha = kmh < 1 ? "N" : String(Math.min(6, 1 + Math.floor(kmh / 22)));
    const vueltas = kmh < 1 ? 0.08 : 0.25 + ((kmh % 22) / 22) * 0.7;
    for (let k = 0; k < 24; k++) {
      const x = 12 + k * 9.6;
      g.fillStyle = k / 24 > vueltas ? "#1b2730" : k > 19 ? "#ff3b3b" : k > 15 ? "#ffd23f" : "#3ddc84";
      g.fillRect(x, 10, 7, 14 + k * 0.6);
    }
    g.fillStyle = "#f4f4f0";
    g.font = "800 58px 'Exo 2', system-ui, sans-serif";
    g.textAlign = "right";
    g.fillText(String(Math.round(kmh)), 170, 100);
    g.font = "700 18px 'Exo 2', system-ui, sans-serif";
    g.fillStyle = "#8fb3c4";
    g.fillText("km/h", 170, 120);
    g.textAlign = "center";
    g.fillStyle = "#23d6a6";
    g.font = "800 46px 'Exo 2', system-ui, sans-serif";
    g.fillText(marcha, 216, 98);
    g.fillStyle = "#2b3a45";
    g.fillRect(12, 112, 120, 6);
    g.fillStyle = "#23d6a6";
    g.fillRect(12, 112, 120 * Math.min(1, fraccion), 6);
    textura.needsUpdate = true;
  }

  dibujar(0, 0);
  return {
    material,
    // carroDe cambia el material de las pantallas del carro por uno que se repinta con el tablero y el mapa.
    carroDe(original, geo) {
      const img = original.map.image, W = img.width, H = img.height;
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      carro = { g, t, ...regiones(geo, W, H) };
      return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
    },
    actualizar(dt, kmh, fraccion, mapa) {
      espera -= dt;
      if (espera > 0) return;
      espera = 1 / 12;
      dibujar(kmh, fraccion);
      if (carro) {
        carro.g.drawImage(lienzo, ...carro.piloto);
        dibujarMapa(carro.g, carro.centro, carro.aspecto, mapa);
        carro.t.needsUpdate = true;
      }
    },
  };
}
