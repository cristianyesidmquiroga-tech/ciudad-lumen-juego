// Teclado (W A S D o flechas) y botones táctiles; los dos se pueden usar a la vez.
const TECLAS = {
  KeyW: "acelerar", ArrowUp: "acelerar",
  KeyS: "frenar", ArrowDown: "frenar",
  KeyA: "izquierda", ArrowLeft: "izquierda",
  KeyD: "derecha", ArrowRight: "derecha",
};

export function crearControles(mandos) {
  const activos = new Map();
  const marcar = (accion, origen, valor) => {
    const set = activos.get(accion) ?? new Set();
    if (valor) set.add(origen);
    else set.delete(origen);
    activos.set(accion, set);
  };
  addEventListener("keydown", (e) => {
    const accion = TECLAS[e.code];
    if (!accion) return;
    e.preventDefault();
    marcar(accion, e.code, true);
  });
  addEventListener("keyup", (e) => TECLAS[e.code] && marcar(TECLAS[e.code], e.code, false));
  addEventListener("blur", () => activos.clear());
  for (const boton of mandos.querySelectorAll("[data-control]")) tactil(boton, marcar);
  const hay = (accion) => (activos.get(accion)?.size ?? 0) > 0;
  return {
    leer: () => ({
      acelerar: hay("acelerar") ? 1 : 0,
      frenar: hay("frenar") ? 1 : 0,
      girar: (hay("izquierda") ? 1 : 0) - (hay("derecha") ? 1 : 0),
    }),
  };
}

// tactil mantiene el botón apretado aunque el dedo se corra, con captura del puntero.
function tactil(boton, marcar) {
  const accion = boton.dataset.control;
  const soltar = (e) => {
    marcar(accion, `p${e.pointerId}`, false);
    boton.classList.remove("apretado");
  };
  boton.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    boton.setPointerCapture(e.pointerId);
    marcar(accion, `p${e.pointerId}`, true);
    boton.classList.add("apretado");
  });
  boton.addEventListener("pointerup", soltar);
  boton.addEventListener("pointercancel", soltar);
  boton.addEventListener("lostpointercapture", soltar);
  boton.addEventListener("contextmenu", (e) => e.preventDefault());
}
