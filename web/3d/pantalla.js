import * as THREE from "./three.js";

// Tablero digital: velocidad real, barra de revoluciones y marcha, dibujado en un canvas que se actualiza 12 veces por segundo.
const ANCHO = 256, ALTO = 128;

export function crearPantalla() {
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const g = lienzo.getContext("2d");
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: textura, toneMapped: false });
  let espera = 0;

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
    actualizar(dt, kmh, fraccion) {
      espera -= dt;
      if (espera > 0) return;
      espera = 1 / 12;
      dibujar(kmh, fraccion);
    },
  };
}
