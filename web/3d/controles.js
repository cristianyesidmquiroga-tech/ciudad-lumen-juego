// Teclado (W A S D o flechas) y botones táctiles; los dos se pueden usar a la vez.
// Para mirar a los lados: arrastrar la pantalla o dejar apretada Q o E. Al soltar, la vista vuelve al frente.
const LIMITE = 0.8;
const TECLAS = {
  KeyW: "acelerar", ArrowUp: "acelerar",
  KeyS: "frenar", ArrowDown: "frenar",
  KeyA: "izquierda", ArrowLeft: "izquierda",
  KeyD: "derecha", ArrowRight: "derecha",
  KeyQ: "mirarIzquierda", KeyE: "mirarDerecha",
};

export function crearControles(mandos, lienzo) {
  const activos = new Map();
  let arrastre = null, vista = 0;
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
  lienzo.addEventListener("pointerdown", (e) => {
    lienzo.setPointerCapture(e.pointerId);
    arrastre = { id: e.pointerId, x: e.clientX };
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (arrastre?.id !== e.pointerId) return;
    const giro = -((e.clientX - arrastre.x) / (innerWidth / 3)) * LIMITE;
    vista = Math.max(-LIMITE, Math.min(LIMITE, giro));
  });
  const soltar = (e) => {
    if (arrastre?.id !== e.pointerId) return;
    arrastre = null;
    vista = 0;
  };
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", soltar);
  const hay = (accion) => (activos.get(accion)?.size ?? 0) > 0;
  return {
    leer: () => ({
      acelerar: hay("acelerar") ? 1 : 0,
      frenar: hay("frenar") ? 1 : 0,
      girar: (hay("izquierda") ? 1 : 0) - (hay("derecha") ? 1 : 0),
    }),
    // mirar: hacia dónde gira la cabeza, en radianes; positivo es a la izquierda.
    mirar: () => (hay("mirarIzquierda") ? LIMITE : 0) - (hay("mirarDerecha") ? LIMITE : 0) || vista,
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
