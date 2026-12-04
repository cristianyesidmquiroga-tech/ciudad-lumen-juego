import * as THREE from "./three.js";
import { puntoCasilla, CASILLAS, LOTE, CALLE } from "./ciudad.js";

// El recorrido sigue la calle en el orden del tablero: una flecha flotante señala el siguiente punto,
// una columna de luz marca la casilla de llegada y, si se acaba el tiempo, el vehículo sigue solo.
const LLEGADA = 2.6, PASO = 4;

function crearFlecha() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  const caja = (sx, sy, sz, x, z, giro) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, 0, z);
    m.rotation.y = giro;
    g.add(m);
  };
  caja(0.12, 0.12, 0.65, -0.2, 0, -0.75);
  caja(0.12, 0.12, 0.65, 0.2, 0, 0.75);
  g.visible = false;
  return g;
}

function crearBaliza() {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(LOTE - 1, 30, LOTE - 1),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.18, depthWrite: false }),
  );
  m.visible = false;
  return m;
}

export function crearRecorrido(escena) {
  const flecha = crearFlecha(), baliza = crearBaliza();
  escena.add(flecha, baliza);
  const r = { activo: false, puntos: [], indice: 0, restante: 0, piloto: false };
  const hacia = new THREE.Vector3();

  r.iniciar = (desde, hasta, segundos) => {
    r.puntos = [];
    for (let k = 1; k <= (hasta - desde + CASILLAS) % CASILLAS; k++) r.puntos.push(puntoCasilla((desde + k) % CASILLAS).punto);
    const { punto, fuera } = puntoCasilla(hasta);
    baliza.position.copy(punto).addScaledVector(fuera, CALLE / 2 + LOTE / 2).setY(15);
    Object.assign(r, { activo: r.puntos.length > 0, indice: 0, restante: segundos, piloto: false });
    flecha.visible = baliza.visible = r.activo;
  };

  // actualizar avanza el punto de paso, cuenta el tiempo y dice si ya llegó.
  r.actualizar = (dt, v) => {
    if (!r.activo) return { llego: false };
    r.restante = Math.max(0, r.restante - dt);
    r.piloto ||= r.restante === 0;
    const pos = v.grupo.position;
    const ultimo = r.puntos.length - 1;
    while (r.indice < ultimo && plano(pos, r.puntos[r.indice]) < PASO) r.indice++;
    const meta = r.puntos[r.indice];
    hacia.subVectors(meta, pos).setY(0).normalize();
    flecha.position.copy(pos).addScaledVector(v.direccion(), 4).setY(1.1);
    flecha.rotation.y = Math.atan2(-hacia.x, -hacia.z);
    const llego = r.indice === ultimo && plano(pos, meta) < LLEGADA;
    if (llego) {
      r.activo = false;
      flecha.visible = baliza.visible = false;
    }
    return { llego, faltan: ultimo - r.indice + 1 };
  };

  // piloto maneja solo hacia el siguiente punto y frena al acercarse a la meta.
  r.pilotar = (v) => {
    const meta = r.puntos[r.indice];
    const deseado = Math.atan2(-(meta.x - v.grupo.position.x), -(meta.z - v.grupo.position.z));
    const diferencia = Math.atan2(Math.sin(deseado - v.rumbo), Math.cos(deseado - v.rumbo));
    const cerca = r.indice === r.puntos.length - 1 && plano(v.grupo.position, meta) < 6;
    return { acelerar: cerca ? 0.3 : 0.75, frenar: cerca && v.velocidad > 2.5 ? 1 : 0, girar: Math.max(-1, Math.min(1, diferencia * 2)) };
  };

  return r;
}

function plano(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
