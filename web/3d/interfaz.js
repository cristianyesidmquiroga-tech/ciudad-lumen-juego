// Interfaz encima de la ciudad: jugadores, reloj, registro, dial, tope de tiempo, compra, carta y acciones.
// No toca la escena ni las teclas de manejo; los botones salen solo de acciones_posibles.
import { dinero, escritura, metro, suerte, textos, ponerDefs } from "../js/impresos.js";
import { DATOS, nombreDe, esc, arrancarReloj } from "../js/mesa.js";
import { textoEvento } from "../js/avisos.js";

const POR_CASILLA = { construir: ["Construir", "cuesta"], vender: ["Vender casa", "te dan"], hipotecar: ["Hipotecar", "te dan"], deshipotecar: ["Recuperar", "cuesta"] };
const ETIQUETA = { no_comprar: "No comprar", retirarse: "Retirarme", usar_carta: "Usar Carta Fianza", quebrar: "Declararme en quiebra", terminar_turno: "Terminar turno" };
const PERSONAJES = ["gato", "perro", "senor", "abuela", "paloma", "llama"];

export function montarInterfaz(raiz, { alTirar, alAccion }) {
  ponerDefs();
  raiz.classList.add("interfaz3d");
  raiz.insertAdjacentHTML("beforeend", `
    <header class="i3-tope"><ul class="i3-jugadores" aria-label="Jugadores"></ul><div class="i3-reloj reloj" role="timer" aria-label="Tiempo de partida"><time>00:00:00</time></div></header>
    <ul class="i3-registro" aria-label="Pagos y jugadas" aria-live="polite"></ul>
    <div class="i3-acciones" role="group" aria-label="Más acciones"></div>
    <div class="i3-dial" role="group" aria-label="Tu turno">
      <span class="i3-contador" hidden></span>
      <output class="i3-total" aria-live="polite">—</output>
      <button class="i3-tirar" type="button" disabled>Espera</button>
    </div>
    <dialog class="i3-dialogo i3-compra" aria-labelledby="i3-compra-t"><div class="i3-impreso"></div><h2 id="i3-compra-t"></h2>
      <div class="i3-botones"><button type="button" class="i3-sec" data-r="no_comprar">Saltar</button><button type="button" class="i3-pri" data-r="comprar"></button></div></dialog>
    <dialog class="i3-dialogo i3-carta" aria-labelledby="i3-carta-t"><h2 id="i3-carta-t" class="i3-oculto"></h2><div class="i3-impreso"></div><button type="button" class="i3-pri" data-r="ok">OK</button></dialog>`);
  const $ = (s) => raiz.querySelector(s);
  let foto = null, reloj = null, cuenta = null;

  $(".i3-tirar").addEventListener("click", () => {
    const b = $(".i3-tirar");
    b.disabled = true;
    if (b.dataset.accion === "tirar") alTirar?.();
    else if (b.dataset.accion) alAccion?.(b.dataset.accion, {});
  });
  $(".i3-compra").addEventListener("click", (e) => {
    const r = e.target.closest("[data-r]")?.dataset.r;
    if (!r) return;
    $(".i3-compra").close();
    alAccion?.(r, {});
  });
  $(".i3-carta [data-r]").addEventListener("click", () => $(".i3-carta").close());
  $(".i3-acciones").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-accion]");
    if (!b) return;
    raiz.querySelectorAll(".i3-acciones button").forEach((x) => { x.disabled = true; });
    alAccion?.(b.dataset.accion, b.dataset.casilla ? { casilla: Number(b.dataset.casilla) } : b.dataset.monto ? { monto: Number(b.dataset.monto) } : {});
  });

  function pintarJugadores(f) {
    $(".i3-jugadores").innerHTML = f.jugadores.map((j, n) => {
      const calles = Object.values(f.duenos ?? {}).filter((d) => d === n).length;
      const personaje = PERSONAJES.includes(j.personaje) ? j.personaje : PERSONAJES[n % 6];
      return `<li class="${n === f.turno && f.fase !== "terminada" ? "turno" : ""}${j.quebrado ? " fuera" : ""}" style="--c:${/^#[0-9a-f]{6}$/i.test(j.color) ? j.color : "#888"}">
        <button type="button" popovertarget="i3-det-${n}" aria-label="${esc(j.nombre)}, ${dinero(Number(j.efectivo) || 0)}. Ver detalle"><img src="img/${personaje}.webp" alt="" width="64" height="64"><b>${esc(j.nombre)}${n === f.yo ? " (tú)" : ""}</b><span>${dinero(Number(j.efectivo) || 0)}</span></button>
        <div class="i3-detalle" id="i3-det-${n}" popover><dl><dt>Calles y estaciones</dt><dd>${calles}</dd><dt>Capital</dt><dd>${dinero(Number(j.patrimonio ?? j.efectivo) || 0)}</dd>${j.en_comisaria ? "<dt>Está en</dt><dd>la Comisaría</dd>" : ""}</dl></div></li>`;
    }).join("");
  }

  function pintarAcciones(f) {
    const posibles = f.acciones_posibles ?? [], tiene = (a) => posibles.find((x) => x.accion === a);
    const b = $(".i3-tirar");
    const principal = tiene("tirar") ? ["tirar", "Tirar"] : tiene("terminar_turno") ? ["terminar_turno", "Terminar"] : null;
    b.dataset.accion = principal?.[0] ?? "";
    b.textContent = principal?.[1] ?? (f.turno === f.yo ? "Espera" : "Turno de otro");
    b.disabled = !principal;
    const compra = tiene("comprar");
    if (compra && DATOS[compra.casilla] && !$(".i3-compra").open) {
      const d = DATOS[compra.casilla];
      $(".i3-compra .i3-impreso").innerHTML = d.tipo === "calle" ? escritura(d.k) : metro(d.nombre);
      $("#i3-compra-t").textContent = `¿Comprar ${nombreDe(d)}?`;
      $('.i3-compra [data-r="comprar"]').textContent = `Comprar por ${dinero(compra.precio)}`;
      $(".i3-compra").showModal();
    }
    const otras = [];
    for (const a of posibles) {
      if (["tirar", "comprar", "no_comprar", "terminar_turno"].includes(a.accion) || (a.accion === "terminar_turno" && principal?.[0] === "terminar_turno")) continue;
      if (a.accion === "pujar") for (const m of (a.montos ?? []).map(Number).filter(Number.isFinite)) otras.push(`<button type="button" data-accion="pujar" data-monto="${m}">Ofrecer ${dinero(m)}</button>`);
      else if (POR_CASILLA[a.accion]) for (const [c, m] of Object.entries(a.casillas ?? {}).filter(([c, m]) => DATOS[c] && Number.isFinite(m))) otras.push(`<button type="button" data-accion="${a.accion}" data-casilla="${c}">${POR_CASILLA[a.accion][0]} ${esc(nombreDe(DATOS[c]))} · ${POR_CASILLA[a.accion][1]} ${dinero(m)}</button>`);
      else if (a.accion === "pagar_fianza") otras.push(`<button type="button" data-accion="pagar_fianza">Pagar fianza (${dinero(Number(a.monto) || 0)})</button>`);
      else if (a.accion === "pagar_deuda") otras.push(`<button type="button" data-accion="pagar_deuda">Pagar deuda (${dinero(Number(a.monto) || 0)})</button>`);
      else if (ETIQUETA[a.accion]) otras.push(`<button type="button" data-accion="${a.accion}">${ETIQUETA[a.accion]}</button>`);
    }
    $(".i3-acciones").innerHTML = otras.join("");
  }

  function anotar(texto, clase = "") {
    if (!texto) return;
    const li = document.createElement("li");
    li.textContent = texto;
    if (clase) li.className = clase;
    $(".i3-registro").append(li);
    while ($(".i3-registro").children.length > 4) $(".i3-registro").firstElementChild.remove();
  }
  const total = (texto, clase = "") => { const t = $(".i3-total"); t.textContent = texto; t.className = `i3-total ${clase}`; };

  return {
    // La foto es la verdad: plata, dueños, turno y botones.
    pintar(f) {
      foto = f;
      reloj ??= arrancarReloj(Date.now());
      pintarJugadores(f);
      pintarAcciones(f);
    },
    // Lo que pasó, para el registro y el dial.
    eventos(lista) {
      lista.forEach((e, k) => {
        const yo = e.jugador === foto?.yo;
        if (e.tipo === "dados") total(String(e.dados[0] + e.dados[1]));
        if (["compra", "arriendo", "pago"].includes(e.tipo) && yo) total(`-${dinero(e.monto)}`, "menos");
        if (["salida", "cobro"].includes(e.tipo) && yo) total(`+${dinero(e.monto)}`, "mas");
        if (e.tipo === "arriendo" && e.a === foto?.yo) total(`+${dinero(e.monto)}`, "mas");
        anotar(textoEvento(e, foto, lista[k + 1]), ["compra", "arriendo", "pago", "deuda"].includes(e.tipo) ? "menos" : ["salida", "cobro", "subasta_ganada"].includes(e.tipo) ? "mas" : "");
        if (e.tipo === "carta" && yo && !$(".i3-carta").open) {
          const tipo = e.mazo === "caja_vecinal" ? "caja" : "sorpresa", i = Math.max(0, textos[tipo].findIndex((t) => t === e.texto || t.replace("*Carta Fianza*", "Carta Fianza. ") === e.texto));
          $(".i3-carta .i3-impreso").innerHTML = suerte(tipo, e.texto, i + 1);
          $("#i3-carta-t").textContent = tipo === "caja" ? "Caja Vecinal" : "Sorpresa";
          $(".i3-carta").showModal();
        }
      });
    },
    avisar: (texto) => anotar(texto),
    // Tope de tiempo para llegar manejando a la casilla. Llama alAgotar cuando llega a cero.
    contador(segundos, alAgotar) {
      clearInterval(cuenta);
      const c = $(".i3-contador");
      if (!segundos) { c.hidden = true; return; }
      let quedan = segundos;
      c.hidden = false; c.textContent = `${quedan} s`;
      cuenta = setInterval(() => {
        quedan -= 1; c.textContent = `${quedan} s`; c.classList.toggle("poco", quedan <= 5);
        if (quedan <= 0) { clearInterval(cuenta); c.hidden = true; alAgotar?.(); }
      }, 1000);
    },
  };
}
