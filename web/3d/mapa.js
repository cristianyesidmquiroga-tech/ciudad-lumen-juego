import { DATOS } from "../js/mesa.js";
import { CASILLAS, LOTE, CALLE, MEDIO, VIAS, centroLote } from "./ciudad.js";

// Mapa de la ciudad como un GPS: sigue al jugador, mira hacia donde va y pinta cada cuadra del color de su tarjeta.
const COLOR = { metro: "#1c2b4b", caja: "#1f8a5b", sorpresa: "#b8322a" };
const colorDe = (d) => (d.tipo === "calle" ? d.k.barrio.color : d.tipo === "esquina" ? d.color : COLOR[d.tipo]);
const LOTES = Array.from({ length: CASILLAS }, (_, i) => ({ ...centroLote(i), color: colorDe(DATOS[i]) }));
const VISTA = 22;

// dibujarMapa pinta en el rectángulo [x, y, w, h]; aspecto es ancho / alto de la pantalla de verdad,
// porque la textura del modelo la estira.
export function dibujarMapa(g, [x, y, w, h], aspecto, { yo, otros = [], destino = null, tiempo = 0 }) {
  const k = w / h / aspecto, escala = h / (VISTA * 2);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = "#0e1822"; g.fillRect(x, y, w, h);
  g.translate(x + w / 2, y + h * 0.62);
  g.scale(escala * k, escala);
  g.rotate(yo.rumbo);
  g.translate(-yo.x, -yo.z);
  g.fillStyle = "#3d4b5c";
  const a = MEDIO + CALLE / 2, b = MEDIO - CALLE / 2;
  g.fillRect(-a, -a, 2 * a, 2 * a);
  for (const [x0, x1, z0, z1] of VIAS) g.fillRect(x0, z0, x1 - x0, z1 - z0);
  g.fillStyle = "#16301f";
  g.fillRect(-b, -b, 2 * b, 2 * b);
  const m = (LOTE - 0.6) / 2;
  LOTES.forEach(({ centro, color }, i) => {
    g.fillStyle = color;
    g.fillRect(centro.x - m, centro.z - m, 2 * m, 2 * m);
    if (i === destino && Math.sin(tiempo * 6) > -0.3) {
      g.strokeStyle = "#ffd23f"; g.lineWidth = 0.9;
      g.strokeRect(centro.x - m - 0.6, centro.z - m - 0.6, 2 * m + 1.2, 2 * m + 1.2);
    }
  });
  // Rivales: una flecha de su color hacia donde van; si se mueven o están cerca, un aro que late.
  for (const o of otros) {
    const cerca = Math.hypot(o.x - yo.x, o.z - yo.z) < 10;
    if (o.moviendo || cerca) {
      const pulso = 1.8 + (Math.sin(tiempo * 7) + 1) * .9;
      g.strokeStyle = o.color; g.lineWidth = .5; g.globalAlpha = .8;
      g.beginPath(); g.arc(o.x, o.z, pulso, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
    }
    g.save();
    g.translate(o.x, o.z);
    g.rotate(-(o.rumbo ?? 0));
    g.fillStyle = o.color; g.strokeStyle = "#fff"; g.lineWidth = .4;
    g.beginPath(); g.moveTo(0, -1.9); g.lineTo(1.3, 1.2); g.lineTo(0, .5); g.lineTo(-1.3, 1.2); g.closePath();
    g.fill(); g.stroke();
    g.restore();
  }
  g.translate(yo.x, yo.z);
  g.rotate(-yo.rumbo);
  g.fillStyle = "#fff"; g.strokeStyle = "#0e1822"; g.lineWidth = 0.4;
  g.beginPath(); g.moveTo(0, -2.2); g.lineTo(1.5, 1.4); g.lineTo(0, 0.6); g.lineTo(-1.5, 1.4); g.closePath();
  g.fill(); g.stroke();
  g.restore();
}
