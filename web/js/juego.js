// Partida de verdad contra el servidor: el servidor decide todo; aquí se anima lo que pasó y se muestran sus botones.
import { dinero, textos, ponerDefs } from "./impresos.js";
import { SONIDOS } from "./sonidos.js";
import { rodar, mostrar } from "./dados.js";
import { DATOS, TOTAL, quieto, espera, esc, nombreDe, sonar, armarTablero, ponerFichas, pintarPropiedades, armarPilas, verCasilla, visor, mover, mesaDe, arrancarReloj, casillaDe } from "./mesa.js";
import { direccionServidor, conectar } from "./conexion.js";
import { textoEvento } from "./avisos.js";

const PERSONAJES = [["gato", "Gato Contador"], ["perro", "Perro Tranquilo"], ["senor", "Señor Pensativo"], ["abuela", "Abuela Influencer"], ["paloma", "Paloma Ejecutiva"], ["llama", "Llama Millonaria"]];
const FICHAS = [["torre", "Torre"], ["chiva", "Chiva"], ["bici", "Bicicleta"], ["taza", "Taza"], ["paraguas", "Paraguas"], ["llave", "Llave"]];
const COLORES = ["#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#12a594", "#0090ff", "#3e63dd", "#8e4ec6", "#d6409f", "#8b5a2b"];
const NOMBRES_COLOR = ["Rojo", "Naranja", "Amarillo", "Verde", "Menta", "Azul", "Índigo", "Morado", "Rosado", "Café"];
const POR_CASILLA = {
  construir: { titulo: "Construir una casa", ayuda: "Sube el arriendo que cobras en esa calle.", dice: "cuesta" },
  vender: { titulo: "Vender una casa", ayuda: "El banco te da la mitad de lo que costó.", dice: "te dan" },
  hipotecar: { titulo: "Hipotecar una calle", ayuda: "El banco te presta plata. Esa calle no cobra arriendo hasta que la recuperes.", dice: "te dan" },
  deshipotecar: { titulo: "Recuperar una calle hipotecada", ayuda: "Pagas el préstamo y la calle vuelve a cobrar arriendo.", dice: "cuesta" },
};
const $ = (s) => document.querySelector(s);

const pantalla = $(".pantalla");
const inicio = $("#inicio");
let ultimoFin = null, primeraVez = true, red = null, esperando = 0, foto = null, vista = [], posVista = [], cola = Promise.resolve(), pendientes = 0, reloj = null, segundos = 0;
const eleccion = { personaje: "gato", color: "#0090ff", ficha: "chiva" };

// ---------- Inicio ----------
function pintarInicio() {
  $("#personajes").innerHTML = PERSONAJES.map(([id, nom]) => `<button type="button" data-p="${id}" aria-pressed="${id === eleccion.personaje}"><img src="img/${id}.webp" alt="" width="56" height="56"><span>${nom}</span></button>`).join("");
  $("#colores").innerHTML = COLORES.map((c) => `<button type="button" data-c="${c}" style="--c:${c}" aria-pressed="${c === eleccion.color}" aria-label="${NOMBRES_COLOR[COLORES.indexOf(c)]}"></button>`).join("");
  $("#fichas").innerHTML = FICHAS.map(([id, nom]) => `<button type="button" data-f="${id}" aria-pressed="${id === eleccion.ficha}"><span class="metal" style="--aro:${eleccion.color};--img:url('${new URL(`img/fichas/${id}.webp`, location.href).href}')"><i></i><img src="img/fichas/${id}.webp" alt="" width="48" height="48"></span><span>${nom}</span></button>`).join("");
}
inicio.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-p], button[data-c], button[data-f]");
  if (!b) return;
  if (b.dataset.p) eleccion.personaje = b.dataset.p;
  if (b.dataset.c) eleccion.color = b.dataset.c;
  if (b.dataset.f) eleccion.ficha = b.dataset.f;
  pintarInicio();
});
inicio.addEventListener("submit", async (e) => {
  e.preventDefault();
  const nombre = $("#nombre").value.replace(/\s+/g, " ").trim();
  if (!nombre) { $("#aviso-inicio").textContent = "Escribe tu nombre."; $("#nombre").focus(); return; }
  $("#jugar").disabled = true;
  $("#aviso-inicio").textContent = "Conectando con el servidor…";
  const maquinas = Number($("#maquinas").value), nivel = $("#nivel").value;
  red = conectar(await direccionServidor(), {
    alAbrir() {
      $("#aviso-inicio").textContent = "Armando la mesa…";
      red.enviar("hola", { version: 2 });
      red.enviar("crear_sala", { nombre });
      red.enviar("elegir", eleccion);
      for (let i = 0; i < maquinas; i++) red.enviar("agregar_maquina", { nivel });
      if (nivel !== "dificil") red.enviar("empezar");
    },
    alMensaje: recibir,
    alCerrar() {
      if (!inicio.hidden) { $("#aviso-inicio").textContent = "No se pudo conectar con el servidor del juego."; $("#jugar").disabled = false; }
      else if (foto?.fase !== "terminada") avisar("Se perdió la conexión con el servidor. Recarga la página para jugar otra vez.");
    },
  });
});

// ---------- Mensajes ----------
// esperando: número del pedido propio sin respuesta. Mientras tanto los botones quedan quietos.
function recibir(t, d, n) {
  if (n && n === esperando && (t === "error" || t === "foto")) encolar(() => { esperando = 0; });
  if (t === "error" && d.codigo === "sala_cerrada") { avisar(d.texto ?? "La sala se cerró."); return; }
  if (t === "error") {
    if (!inicio.hidden) { $("#aviso-inicio").textContent = d.texto ?? "No se pudo crear la partida."; $("#jugar").disabled = false; red?.cerrar(); }
    else { avisar(d.texto ?? "No se pudo hacer eso."); activarBotones(true); }
  } else if (t === "sala" && !inicio.hidden && $("#nivel").value === "dificil" && d.ventajas?.length) mostrarVentajas(d.ventajas);
  else if (t === "eventos" && Array.isArray(d.eventos)) encolar(() => animar(d.eventos));
  else if (t === "foto") { const llego = Date.now(); encolar(() => aplicarFoto(d, llego)); }
}

// En Difícil se ve antes de empezar qué ventajas tienen las máquinas.
function mostrarVentajas(ventajas) {
  const caja = $("#ventajas");
  caja.innerHTML = `<b>Así juegan las máquinas en Difícil:</b><ul>${ventajas.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>`;
  caja.hidden = false;
  $("#aviso-inicio").textContent = "";
  inicio.querySelectorAll("input, select, .personajes button, .colores button, .fichas button").forEach((x) => { x.disabled = true; });
  const b = $("#jugar");
  b.textContent = "Empezar partida";
  b.disabled = false;
  b.onclick = (e) => { e.preventDefault(); b.disabled = true; red.enviar("empezar"); };
  $("#cambiar").hidden = false;
  caja.scrollIntoView({ block: "center", behavior: quieto ? "auto" : "smooth" });
  caja.focus({ preventScroll: true });
}
$("#cambiar").addEventListener("click", () => location.reload());

function encolar(tarea) {
  pendientes++;
  cola = cola.then(tarea).catch(() => {}).finally(() => pendientes--);
}

// ---------- Foto: la verdad del servidor ----------
function vistaDe(f) {
  const usados = new Set(f.jugadores.map((j) => j.personaje).filter(Boolean));
  const libres = PERSONAJES.map(([id]) => id).filter((id) => !usados.has(id));
  const fichasUsadas = new Set(f.jugadores.map((j) => j.ficha).filter(Boolean));
  const fichasLibres = FICHAS.map(([id]) => id).filter((id) => !fichasUsadas.has(id));
  const coloresUsados = new Set(f.jugadores.map((j) => j.color).filter(Boolean));
  const coloresLibres = COLORES.filter((c) => !coloresUsados.has(c));
  return f.jugadores.map((j, n) => ({
    nombre: j.nombre,
    personaje: PERSONAJES.some(([id]) => id === j.personaje) ? j.personaje : libres.shift() ?? "llama",
    ficha: FICHAS.some(([id]) => id === j.ficha) ? j.ficha : fichasLibres.shift() ?? "torre",
    aro: /^#[0-9a-f]{6}$/i.test(j.color) ? j.color : coloresLibres.shift() ?? "#888888",
    n,
  }));
}

function primeraFoto(f) {
  inicio.hidden = true;
  pantalla.hidden = false;
  ponerDefs();
  if (!visor.isConnected) document.body.append(visor);
  vista = vistaDe(f);
  pantalla.append(armarTablero((d, i, c) => verCasilla(d, duenoDe(i), c), (tipo, m) => verCasilla({ tipo, n: 0 }, "", m)));
  posVista = f.jugadores.map((j) => j.posicion);
  ponerFichas(pantalla, vista, posVista);
  reloj = arrancarReloj(Date.now());
}

const duenoDe = (i) => {
  const d = foto?.duenos?.[i];
  return d === undefined ? "" : d === foto.yo ? "tuya" : foto.jugadores[d]?.nombre ?? "";
};

async function aplicarFoto(f, llego = Date.now()) {
  const primera = !foto;
  foto = f;
  if (primera) primeraFoto(f);
  for (const [n, j] of f.jugadores.entries()) {
    if (posVista[n] !== j.posicion) { posVista[n] = j.posicion; await mover(pantalla, n, j.posicion, 2); }
    pantalla.querySelector(`.ficha[data-j="${n}"]`)?.toggleAttribute("hidden", j.quebrado);
  }
  const num = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [Number(k), v]));
  pintarPropiedades(pantalla, { duenos: num(f.duenos), niveles: num(f.niveles), hipotecadas: f.hipotecadas ?? [], nombres: vista.map((v) => v.nombre), colores: vista.map((v) => v.aro) });
  f.casillas.forEach((c, i) => { const p = casillaDe(pantalla, i)?.querySelector(".precio"); if (p && c.precio) p.textContent = dinero(c.precio); });
  pintarJugadores(f);
  const propias = Object.entries(f.duenos ?? {}).filter(([, d]) => d === f.yo).map(([c]) => Number(c));
  const clave = `${f.jugadores[f.yo]?.efectivo}|${propias.join(",")}`;
  if (pantalla.dataset.pilas !== clave) { pantalla.dataset.pilas = clave; armarPilas(pantalla, f.jugadores[f.yo]?.efectivo ?? 0, propias); }
  segundos = f.subasta ? Math.max(0, f.subasta.segundos - (Date.now() - llego) / 1000) : 0;
  pintarAcciones(f);
  if (f.fase === "terminada") terminar(f);
}

function pintarJugadores(f) {
  const lista = $(".jugadores");
  lista.innerHTML = f.jugadores.map((j, n) => {
    const v = vista[n], marcas = [n === f.yo ? "Tú" : j.maquina && !/máquina/i.test(j.nombre) ? "Máquina" : "", j.en_comisaria ? "En la Comisaría" : "", j.quebrado ? "Quebró" : ""].filter(Boolean);
    return `<li class="jugador${n === f.turno && f.fase !== "terminada" ? " turno" : ""}${j.quebrado ? " fuera" : ""}"><img src="img/${v.personaje}.webp" alt="" width="64" height="64" style="--aro:${v.aro}"><div><b><i>${esc(j.nombre)}</i>${marcas.length ? `<em>${marcas.join(" · ")}</em>` : ""}</b><span>${dinero(j.efectivo)}</span></div></li>`;
  }).join("");
}

// ---------- Botones: solo lo que el servidor permite ----------
function pintarAcciones(f) {
  const titulo = $(".accion small"), caja = $(".accion .botones");
  const texto = tituloFase(f);
  if (titulo.textContent !== texto) titulo.textContent = texto;
  const clave = JSON.stringify(f.acciones_posibles ?? []);
  if (caja.dataset.clave === clave) { if (!esperando) activarBotones(true); return; }
  const abiertos = [...caja.querySelectorAll("details[open] summary")].map((s) => s.textContent);
  const enfocado = caja.contains(document.activeElement) ? document.activeElement.textContent : null;
  caja.dataset.clave = clave;
  caja.innerHTML = "";
  const acciones = f.acciones_posibles ?? [];
  for (const a of acciones.filter((x) => !POR_CASILLA[x.accion])) {
    if (a.accion === "pujar") for (const m of a.montos ?? []) boton(caja, `Ofrecer ${dinero(m)}`, "pujar", { monto: m });
    else boton(caja, etiqueta(a), a.accion, {});
  }
  for (const a of acciones.filter((x) => POR_CASILLA[x.accion])) elegirCasilla(caja, a);
  caja.querySelector("button")?.classList.add("boton-principal");
  caja.querySelectorAll("details").forEach((d) => { if (abiertos.includes(d.querySelector("summary").textContent)) d.open = true; });
  const volver = [...caja.querySelectorAll("button")].find((b) => b.textContent === enfocado) ?? (enfocado !== null || primeraVez ? caja.querySelector("button") : null);
  primeraVez = false;
  volver?.focus({ preventScroll: true });
  if (esperando) activarBotones(false);
}

function etiqueta(a) {
  switch (a.accion) {
    case "tirar": return "Lanzar dados";
    case "comprar": return `Comprar ${nombreDe(DATOS[a.casilla])} por ${dinero(a.precio)}`;
    case "no_comprar": return "No comprar (va a subasta)";
    case "retirarse": return "Retirarme de la subasta";
    case "pagar_fianza": return `Pagar fianza (${dinero(a.monto)})`;
    case "usar_carta": return "Usar Carta Fianza";
    case "pagar_deuda": return `Pagar deuda (${dinero(a.monto)})`;
    case "quebrar": return "Declararme en quiebra";
    case "terminar_turno": return "Terminar turno";
    default: return a.accion;
  }
}

// Se abre y muestra un botón por calle, con lo que cuesta o lo que te dan.
function elegirCasilla(caja, a) {
  const info = POR_CASILLA[a.accion];
  const grupo = document.createElement("details");
  grupo.className = "grupo";
  grupo.innerHTML = `<summary>${info.titulo}</summary><p>${info.ayuda}</p>`;
  for (const [c, m] of Object.entries(a.casillas ?? {})) boton(grupo, `${nombreDe(DATOS[c])} · ${info.dice} ${dinero(m)}`, a.accion, { casilla: Number(c) });
  caja.append(grupo);
}

function boton(padre, texto, accion, datos) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "boton";
  b.textContent = texto;
  b.addEventListener("click", () => {
    activarBotones(false);
    esperando = red?.enviar("accion", { accion, ...datos }) ?? -1;
    if (esperando < 0) { esperando = 0; avisar("No hay conexión con el servidor."); activarBotones(true); }
  });
  padre.append(b);
}
const activarBotones = (si) => document.querySelectorAll(".accion .botones button").forEach((b) => { b.disabled = !si; });

function tituloFase(f) {
  if (f.fase === "terminada") return "Partida terminada";
  if (f.subasta) return `Subasta de ${nombreDe(DATOS[f.subasta.casilla])}: ${f.subasta.postor < 0 ? "nadie ha ofrecido" : `${f.jugadores[f.subasta.postor].nombre} ofrece ${dinero(f.subasta.oferta)}`}`;
  if (f.deudas?.some((d) => d.deudor === f.yo)) return "Debes plata: págala, o vende o hipoteca para juntarla";
  if (f.turno !== f.yo) return `Turno de ${f.jugadores[f.turno]?.nombre ?? ""}`;
  if (f.fase === "tirar") return `Te toca, ${f.jugadores[f.yo].nombre}`;
  if (f.fase === "comprar") return `¿Compras ${nombreDe(DATOS[f.pendiente])}?`;
  return f.otra_tirada ? "Sacaste par: tira otra vez" : "Ya moviste. Cuando quieras, termina tu turno";
}
setInterval(() => {
  const r = $(".accion .reloj-subasta");
  if (foto?.subasta && segundos > 0) segundos = Math.max(0, segundos - 1);
  if (r) r.textContent = foto?.subasta ? `Quedan ${Math.ceil(segundos)} s` : "";
}, 1000);

// ---------- Animación de lo que pasó ----------
async function animar(eventos) {
  const prisa = pendientes > 3 || quieto;
  for (const [k, e] of eventos.entries()) {
    const antes = eventos[k - 1];
    // El servidor manda el arriendo y luego el pago del mismo cobro: se cuenta una sola vez.
    const repetido = e.tipo === "pago" && antes?.tipo === "arriendo" && antes.jugador === e.jugador && antes.monto === e.monto;
    const texto = repetido ? "" : textoEvento(e, foto, eventos[k + 1]);
    if (texto) avisar(texto);
    const n = e.jugador;
    switch (e.tipo) {
      case "dados": {
        SONIDOS.dados();
        const mesa = mesaDe(pantalla);
        if (prisa) mesa.dados.forEach((d, k) => mostrar(d, e.dados[k]));
        else await rodar(mesa, mesa.dados, e.dados);
        break;
      }
      case "movimiento": await caminar(n, e.casilla, prisa); break;
      case "comisaria":
        SONIDOS.sirena();
        posVista[n] = e.casilla;
        await mover(pantalla, n, e.casilla, 3);
        SONIDOS.carcel();
        break;
      case "salida": case "cobro": case "subasta_ganada": SONIDOS.monedas(); break;
      case "compra": SONIDOS.monedas(); break;
      case "arriendo": case "pago": SONIDOS.monedas(); break;
      case "construccion": SONIDOS.calle(); break;
      case "carta": {
        const tipo = e.mazo === "caja_vecinal" ? "caja" : "sorpresa";
        SONIDOS[tipo]();
        if (n === foto?.yo && !prisa && !visor.open) {
          const i = textos[tipo].findIndex((t) => t === e.texto || t.replace("*Carta Fianza*", "Carta Fianza. ") === e.texto);
          verCasilla({ tipo, n: Math.max(0, i) }, "", null, e.texto);
        }
        break;
      }
      case "quiebra": SONIDOS.carcel(); break;
      case "fin": ultimoFin = e; break;
      default: break;
    }
    if (!prisa) await espera(120);
  }
}

// Avanza casilla por casilla; más de 12 pasos es un salto (carta que manda lejos).
async function caminar(n, destino, prisa) {
  const desde = posVista[n] ?? 0, pasos = (destino - desde + TOTAL) % TOTAL;
  posVista[n] = destino;
  if (prisa || pasos === 0 || pasos > 12) { await mover(pantalla, n, destino, pasos > 12 ? 3 : 1); }
  else for (let k = 1; k <= pasos; k++) { await mover(pantalla, n, (desde + k) % TOTAL); SONIDOS.paso(); }
  SONIDOS.ficha(vista[n]?.ficha);
  sonar(DATOS[destino]);
}

function avisar(texto) {
  const lista = $(".bitacora"), li = document.createElement("li");
  li.textContent = texto;
  lista.append(li);
  while (lista.children.length > 5) lista.firstElementChild.remove();
}

function terminar(f) {
  clearInterval(reloj);
  const g = f.jugadores[f.ganador];
  const porPatrimonio = ultimoFin?.motivo === "patrimonio" ? " por tener más patrimonio" : "";
  const yo = f.jugadores[f.yo];
  const perdiste = yo?.quebrado ? "Quebraste. " : f.ganador !== f.yo ? "Perdiste. " : "";
  $("#final-texto").textContent = g ? (f.ganador === f.yo ? `¡Ganaste la partida${porPatrimonio}!` : `${perdiste}${g.nombre} ganó la partida${porPatrimonio}.`) : "La partida terminó.";
  $("#final").showModal();
}
$("#otra").addEventListener("click", () => location.reload());

pintarInicio();
$("#nombre").focus();
