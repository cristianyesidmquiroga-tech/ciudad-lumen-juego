import { direccionServidor, conectar } from "../js/conexion.js";
import { CASILLAS } from "./ciudad.js";

// La partida con el servidor. Mientras el jugador maneja, los eventos y la foto de su jugada esperan:
// así el cuadro de compra o la carta salen al llegar a la casilla, no antes.
const VERSION = 2;
const SALTO = 24;

// La sala se arma con las máquinas pero no empieza sola: primero todos van a pie a su vehículo (alSala avisa
// cómo va la sala, con las ventajas de Difícil) y subirseYEmpezar elige el color y arranca la partida.
// Con codigo, entra a la sala de otra persona en vez de crear una (varias personas, cada una en su equipo).
export async function iniciarPartida({ nombre, rivales, nivel, codigo = null }, { alFoto, alEventos, alConducir, alError, alCerrar, alSala, alBienvenida }) {
  // cortado: ya se avisó por qué termina la conexión, para no avisarlo dos veces al cerrarse.
  // enSala: ya llegó la bienvenida; desde ahí un error (color ocupado, etc.) no corta la conexión.
  let foto = null, empezo = false, conduciendo = false, esperando = 0, cortado = false, enSala = false;
  let guardados = { eventos: [], foto: null };

  const red = conectar(await direccionServidor(), {
    alAbrir() {
      red.enviar("hola", { version: VERSION });
      if (codigo) red.enviar("unirse", { codigo, nombre });
      else red.enviar("crear_sala", { nombre });
    },
    alMensaje(t, d, n) {
      if (n && n === esperando && (t === "foto" || t === "error")) esperando = 0;
      if (t === "bienvenida") {
        enSala = true;
        alBienvenida?.(d);
        if (!codigo) for (let k = 0; k < rivales; k++) red.enviar("agregar_maquina", { nivel });
      } else if (t === "sala") {
        if (!empezo && Array.isArray(d.puestos)) alSala?.(d);
      } else if (t === "foto") {
        empezo = true;
        recibirFoto(d);
      } else if (t === "eventos") {
        recibirEventos(d.eventos ?? []);
      } else if (t === "error" && d.codigo === "sala_cerrada") {
        cortado = true;
        alCerrar(d.texto ?? "La sala se cerró.", empezo);
      } else if (t === "error") {
        // Antes de entrar a una sala el error es definitivo (código que no existe, sala llena, nombre rechazado).
        const definitivo = !enSala;
        if (definitivo) cortado = true;
        alError(d.texto ?? "No se pudo hacer eso.", empezo, { codigo: d.codigo, definitivo });
        if (definitivo) red.cerrar();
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
    subirseYEmpezar: (color) => red.enviar("elegir", { color }) > 0 && red.enviar("empezar") > 0,
    elegir: (datos) => red.enviar("elegir", datos) > 0,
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
