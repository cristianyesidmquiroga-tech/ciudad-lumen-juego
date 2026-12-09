// Interfaz encima de la ciudad: jugadores, reloj, registro, dial, tope de tiempo, compra, carta y acciones.
// No toca la escena ni las teclas de manejo; los botones salen solo de acciones_posibles.
import { dinero, escritura, metro, suerte, textos, ponerDefs } from "../js/impresos.js";
import { DATOS, nombreDe, esc, arrancarReloj } from "../js/mesa.js";
import { textoEvento } from "../js/avisos.js";
import { SONIDOS } from "../js/sonidos.js";

const POR_CASILLA = { construir: ["Construir", "cuesta"], vender: ["Vender casa", "te dan"], hipotecar: ["Hipotecar", "te dan"], deshipotecar: ["Recuperar", "cuesta"] };
const ETIQUETA = { no_comprar: "No comprar", retirarse: "Retirarme", usar_carta: "Usar Carta Fianza", quebrar: "Declararme en quiebra", terminar_turno: "Terminar turno" };
const PERSONAJES = ["gato", "perro", "senor", "abuela", "paloma", "llama"];
// Los mismos sonidos del tablero 2D. Llegan varios eventos juntos: cada sonido suena una vez por tanda.
const SONIDO = { dados: "dados", salida: "monedas", cobro: "monedas", subasta_ganada: "monedas", compra: "monedas", arriendo: "monedas", pago: "monedas", construccion: "calle", quiebra: "carcel", comisaria: "sirena" };

// ocupado dice si hay un pedido propio sin respuesta: mientras tanto ningún botón se ofrece.
export function montarInterfaz(raiz, { alTirar, alAccion, ocupado = () => false }) {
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
    <dialog class="i3-llegada" aria-labelledby="i3-llegada-t"><h2 id="i3-llegada-t"></h2><div class="i3-impreso"></div><p class="i3-llegada-nota"></p><button type="button" class="i3-pri" data-r="listo">Listo</button></dialog>
    <dialog class="i3-dialogo i3-carta" aria-labelledby="i3-carta-t"><h2 id="i3-carta-t" class="i3-oculto"></h2><div class="i3-impreso"></div><button type="button" class="i3-pri" data-r="ok">OK</button></dialog>
    <dialog class="i3-dialogo i3-final" aria-labelledby="i3-final-t"><h2 id="i3-final-t"></h2><ol class="i3-tabla" aria-label="Tabla final por patrimonio"></ol><button type="button" class="i3-pri" data-r="otra">Jugar otra partida</button></dialog>
    <dialog class="i3-dialogo i3-corte" aria-labelledby="i3-corte-t" aria-describedby="i3-corte-p"><h2 id="i3-corte-t"></h2><p id="i3-corte-p">Esta partida ya no se puede seguir. Empieza otra cuando quieras.</p><button type="button" class="i3-pri" data-r="otra">Volver a jugar</button></dialog>`);
  const $ = (s) => raiz.querySelector(s);
  let foto = null, reloj = null, cuenta = null, motivoFin = "", finSubasta = 0, ultimoArriendo = null;
  // Construir, vender, hipotecar y recuperar se recogen solos en «Más acciones» para no tapar la vista;
  // el registro se desvanece unos segundos después del último aviso.
  let claveCasillas = "", abiertas = false, recoger = null, apagarRegistro = null;
  const abrirCasillas = (si) => {
    abiertas = si;
    clearTimeout(recoger);
    if (si) recoger = setTimeout(() => abrirCasillas(false), 5000);
    raiz.querySelector(".i3-mas")?.toggleAttribute("hidden", !si);
    const b = raiz.querySelector(".i3-mas-boton");
    if (b) b.setAttribute("aria-expanded", String(si));
  };
  // El reloj de la subasta lo lleva el servidor; aquí solo se cuenta hacia atrás desde la última foto.
  setInterval(() => {
    const r = raiz.querySelector(".i3-subasta time");
    if (r) r.textContent = `${Math.max(0, Math.ceil((finSubasta - Date.now()) / 1000))} s`;
  }, 250);

  // pedir apaga todos los botones; si no hubo conexión, avisa y los vuelve a ofrecer.
  function pedir(enviar) {
    $(".i3-llegada").close();
    raiz.querySelectorAll(".i3-tirar, .i3-acciones button").forEach((x) => { x.disabled = true; });
    if (enviar?.() !== false) return;
    anotar("No hay conexión con el servidor.", "menos");
    if (foto) pintarAcciones(foto);
  }

  $(".i3-tirar").addEventListener("click", () => {
    const accion = $(".i3-tirar").dataset.accion;
    if (accion === "tirar") pedir(alTirar);
    else if (accion) pedir(() => alAccion?.(accion, {}));
  });
  $(".i3-compra").addEventListener("click", (e) => {
    const r = e.target.closest("[data-r]")?.dataset.r;
    if (!r) return;
    $(".i3-compra").close();
    pedir(() => alAccion?.(r, {}));
  });
  $(".i3-carta [data-r]").addEventListener("click", () => $(".i3-carta").close());
  $(".i3-llegada [data-r]").addEventListener("click", () => $(".i3-llegada").close());
  // La final y el corte no se cierran con Escape: ya no hay partida que seguir.
  for (const d of raiz.querySelectorAll(".i3-final, .i3-corte")) {
    d.querySelector("[data-r]").addEventListener("click", () => location.reload());
    d.addEventListener("cancel", (e) => e.preventDefault());
  }
  $(".i3-acciones").addEventListener("click", (e) => {
    if (e.target.closest(".i3-mas-boton")) return abrirCasillas(!abiertas);
    const b = e.target.closest("button[data-accion]");
    if (!b) return;
    const datos = b.dataset.casilla ? { casilla: Number(b.dataset.casilla) } : b.dataset.monto ? { monto: Number(b.dataset.monto) } : {};
    pedir(() => alAccion?.(b.dataset.accion, datos));
  });

  // compras: lo que tiene cada jugador, con el color de su barrio, las casas o el edificio y si está hipotecada.
  function compras(f, n) {
    const suyas = Object.entries(f.duenos ?? {}).filter(([, d]) => d === n).map(([c]) => Number(c)).filter((c) => DATOS[c]).sort((a, b) => a - b);
    if (!suyas.length) return '<p class="i3-sin">Todavía no ha comprado nada.</p>';
    return `<ul class="i3-compras">${suyas.map((c) => {
      const d = DATOS[c], nivel = Number(f.niveles?.[c] ?? 0), hip = (f.hipotecadas ?? []).includes(c);
      const color = d.tipo === "calle" ? d.k.barrio.color : "#2b2f36";
      const obra = nivel === 5 ? "Edificio" : nivel ? "⌂".repeat(nivel) : "";
      return `<li style="--b:${color}"><span>${esc(nombreDe(d))}</span>${obra ? `<em title="${nivel === 5 ? "Edificio" : `${nivel} casas`}">${obra}</em>` : ""}${hip ? "<small>Hipotecada</small>" : ""}</li>`;
    }).join("")}</ul>`;
  }

  function pintarJugadores(f) {
    // Si el menú de alguien estaba abierto, se vuelve a abrir después de repintar con la foto nueva.
    const abierto = raiz.querySelector(".i3-detalle:popover-open")?.id;
    $(".i3-jugadores").innerHTML = f.jugadores.map((j, n) => {
      const calles = Object.values(f.duenos ?? {}).filter((d) => d === n).length;
      const personaje = PERSONAJES.includes(j.personaje) ? j.personaje : PERSONAJES[n % 6];
      return `<li class="${n === f.turno && f.fase !== "terminada" ? "turno" : ""}${j.quebrado ? " fuera" : ""}" style="--c:${/^#[0-9a-f]{6}$/i.test(j.color) ? j.color : "#888"}">
        <button type="button" popovertarget="i3-det-${n}" aria-label="${esc(j.nombre)}, ${dinero(Number(j.efectivo) || 0)}. Ver detalle"><img src="img/${personaje}.webp" alt="" width="64" height="64"><b>${esc(j.nombre)}${n === f.yo ? " (tú)" : ""}</b><span>${dinero(Number(j.efectivo) || 0)}</span></button>
        <div class="i3-detalle" id="i3-det-${n}" popover><h3>${esc(j.nombre)}${n === f.yo ? " (tú)" : ""}</h3><dl><dt>Efectivo</dt><dd>${dinero(Number(j.efectivo) || 0)}</dd><dt>Calles y estaciones</dt><dd>${calles}</dd><dt>Capital</dt><dd>${dinero(Number(j.patrimonio ?? j.efectivo) || 0)}</dd>${j.en_comisaria ? "<dt>Está en</dt><dd>la Comisaría</dd>" : ""}</dl>${compras(f, n)}</div></li>`;
    }).join("");
    if (abierto) raiz.querySelector(`#${abierto}`)?.showPopover?.();
  }

  function pintarAcciones(f) {
    const posibles = f.acciones_posibles ?? [], tiene = (a) => posibles.find((x) => x.accion === a);
    const quieto = ocupado();
    const b = $(".i3-tirar");
    const principal = tiene("tirar") ? ["tirar", "Tirar"] : tiene("terminar_turno") ? ["terminar_turno", "Terminar"] : null;
    b.dataset.accion = principal?.[0] ?? "";
    b.textContent = principal?.[1] ?? (f.fase === "terminada" ? "Terminó" : f.turno === f.yo ? "Espera" : "Turno de otro");
    b.disabled = !principal || quieto;
    const compra = tiene("comprar");
    if (compra && !quieto && DATOS[compra.casilla] && !$(".i3-compra").open) {
      const d = DATOS[compra.casilla];
      $(".i3-compra .i3-impreso").innerHTML = d.tipo === "calle" ? escritura({ ...d.k, casas: 0 }) : metro(d.nombre);
      $("#i3-compra-t").textContent = `¿Comprar ${nombreDe(d)}?`;
      $('.i3-compra [data-r="comprar"]').textContent = `Comprar por ${dinero(compra.precio)}`;
      $(".i3-compra").showModal();
    }
    const otras = [], deCasilla = [];
    for (const a of posibles) {
      if (["tirar", "comprar", "no_comprar", "terminar_turno"].includes(a.accion) || (a.accion === "terminar_turno" && principal?.[0] === "terminar_turno")) continue;
      if (a.accion === "pujar") for (const m of (a.montos ?? []).map(Number).filter(Number.isFinite)) otras.push(`<button type="button" data-accion="pujar" data-monto="${m}">Ofrecer ${dinero(m)}</button>`);
      else if (POR_CASILLA[a.accion]) for (const [c, m] of Object.entries(a.casillas ?? {}).filter(([c, m]) => DATOS[c] && Number.isFinite(m))) deCasilla.push(`<button type="button" data-accion="${a.accion}" data-casilla="${c}">${POR_CASILLA[a.accion][0]} ${esc(nombreDe(DATOS[c]))} · ${POR_CASILLA[a.accion][1]} ${dinero(m)}</button>`);
      else if (a.accion === "pagar_fianza") otras.push(`<button type="button" data-accion="pagar_fianza">Pagar fianza (${dinero(Number(a.monto) || 0)})</button>`);
      else if (a.accion === "pagar_deuda") otras.push(`<button type="button" data-accion="pagar_deuda">Pagar deuda (${dinero(Number(a.monto) || 0)})</button>`);
      else if (ETIQUETA[a.accion]) otras.push(`<button type="button" data-accion="${a.accion}">${ETIQUETA[a.accion]}</button>`);
    }
    // Si cambió la lista de construir/hipotecar, se muestra abierta unos segundos y luego se recoge.
    const clave = deCasilla.join("");
    if (clave !== claveCasillas) { claveCasillas = clave; abiertas = deCasilla.length > 0; clearTimeout(recoger); if (abiertas) recoger = setTimeout(() => abrirCasillas(false), 5000); }
    const mas = deCasilla.length ? `<button type="button" class="i3-mas-boton" aria-expanded="${abiertas}">Más acciones (${deCasilla.length})</button><div class="i3-mas"${abiertas ? "" : " hidden"}>${deCasilla.join("")}</div>` : "";
    $(".i3-acciones").innerHTML = subasta(f) + otras.join("") + mas;
    if (quieto) raiz.querySelectorAll(".i3-acciones button[data-accion]").forEach((x) => { x.disabled = true; });
  }

  // subasta: qué calle se subasta, quién va ganando y cuánto falta para que cierre.
  function subasta(f) {
    const s = f.subasta;
    if (!s || !DATOS[s.casilla]) return "";
    finSubasta = Date.now() + Math.max(0, Number(s.segundos) || 0) * 1000;
    const postor = f.jugadores[s.postor];
    const quien = !postor ? "Nadie ha ofrecido" : s.postor === f.yo ? `Vas ganando con ${dinero(Number(s.oferta) || 0)}` : `${esc(postor.nombre)} ofrece ${dinero(Number(s.oferta) || 0)}`;
    const fuera = (s.retirados ?? []).includes(f.yo) ? "<small>Te retiraste de esta subasta</small>" : "";
    return `<section class="i3-subasta" aria-label="Subasta"><b>Subasta de ${esc(nombreDe(DATOS[s.casilla]))}</b><span>${quien}</span>${fuera}<time aria-hidden="true">${Math.ceil(Math.max(0, Number(s.segundos) || 0))} s</time></section>`;
  }

  function anotar(texto, clase = "") {
    if (!texto) return;
    const li = document.createElement("li");
    li.textContent = texto;
    if (clase) li.className = clase;
    $(".i3-registro").append(li);
    while ($(".i3-registro").children.length > 4) $(".i3-registro").firstElementChild.remove();
    $(".i3-registro").classList.remove("quieto");
    clearTimeout(apagarRegistro);
    apagarRegistro = setTimeout(() => $(".i3-registro").classList.add("quieto"), 7000);
  }
  // terminar muestra quién ganó y la tabla final por patrimonio (regla 1.18); el reloj se detiene.
  function terminar(f) {
    if ($(".i3-final").open) return;
    clearInterval(reloj);
    clearInterval(cuenta);
    $(".i3-contador").hidden = true;
    const g = f.jugadores[f.ganador], yo = f.jugadores[f.yo];
    const porPatrimonio = motivoFin === "patrimonio" ? " por tener más patrimonio" : "";
    const perdiste = yo?.quebrado ? "Quebraste. " : "Perdiste. ";
    $("#i3-final-t").textContent = !g ? "La partida terminó." : f.ganador === f.yo ? `¡Ganaste la partida${porPatrimonio}!` : `${perdiste}${g.nombre} ganó la partida${porPatrimonio}.`;
    const valor = (j) => Number(j.patrimonio ?? j.efectivo) || 0;
    const orden = f.jugadores.map((j, n) => ({ j, n })).sort((a, b) => (b.n === f.ganador) - (a.n === f.ganador) || valor(b.j) - valor(a.j));
    $(".i3-tabla").innerHTML = orden.map(({ j, n }) => `<li${n === f.yo ? ' class="yo"' : ""}><b>${esc(j.nombre)}${n === f.yo ? " (tú)" : ""}</b><span>${j.quebrado ? "Quebró" : dinero(valor(j))}</span></li>`).join("");
    raiz.querySelectorAll(".i3-compra, .i3-carta").forEach((d) => d.open && d.close());
    $(".i3-final").showModal();
  }
  // cortar avisa que se perdió la conexión: nada más se puede hacer en esta página.
  function cortar(texto) {
    if ($(".i3-final").open || $(".i3-corte").open) return;
    clearInterval(reloj);
    clearInterval(cuenta);
    $(".i3-contador").hidden = true;
    raiz.querySelectorAll(".i3-tirar, .i3-acciones button").forEach((x) => { x.disabled = true; });
    raiz.querySelectorAll(".i3-compra, .i3-carta").forEach((d) => d.open && d.close());
    $("#i3-corte-t").textContent = texto;
    $(".i3-corte").showModal();
  }
  const total = (texto, clase = "") => { const t = $(".i3-total"); t.textContent = texto; t.className = `i3-total ${clase}`; };

  return {
    // La foto es la verdad: plata, dueños, turno y botones.
    pintar(f) {
      foto = f;
      reloj ??= arrancarReloj(Date.now());
      pintarJugadores(f);
      pintarAcciones(f);
      if (f.fase === "terminada") terminar(f);
    },
    terminada: () => foto?.fase === "terminada",
    cortar,
    // Lo que pasó, para el registro y el dial.
    eventos(lista) {
      const sonados = new Set();
      const sonar = (nombre) => { if (!sonados.has(nombre)) { sonados.add(nombre); SONIDOS[nombre]?.(); } };
      lista.forEach((e, k) => {
        if (SONIDO[e.tipo]) sonar(SONIDO[e.tipo]);
        if (e.tipo === "carta") sonar(e.mazo === "caja_vecinal" ? "caja" : "sorpresa");
        const yo = e.jugador === foto?.yo;
        if (e.tipo === "fin") motivoFin = e.motivo ?? "";
        if (e.tipo === "arriendo" && yo) ultimoArriendo = { monto: e.monto, a: e.a };
        if (e.tipo === "dados" && yo) ultimoArriendo = null;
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
    // manejando esconde los botones mientras el jugador va a su casilla, para que vea la calle.
    manejando: (si) => raiz.classList.toggle("manejando", si),
    // llegada muestra la tarjeta de la casilla donde paró el jugador y se queda hasta Listo o el próximo tiro.
    // Si salió el cuadro de compra o una carta, esos ya muestran la tarjeta y esta no se abre.
    llegada(i) {
      const d = DATOS[i];
      if (!d || !foto || $(".i3-compra").open || $(".i3-carta").open || $(".i3-final").open) return;
      if (d.tipo === "sorpresa" || d.tipo === "caja") return;
      let impreso = "", nota = "";
      if (d.tipo === "calle" || d.tipo === "metro") {
        const nivel = Number(foto.niveles?.[i] ?? 0), dueno = foto.duenos?.[i], hip = (foto.hipotecadas ?? []).includes(i);
        impreso = d.tipo === "calle" ? escritura({ ...d.k, casas: nivel }) : metro(d.nombre);
        if (dueno === undefined) nota = "Está a la venta, pero no te alcanzó para comprarla.";
        else if (dueno === foto.yo) nota = hip ? "Es tuya y está hipotecada." : "Es tuya: aquí no pagas nada.";
        else {
          const quien = esc(foto.jugadores[dueno]?.nombre ?? "otro jugador");
          nota = hip ? `Es de ${quien}, pero está hipotecada: no cobra arriendo.`
            : ultimoArriendo ? `Es de ${quien}. Le pagaste ${dinero(ultimoArriendo.monto)} de arriendo.` : `Es de ${quien}.`;
        }
      } else {
        impreso = `<div class="i3-esquina" style="--c:${d.color}"><b>${esc(d.nombre)}</b><span>${esc(d.nota ?? "")}</span></div>`;
        nota = esc(d.texto ?? "");
      }
      $("#i3-llegada-t").textContent = `Llegaste a ${nombreDe(d)}`;
      $(".i3-llegada .i3-impreso").innerHTML = impreso;
      $(".i3-llegada-nota").innerHTML = nota;
      if (!$(".i3-llegada").open) $(".i3-llegada").show();
    },
    // repintar vuelve a ofrecer los botones de la última foto, por ejemplo tras un error del servidor.
    repintar() { if (foto) pintarAcciones(foto); },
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
