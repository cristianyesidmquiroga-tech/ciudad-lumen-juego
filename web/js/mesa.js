// Piezas del tablero que comparten la muestra y el juego: casillas, fichas, visor, dados y sonidos.
import { dinero, billetes, frente, calles, escritura, estadoCasas, estacionesMetro, metro, textos, suerte, dorso, nombreSuerte } from "./impresos.js";
import { SONIDOS } from "./sonidos.js";
import { crearDado } from "./dados.js";

const CASILLAS = "S1C11E222K33?3E444P5C55E666A77?7E888";
export const TOTAL = CASILLAS.length;
export const COMISARIA = 9;
export const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const icono = (trazo) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${trazo}</svg>`;

const ESQUINAS = {
  S: { nombre: "Salida", nota: "Cobras L 250 al pasar", color: "#1f8a5b", texto: "Cobras L 250 cada vez que pasas. Si tienes casas o edificios, el banco te descuenta un poco: es el predial.", icono: '<path d="M20 12H5M11 5l-7 7 7 7"/>' },
  K: { nombre: "Comisaría", nota: "Si solo caes, de visita", color: "#1c2b4b", texto: "Si solo caes aquí, estás de visita.", icono: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>' },
  P: { nombre: "Parque Central", nota: "Descansa, no pasa nada", color: "#4f8f3a", texto: "Descansa: aquí no pasa nada.", icono: '<path d="M12 22v-5M8 17h8l-4-6h3l-3-5h2l-4-5-4 5h2l-3 5h3z"/>' },
  A: { nombre: "¡A la comisaría!", nota: "Vas sin cobrar Salida", color: "#b8322a", texto: "Vas directo a la Comisaría sin cobrar Salida.", icono: '<path d="M7 18v-6a5 5 0 0 1 10 0v6M5 18h14v3H5zM12 2v2M4.2 5.2l1.4 1.4M19.8 5.2l-1.4 1.4"/>' },
};
const LADO = (i) => (i < 9 ? "abajo" : i < 18 ? "izq" : i < 27 ? "arriba" : "der");

function celda(i) {
  if (i === 0) return [10, 10];
  if (i < 9) return [10, 10 - i];
  if (i === 9) return [10, 1];
  if (i < 18) return [19 - i, 1];
  if (i === 18) return [1, 1];
  if (i < 27) return [1, i - 17];
  if (i === 27) return [1, 10];
  return [i - 26, 10];
}

// Qué hay en cada casilla: calle, estación, carta o esquina.
export const DATOS = (() => {
  let calle = 0, estacion = 0, suerteN = 0;
  return [...CASILLAS].map((t, i) => {
    if (/\d/.test(t)) return { tipo: "calle", k: { ...calles[calle++], casas: 0 } };
    if (t === "E") return { tipo: "metro", nombre: estacionesMetro[estacion++] };
    if (t === "?" || t === "C") return { tipo: t === "?" ? "sorpresa" : "caja", n: suerteN++ };
    return { tipo: "esquina", letra: t, ...ESQUINAS[t] };
  });
})();

const casitas = (n) => (n === 5 ? '<i class="edificio"></i>' : '<i class="casa"></i>'.repeat(n));
const urlFicha = (f) => new URL(`img/fichas/${f}.webp`, location.href).href;
export const fichaHTML = (j, n) => `<span class="ficha" data-j="${n}" style="--aro:${j.aro};--img:url('${urlFicha(j.ficha)}')"><i class="tinte"></i><img src="img/fichas/${j.ficha}.webp" alt="" width="64" height="64"></span>`;

function contenido(d) {
  if (d.tipo === "calle") {
    const k = d.k;
    return `<span class="banda" style="--c:${k.barrio.color}">${casitas(k.casas)}</span><span class="nombre">${k.nombre}</span>
      <img src="img/${k.img}.webp" alt="" width="120" height="90" loading="lazy"><span class="precio">${dinero(k.precio)}</span>`;
  }
  if (d.tipo === "metro") return `<span class="nombre">${d.nombre}</span><img src="img/metro.webp" alt="" width="120" height="90" loading="lazy"><span class="precio">${dinero(250)}</span>`;
  if (d.tipo === "esquina") return `<span class="icono">${icono(d.icono)}</span><span class="nombre">${d.nombre}</span><span class="nota">${d.nota}</span>`;
  return `<span class="nombre">${nombreSuerte[d.tipo]}</span><img class="redonda" src="img/${d.tipo}.webp" alt="" width="90" height="90" loading="lazy">`;
}
export const nombreDe = (d) => (d.tipo === "calle" ? d.k.nombre : d.tipo === "metro" ? d.nombre : d.tipo === "esquina" ? d.nombre : nombreSuerte[d.tipo]);

// Varias fichas en la misma casilla se reparten para que se vean todas.
const PUNTOS = [[30, 36], [70, 36], [30, 72], [70, 72], [50, 54], [50, 18]];
const PUNTOS_ESQUINA = [[20, 14], [50, 14], [80, 14], [16, 40], [84, 40], [50, 30]];
export function repartir(casilla) {
  const fichas = [...casilla.querySelectorAll(".ficha")];
  fichas.forEach((f, k) => {
    const solo = fichas.length === 1, puntos = casilla.classList.contains("esquina") ? PUNTOS_ESQUINA : PUNTOS;
    f.classList.toggle("junta", !solo);
    f.style.insetInlineStart = solo ? "" : `${puntos[k][0]}%`;
    f.style.insetBlockStart = solo ? "" : `${puntos[k][1]}%`;
  });
}

// Cada casilla tiene su sonido: al tocarla y al caer en ella.
export function sonar(d) {
  if (d.tipo === "calle") SONIDOS.calle();
  else if (d.tipo === "metro") SONIDOS.tren();
  else if (d.tipo === "sorpresa" || d.tipo === "caja") SONIDOS[d.tipo]();
  else if (d.letra === "K") SONIDOS.carcel();
  else if (d.letra === "P") SONIDOS.parque();
  else if (d.letra === "A") SONIDOS.sirena();
  else if (d.letra === "S") SONIDOS.monedas();
}

// Tablero sin dueños ni fichas: eso lo pintan ponerFichas y pintarPropiedades.
export function armarTablero(alTocar, alMazo) {
  const t = document.createElement("div");
  t.className = "tablero";
  DATOS.forEach((d, i) => {
    const [fila, col] = celda(i);
    const c = document.createElement("button");
    c.type = "button";
    c.className = `casilla ${d.tipo === "esquina" ? "esquina" : LADO(i)}`;
    c.dataset.i = i;
    if (d.tipo === "esquina") c.style.setProperty("--e", d.color);
    c.style.gridArea = `${fila} / ${col}`;
    c.setAttribute("aria-label", `${nombreDe(d)}. Ver carta`);
    c.innerHTML = `<span class="lamina">${contenido(d)}</span>`;
    c.addEventListener("click", () => { sonar(d); alTocar(d, i, c); });
    t.append(c);
  });
  const centro = document.createElement("div");
  centro.className = "centro-tab";
  centro.innerHTML = `<div class="logo"><strong>CIUDAD LUMEN</strong><span class="reloj" role="timer" aria-label="Tiempo de partida">${icono('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>')}<time>00:00:00</time></span></div>`;
  for (const tipo of ["sorpresa", "caja"]) {
    const m = document.createElement("button");
    m.type = "button";
    m.className = `baraja ${tipo}`;
    m.setAttribute("aria-label", `Mazo de ${nombreSuerte[tipo]}: ver una carta`);
    m.innerHTML = dorso(tipo);
    m.addEventListener("click", () => { SONIDOS[tipo](); alMazo(tipo, m); });
    centro.append(m);
  }
  t.append(centro);
  return t;
}

export const casillaDe = (pantalla, i) => pantalla.querySelector(`.casilla[data-i="${i}"]`);

// Pone cada ficha en su casilla. jugadores: [{ aro, ficha }], posiciones: índice de casilla por jugador.
export function ponerFichas(pantalla, jugadores, posiciones) {
  pantalla.querySelectorAll(".tablero .ficha").forEach((f) => f.remove());
  jugadores.forEach((j, n) => casillaDe(pantalla, posiciones[n])?.insertAdjacentHTML("beforeend", fichaHTML(j, n)));
  pantalla.querySelectorAll(".tablero .casilla").forEach(repartir);
}

// Dueños, casas e hipotecas. duenos y niveles: { casilla: valor }; nombres y colores por jugador.
export function pintarPropiedades(pantalla, { duenos = {}, niveles = {}, hipotecadas = [], nombres = [], colores = [] }) {
  DATOS.forEach((d, i) => {
    const c = casillaDe(pantalla, i);
    if (!c) return;
    const dueno = duenos[i];
    c.querySelector(".marca")?.remove();
    if (dueno !== undefined && dueno >= 0) c.insertAdjacentHTML("beforeend", `<span class="marca" style="--aro:${colores[dueno] ?? "#888"}"></span>`);
    c.classList.toggle("hipotecada", hipotecadas.includes(i));
    c.setAttribute("aria-label", `${nombreDe(d)}${dueno >= 0 && nombres[dueno] ? `, de ${nombres[dueno]}` : ""}${hipotecadas.includes(i) ? ", hipotecada" : ""}. Ver carta`);
    if (d.tipo === "calle") {
      d.k.casas = niveles[i] ?? 0;
      const banda = c.querySelector(".banda");
      if (banda) banda.innerHTML = casitas(d.k.casas);
    }
  });
}

// Una sola pila de billetes y, si hay, un solo mazo con las escrituras de quien mira.
export function armarPilas(pantalla, plata, propias) {
  pantalla.querySelectorAll(":scope > .monton, :scope > .mazo, :scope > .abanico").forEach((e) => e.remove());
  const pila = document.createElement("div");
  pila.className = "monton";
  pila.setAttribute("role", "img");
  pila.setAttribute("aria-label", `Tu plata: ${dinero(plata)}`);
  pila.innerHTML = [billetes[3], billetes[4], billetes[5]].map((b) => `<span class="billete">${frente(b)}</span>`).join("");
  pantalla.append(pila);
  if (!propias.length) return;
  const mazo = document.createElement("button");
  mazo.type = "button";
  mazo.className = "mazo";
  mazo.setAttribute("aria-label", `Ver mis ${propias.length} escrituras`);
  mazo.innerHTML = `${carta(DATOS[propias[0]])}<span class="cuenta">${propias.length}</span>`;
  mazo.addEventListener("click", () => abrirAbanico(pantalla, propias, mazo));
  pantalla.append(mazo);
}
const carta = (d) => (d.tipo === "calle" ? escritura(d.k) : metro(d.nombre));

function abrirAbanico(pantalla, propias, origen) {
  let capa = pantalla.querySelector(".abanico");
  if (!capa) {
    capa = document.createElement("div");
    capa.className = "abanico";
    capa.setAttribute("role", "group");
    capa.setAttribute("aria-label", "Mis escrituras");
    capa.innerHTML = `<h4>Mis escrituras</h4><button class="cerrar" type="button" aria-label="Guardar escrituras">${icono('<path d="M6 6l12 12M18 6 6 18"/>')}</button>`;
    propias.forEach((c, i) => {
      const e = document.createElement("button");
      e.type = "button";
      e.className = "escritura";
      e.style.cssText = `--i:${i};--n:${propias.length}`;
      e.innerHTML = carta(DATOS[c]);
      e.addEventListener("click", () => { SONIDOS.carta(); verCasilla(DATOS[c], "tuya", e); });
      capa.append(e);
    });
    const cerrar = () => { capa.hidden = true; origen.focus(); };
    capa.querySelector(".cerrar").addEventListener("click", cerrar);
    capa.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !visor.open) cerrar(); });
    pantalla.append(capa);
  }
  capa.hidden = false;
  SONIDOS.carta();
  capa.querySelector(".escritura").focus({ preventScroll: true });
}

// Visor grande para revisar cualquier casilla o carta.
export const visor = document.createElement("dialog");
visor.className = "visor";
visor.setAttribute("closedby", "any");
visor.setAttribute("aria-labelledby", "visor-titulo");
visor.innerHTML = `<button class="cerrar" type="button" aria-label="Cerrar">${icono('<path d="M6 6l12 12M18 6 6 18"/>')}</button><div class="visor-carta"></div><div class="visor-texto"><h2 id="visor-titulo"></h2><p></p></div>`;
visor.querySelector(".cerrar").addEventListener("click", () => visor.close());
visor.addEventListener("click", (e) => { if (e.target === visor) visor.close(); });

// dueno: nombre de quien la tiene, "tuya", o vacío si está a la venta. texto: el de la carta que salió.
export function verCasilla(d, dueno, origen, textoCarta) {
  if (!visor.isConnected) document.body.append(visor);
  const zona = visor.querySelector(".visor-carta");
  const titulo = visor.querySelector("h2");
  const texto = visor.querySelector("p");
  titulo.textContent = nombreDe(d);
  const de = !dueno ? "Sin dueño: está a la venta." : dueno === "tuya" ? "Es tuya." : `Es de ${dueno}.`;
  if (d.tipo === "calle") {
    zona.innerHTML = escritura(d.k);
    texto.textContent = `${d.k.barrio.nombre}. ${de} ${estadoCasas(d.k.casas)}.`;
  } else if (d.tipo === "metro") {
    zona.innerHTML = metro(d.nombre);
    texto.textContent = de;
  } else if (d.tipo === "esquina") {
    zona.innerHTML = `<div class="esquina-grande" style="--e:${d.color}">${icono(d.icono)}<b>${d.nombre}</b><span>${d.nota}</span></div>`;
    texto.textContent = d.texto;
  } else {
    const lista = textos[d.tipo], n = d.n % lista.length;
    zona.innerHTML = suerte(d.tipo, textoCarta ?? lista[n], n + 1);
    texto.textContent = textoCarta ? "Esta es la carta que salió." : "Al caer aquí tomas la carta de arriba del mazo, haces lo que dice y vuelve al fondo.";
  }
  visor.addEventListener("close", () => origen?.focus({ preventScroll: true }), { once: true });
  visor.showModal();
}

// Salto con física: sube en arco, cae con gravedad y se aplasta un poco al tocar la casilla.
export async function saltar(ficha, cambiar, alto = 1) {
  const antes = ficha.getBoundingClientRect();
  cambiar();
  if (quieto) return;
  const despues = ficha.getBoundingClientRect();
  const dx = antes.left - despues.left, dy = antes.top - despues.top;
  const h = Math.max(despues.height * .9, Math.hypot(dx, dy) * .45) * alto;
  const t = (k) => `translate(${dx * (1 - k)}px, ${dy * (1 - k) - 4 * h * k * (1 - k)}px)`;
  const sobre = ficha.parentElement;
  sobre.style.zIndex = 5;
  const marcos = [0, .2, .4, .6, .8, 1].map((k) => ({ transform: `${t(k)} scale(${1 + .12 * Math.sin(Math.PI * k)})`, offset: k }));
  await ficha.animate(marcos, { duration: 380 * Math.sqrt(alto), easing: "cubic-bezier(.33, 0, .67, 1)" }).finished;
  await ficha.animate([{ transform: "scale(1.12, .84)" }, { transform: "scale(.96, 1.05)" }, { transform: "scale(1)" }], { duration: 220, easing: "ease-out" }).finished;
  sobre.style.zIndex = "";
}

// Lleva la ficha de una casilla a otra dando un salto.
export function mover(pantalla, n, destino, alto) {
  const ficha = pantalla.querySelector(`.ficha[data-j="${n}"]`);
  if (!ficha) return Promise.resolve();
  return saltar(ficha, () => { const antes = ficha.parentElement; casillaDe(pantalla, destino).append(ficha); repartir(antes); repartir(casillaDe(pantalla, destino)); }, alto);
}

// Los dados ruedan en el centro del tablero, con el estilo de la sala.
export function mesaDe(pantalla) {
  let mesa = pantalla.querySelector(".mesa-tab");
  if (!mesa) {
    mesa = document.createElement("div");
    mesa.className = "mesa-tab";
    const estilo = pantalla.classList.contains("noche") ? "titanio" : "cristal";
    mesa.dados = [crearDado(estilo), crearDado(estilo)];
    for (const d of mesa.dados) mesa.append(d.lanzador);
    pantalla.querySelector(".centro-tab").append(mesa);
  }
  mesa.style.setProperty("--lado", `${Math.max(26, Math.round(mesa.parentElement.clientWidth * .085))}px`);
  return mesa;
}

// Reloj de la partida desde el instante que se le pase.
export function arrancarReloj(inicio) {
  const dos = (n) => String(n).padStart(2, "0");
  const marcar = () => {
    const t = Math.max(0, Math.floor((Date.now() - inicio) / 1000));
    const texto = `${dos(Math.floor(t / 3600))}:${dos(Math.floor(t / 60) % 60)}:${dos(t % 60)}`;
    for (const r of document.querySelectorAll(".reloj time")) { r.textContent = texto; r.dateTime = `PT${t}S`; }
  };
  marcar();
  return setInterval(marcar, 1000);
}
