// Teclado (W A S D o flechas) y botones táctiles; los dos se pueden usar a la vez.
// Para mirar alrededor: arrastrar la pantalla (a los lados y un poco arriba y abajo) o dejar apretada Q o E.
// La vista se queda donde se deja; R, doble clic o doble toque la devuelven al frente.
// A pie (pie = true) se puede mirar mucho más arriba y abajo, y con un clic el mouse queda tomado: moverlo
// mira sin arrastrar (como en los juegos en primera persona); Esc lo suelta.
const LADO = 2.6, ARRIBA = 0.6, ABAJO = -0.45, VUELTA_TECLA = 1.8, ARRIBA_PIE = 1.25, ABAJO_PIE = -1.2, RATON = .0028;
const TECLAS = {
  KeyW: "acelerar", ArrowUp: "acelerar",
  KeyS: "frenar", ArrowDown: "frenar",
  KeyA: "izquierda", ArrowLeft: "izquierda",
  KeyD: "derecha", ArrowRight: "derecha",
  KeyQ: "mirarIzquierda", KeyE: "mirarDerecha",
};
const limitar = (x, min, max) => Math.max(min, Math.min(max, x));

export function crearControles(mandos, lienzo) {
  const activos = new Map();
  let arrastre = null, ultimoToque = 0, pie = false, giroRaton = 0;
  const alto = () => [pie ? ABAJO_PIE : ABAJO, pie ? ARRIBA_PIE : ARRIBA];
  const tomado = () => document.pointerLockElement === lienzo;
  const vista = { giro: 0, alto: 0 };
  const alFrente = () => { vista.giro = 0; vista.alto = 0; };
  const marcar = (accion, origen, valor) => {
    const set = activos.get(accion) ?? new Set();
    if (valor) set.add(origen);
    else set.delete(origen);
    activos.set(accion, set);
  };
  addEventListener("keydown", (e) => {
    if (e.code === "KeyR" && !e.target.closest?.("input, select, textarea")) alFrente();
    const accion = TECLAS[e.code];
    if (!accion) return;
    e.preventDefault();
    marcar(accion, e.code, true);
  });
  addEventListener("keyup", (e) => TECLAS[e.code] && marcar(TECLAS[e.code], e.code, false));
  addEventListener("blur", () => activos.clear());
  for (const boton of mandos.querySelectorAll("[data-control]")) tactil(boton, marcar);
  lienzo.addEventListener("click", () => {
    if (pie && !tomado() && lienzo.requestPointerLock) lienzo.requestPointerLock()?.catch?.(() => {});
  });
  addEventListener("mousemove", (e) => {
    if (!tomado()) return;
    giroRaton += e.movementX * RATON;
    vista.alto = limitar(vista.alto - e.movementY * RATON, ...alto());
  });
  lienzo.addEventListener("pointerdown", (e) => {
    if (tomado()) return;
    lienzo.setPointerCapture(e.pointerId);
    // Doble toque (o doble clic) en menos de 300 ms: vuelve a mirar al frente.
    if (e.timeStamp - ultimoToque < 300) alFrente();
    ultimoToque = e.timeStamp;
    arrastre = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (arrastre?.id !== e.pointerId) return;
    vista.giro = limitar(vista.giro - ((e.clientX - arrastre.x) / innerWidth) * 3, -LADO, LADO);
    vista.alto = limitar(vista.alto - ((e.clientY - arrastre.y) / innerHeight) * 1.6, ...alto());
    arrastre.x = e.clientX;
    arrastre.y = e.clientY;
  });
  const soltar = (e) => {
    if (arrastre?.id !== e.pointerId) return;
    arrastre = null;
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
    // mirar: hacia dónde gira la cabeza, en radianes (giro positivo es a la izquierda, alto positivo es arriba).
    mirar(dt = 0) {
      const tecla = (hay("mirarIzquierda") ? 1 : 0) - (hay("mirarDerecha") ? 1 : 0);
      if (tecla) vista.giro = limitar(vista.giro + tecla * VUELTA_TECLA * dt, -LADO, LADO);
      return vista;
    },
    alFrente,
    // aPie activa la vista de persona; al salir de ella se suelta el mouse y la vista vuelve a su rango.
    aPie(si) {
      pie = si;
      if (!si) {
        if (tomado()) document.exitPointerLock();
        vista.alto = limitar(vista.alto, ABAJO, ARRIBA);
      }
    },
    // giroDelRaton: cuánto giró el mouse tomado desde la última vez (a pie gira a la persona).
    giroDelRaton() { const g = giroRaton; giroRaton = 0; return g; },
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
