// Sala de espera para jugar entre varias personas: el código para invitar, quién está y quién ya se subió.
// El vehículo de cada persona viaja en su ficha (el servidor no conoce los vehículos): así todos ven lo mismo.
import { esc } from "../js/mesa.js";

export const COLORES = ["#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#12a594", "#0090ff", "#3e63dd", "#8e4ec6", "#d6409f", "#8b5a2b"];
const FICHAS_DE = { hipercarro: ["torre", "taza"], deportivo: ["chiva", "paraguas"], moto: ["bici"], carro: ["llave"] };
const FICHAS = ["torre", "chiva", "bici", "taza", "paraguas", "llave"];
export const TIPO_DE_FICHA = { torre: "hipercarro", taza: "hipercarro", chiva: "deportivo", paraguas: "deportivo", bici: "moto", llave: "carro" };
const NOMBRE_TIPO = { hipercarro: "hipercarro", deportivo: "deportivo", moto: "moto", carro: "fórmula" };

const personas = (sala) => sala.puestos.filter((p) => !p.maquina);
// Una persona está lista cuando ya eligió ficha: el servidor no le pone ficha a nadie hasta que la elige.
export const lista = (p) => p.maquina || Boolean(p.ficha);
export const soyAnfitrion = (sala) => sala.anfitrion === sala.yo;

// libres: lo que no tienen otras personas de la sala (las máquinas ceden lo suyo).
function libres(sala, campo, todos) {
  const usados = new Set(personas(sala).filter((p) => p.puesto !== sala.yo).map((p) => String(p[campo] ?? "").toLowerCase()));
  return todos.filter((v) => !usados.has(v));
}
export const colorLibre = (sala, preferido, menos = []) => libres(sala, "color", COLORES).filter((c) => !menos.includes(c)).sort((a, b) => (b === preferido) - (a === preferido))[0];
export function fichaLibre(sala, tipo, menos = []) {
  const disponibles = libres(sala, "ficha", FICHAS).filter((f) => !menos.includes(f));
  return (FICHAS_DE[tipo] ?? []).find((f) => disponibles.includes(f)) ?? disponibles[0];
}

// cuantosListos cuenta personas montadas; se puede empezar con todas listas y al menos dos puestos.
export function cuantosListos(sala) {
  const gente = personas(sala);
  return { listos: gente.filter(lista).length, total: gente.length, puede: sala.puestos.length >= 2 && gente.every(lista) };
}

export function enlaceInvitacion(codigo) {
  const url = new URL(location.href);
  url.search = `?sala=${encodeURIComponent(codigo)}`;
  url.hash = "";
  return url.href;
}

// pintarPuestos llena la lista de la sala: nombre, si es máquina, si es quien organiza y si ya se subió.
export function pintarPuestos(lista_, sala) {
  lista_.innerHTML = sala.puestos.map((p) => {
    const color = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#9aa3b5";
    const marcas = [p.puesto === sala.yo ? "tú" : "", p.puesto === sala.anfitrion ? "organiza" : "", p.maquina ? "máquina" : ""].filter(Boolean).join(" · ");
    const estado = p.maquina ? "lista" : p.ficha ? `en su ${NOMBRE_TIPO[TIPO_DE_FICHA[p.ficha]] ?? "vehículo"}` : "caminando";
    return `<li style="--c:${color}"><b>${esc(p.nombre)}</b>${marcas ? `<small>${esc(marcas)}</small>` : ""}<span class="${lista(p) ? "lista" : ""}">${esc(estado)}</span></li>`;
  }).join("");
}

// rivalesDe: los demás puestos, para la escena a pie.
export const rivalesDe = (sala) => sala.puestos.filter((p) => p.puesto !== sala.yo)
  .map((p) => ({ puesto: p.puesto, nombre: p.nombre, color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#888888", listo: !p.maquina && Boolean(p.ficha), maquina: p.maquina }));
