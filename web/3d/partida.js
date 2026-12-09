import { direccionServidor, conectar } from "../js/conexion.js";
import { CASILLAS } from "./ciudad.js";

// La partida con el servidor. Mientras el jugador maneja, los eventos y la foto de su jugada esperan:
// así el cuadro de compra o la carta salen al llegar a la casilla, no antes.
const VERSION = 2;
const SALTO = 24;

// En Difícil no se empieza solo: alVentajas muestra antes cómo juegan las máquinas y la persona decide.
export async function iniciarPartida({ nombre, color, rivales, nivel }, { alFoto, alEventos, alConducir, alError, alCerrar, alVentajas }) {
  // cortado: ya se avisó por qué termina la conexión, para no avisarlo dos veces al cerrarse.
  let foto = null, empezo = false, conduciendo = false, esperando = 0, cortado = false;
  let guardados = { eventos: [], foto: null };

  const red = conectar(await direccionServidor(), {
    alAbrir() {
      red.enviar("hola", { version: VERSION });
      red.enviar("crear_sala", { nombre });
    },
    alMensaje(t, d, n) {
      if (n && n === esperando && (t === "foto" || t === "error")) esperando = 0;
      if (t === "bienvenida") {
        red.enviar("elegir", { color });
        for (let k = 0; k < rivales; k++) red.enviar("agregar_maquina", { nivel });
        if (nivel !== "dificil") red.enviar("empezar");
      } else if (t === "sala") {
        if (!empezo && nivel === "dificil" && Array.isArray(d.ventajas) && d.ventajas.length) alVentajas?.(d.ventajas.filter((v) => typeof v === "string"));
      } else if (t === "foto") {
        empezo = true;
        recibirFoto(d);
      } else if (t === "eventos") {
        recibirEventos(d.eventos ?? []);
      } else if (t === "error" && d.codigo === "sala_cerrada") {
        cortado = true;
        alCerrar(d.texto ?? "La sala se cerró.", empezo);
      } else if (t === "error") {
        if (!empezo) cortado = true;
        alError(d.texto ?? "No se pudo hacer eso.", empezo);
        if (!empezo) red.cerrar();
      }
    },
    // alCerrar(texto, empezo): texto vacío es una caída sin aviso del servidor.
    alCerrar() {
      if (!cortado) alCerrar("", empezo);
      cortado = true;
    },
  });

  function recibirFoto(f) {
    if (conduciendo) {
      guardados.foto = f;
      return;
    }
    foto = f;
    alFoto(f);
  }

  // recibirEventos busca el último movimiento propio: si es hacia adelante, el jugador lo maneja.
  function recibirEventos(lista) {
    if (conduciendo) {
      guardados.eventos.push(...lista);
      return;
    }
    const yo = foto?.yo;
    const mov = lista.filter((e) => e.jugador === yo && e.tipo === "movimiento").at(-1);
    const preso = lista.some((e) => e.jugador === yo && e.tipo === "comisaria");
    const desde = foto?.jugadores[yo]?.posicion;
    const adelante = mov ? (mov.casilla - desde + CASILLAS) % CASILLAS : 0;
    if (!mov || preso || adelante === 0 || adelante > SALTO) {
      alEventos(lista);
      return;
    }
    conduciendo = true;
    alEventos(lista.filter((e) => e.tipo === "dados"));
    guardados = { eventos: lista.filter((e) => e.tipo !== "dados"), foto: null };
    alConducir(desde, mov.casilla);
  }

  // enviar devuelve false si no hay conexión; si salió, nada se ofrece hasta la respuesta.
  function enviar(accion, datos = {}) {
    const n = red.enviar("accion", { accion, ...datos });
    if (n < 0) return false;
    esperando = n;
    return true;
  }

  return {
    empezar: () => red.enviar("empezar") > 0,
    tirar: () => enviar("tirar"),
    accion: enviar,
    ocupado: () => esperando !== 0,
    // llegue suelta lo que esperaba: primero los eventos y luego la foto.
    llegue() {
      conduciendo = false;
      alEventos(guardados.eventos);
      const f = guardados.foto;
      guardados = { eventos: [], foto: null };
      if (f) recibirFoto(f);
    },
  };
}
