import * as THREE from "./three.js";
import { crearCiudad, puntoCasilla, enCalle } from "./ciudad.js";
import { crearCasilla, actualizarCasilla } from "./casillas.js";
import { crearVehiculo, METROS } from "./vehiculos.js";
import { crearControles } from "./controles.js";
import { crearRecorrido } from "./recorrido.js";
import { crearOtros } from "./otros.js";
import { iniciarPartida } from "./partida.js";
import { montarInterfaz } from "./interfaz.js";
import { semilla } from "./texturas.js";
import { ambiente } from "./ambiente.js";
import { cargarModelos, vestirCabina as vestir } from "./modelos.js";
import { crearRetrovisor } from "./espejos.js";
import { crearPantalla } from "./pantalla.js";
import { DATOS, sonar } from "../js/mesa.js";

// Ciudad Lumen en 3D: el servidor decide los dados y la casilla; el jugador maneja hasta ella en primera persona.
const SEGUNDOS_TURNO = 20;
const COLOR = { carro: "#e5484d", hipercarro: "#3e63dd", deportivo: "#f76b15", moto: "#0090ff" };
const $ = (s) => document.querySelector(s);
const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

const lienzo = $("#escena");
const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
render.toneMapping = THREE.NeutralToneMapping;
render.toneMappingExposure = 1.05;

const escena = new THREE.Scene();
escena.background = new THREE.Color(0xa9d3ee);
escena.environment = ambiente(render);
escena.fog = new THREE.Fog(0xa9d3ee, 60, 170);
escena.add(new THREE.HemisphereLight(0xdff1ff, 0x5b7a3a, 1.6));
const sol = new THREE.DirectionalLight(0xfff1d6, 2.6);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 });
sol.shadow.bias = -0.0005;
escena.add(sol, sol.target);

const { lotes } = crearCiudad(escena, semilla(2026), crearCasilla);
const recorrido = crearRecorrido(escena);
const controles = crearControles($("#mandos"), lienzo);
const otros = crearOtros(escena);
const camara = new THREE.PerspectiveCamera(72, 1, 0.03, 400);
camara.position.set(58, 32, 58);
camara.lookAt(0, 0, 0);
const reloj = new THREE.Timer();
const retrovisor = crearRetrovisor(render, escena);
const pantalla = crearPantalla();
const estado = { vehiculo: null, tipo: "carro", casilla: 0, destino: 0, partida: null, interfaz: null, enSala: false, foto: null };

function ajustar() {
  const { clientWidth: w, clientHeight: h } = lienzo;
  render.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
}
new ResizeObserver(ajustar).observe(lienzo);

function subirAlVehiculo(casilla) {
  const v = crearVehiculo(estado.tipo, COLOR[estado.tipo]);
  const { punto, dir } = puntoCasilla(casilla);
  v.colocar(punto, dir);
  v.cabina.add(camara);
  camara.position.copy(v.ojo);
  camara.rotation.order = "YXZ";
  camara.rotation.set(v.mirada, 0, 0);
  escena.add(v.grupo);
  vestirCabina(v);
  estado.vehiculo = v;
  estado.casilla = casilla;
}

// vestirCabina: los espejos del modelo reflejan lo de atrás y la pantalla marca la velocidad real.
function vestirCabina(v) {
  vestir(v.cuerpo, { espejo: retrovisor.material, tablero: pantalla.material, pantallas: pantalla.carroDe });
  retrovisor.montar(v.cabina, v.cola + 0.1, v.ojo.y);
}

// alFoto: la foto es la verdad; si la casilla cambió sin manejar (Comisaría o carta), el vehículo salta.
function alFoto(f) {
  estado.foto = f;
  estado.interfaz.pintar(f);
  const colores = f.jugadores.map((j) => j.color);
  lotes.forEach((g, i) => {
    const dueno = f.duenos?.[i];
    actualizarCasilla(g, dueno === undefined ? {} : { dueno, color: colores[dueno], nivel: f.niveles?.[i] ?? 0, hipotecada: f.hipotecadas?.includes(i) });
  });
  otros.actualizar(f);
  const mia = f.jugadores[f.yo].posicion;
  if (!estado.vehiculo) subirAlVehiculo(mia);
  else if (mia !== estado.casilla && !recorrido.activo) {
    const { punto, dir } = puntoCasilla(mia);
    estado.vehiculo.colocar(punto, dir);
    estado.casilla = mia;
  }
}

// mostrarDados: el último tiro de la tanda rueda en la pantalla del vehículo, con el nombre de quien tiró.
function mostrarDados(lista) {
  const tiro = lista.filter((e) => e.tipo === "dados").at(-1);
  if (!tiro || !estado.foto) return;
  const yo = tiro.jugador === estado.foto.yo;
  pantalla.lanzarDados(tiro.dados, yo ? null : estado.foto.jugadores[tiro.jugador]?.nombre ?? "Rival");
}

function alConducir(desde, hasta) {
  estado.destino = hasta;
  recorrido.iniciar(desde, hasta, Infinity);
  estado.interfaz.contador(SEGUNDOS_TURNO, () => { recorrido.piloto = true; });
  estado.interfaz.avisar("¡A manejar! Sigue la flecha amarilla hasta tu casilla.");
}

// llegar: suena la casilla, como en el tablero 2D, y salen la compra o la carta que esperaban.
function llegar() {
  if (DATOS[estado.destino]) sonar(DATOS[estado.destino]);
  estado.casilla = estado.destino;
  estado.interfaz.contador(0);
  estado.partida.llegue();
}

function cuadro(tiempo) {
  reloj.update(tiempo);
  const dt = Math.min(reloj.getDelta(), 0.05);
  otros.mover(dt);
  const v = estado.vehiculo;
  if (v) {
    const entrada = !recorrido.activo ? { detener: 1 } : recorrido.piloto ? recorrido.pilotar(v) : controles.leer();
    v.actualizar(dt, entrada, enCalle);
    const vista = controles.mirar(dt), suave = Math.min(1, 10 * dt);
    camara.rotation.y += (vista.giro - camara.rotation.y) * suave;
    camara.rotation.x += (v.mirada + vista.alto - camara.rotation.x) * suave;
    $("#al-frente").hidden = Math.abs(vista.giro) < .15 && Math.abs(vista.alto) < .1;
    if (recorrido.actualizar(dt, v).llego) llegar();
    const kmh = Math.abs(v.velocidad) * METROS * 3.6;
    $("#velocidad").textContent = `${Math.round(kmh)} km/h`;
    const p = v.grupo.position;
    pantalla.actualizar(dt, kmh, Math.abs(v.velocidad) / 11, { yo: { x: p.x, z: p.z, rumbo: v.rumbo }, otros: otros.posiciones(), destino: recorrido.activo ? estado.destino : null, tiempo: tiempo / 1000 });
    retrovisor.actualizar();
    if (!menosMovimiento.matches) {
      camara.fov = 72 + Math.min(12, Math.abs(v.velocidad) * 1.2);
      camara.updateProjectionMatrix();
    }
    sol.position.set(v.grupo.position.x + 30, 60, v.grupo.position.z + 20);
    sol.target.position.copy(v.grupo.position);
  }
  render.render(escena, camara);
}

// El navegador ya pausa el dibujo cuando la pestaña no se ve; dt se corta en 0,05 s al volver.
render.setAnimationLoop(cuadro);

// Los vehículos pesan unos 13 MB: el botón espera a que carguen.
cargarModelos().then(
  () => {
    $("#elegir button[type=submit]").disabled = false;
    $("#elegir button[type=submit]").textContent = "Jugar";
  },
  () => { $("#error-inicio").textContent = "No cargaron los vehículos. Revisa la conexión y recarga la página."; },
);

// mostrarVentajas: en Difícil la sala espera; el mismo botón pasa a empezar la partida.
function mostrarVentajas(ventajas) {
  const caja = $("#ventajas"), b = $("#elegir button[type=submit]");
  caja.innerHTML = "<b>Así juegan las máquinas en Difícil:</b><ul></ul>";
  for (const v of ventajas) caja.querySelector("ul").append(Object.assign(document.createElement("li"), { textContent: v }));
  caja.hidden = false;
  $("#elegir").querySelectorAll("input, select").forEach((x) => { x.disabled = true; });
  b.textContent = "Empezar partida";
  b.disabled = false;
  $("#cambiar").hidden = false;
  estado.enSala = true;
  caja.focus({ preventScroll: true });
  $("#cambiar").scrollIntoView({ block: "end", behavior: menosMovimiento.matches ? "auto" : "smooth" });
}
$("#cambiar").addEventListener("click", () => location.reload());
$("#al-frente").addEventListener("click", () => controles.alFrente());

$("#elegir").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (estado.enSala) {
    $("#elegir button[type=submit]").disabled = estado.partida.empezar();
    return;
  }
  const datos = new FormData(e.currentTarget);
  estado.tipo = datos.get("ficha");
  $("#elegir button[type=submit]").disabled = true;
  $("#error-inicio").textContent = "";
  estado.interfaz = montarInterfaz($(".capa"), {
    alTirar: () => estado.partida.tirar(),
    alAccion: (accion, d) => estado.partida.accion(accion, d),
    ocupado: () => estado.partida?.ocupado() ?? false,
  });
  estado.partida = await iniciarPartida(
    { nombre: datos.get("nombre").trim(), color: COLOR[estado.tipo], rivales: Number(datos.get("rivales")), nivel: datos.get("nivel") },
    {
      alFoto: (f) => {
        $("#elegir").hidden = true;
        $("#mandos").hidden = $("#velocidad").hidden = false;
        alFoto(f);
      },
      alEventos: (lista) => {
        estado.interfaz.eventos(lista);
        mostrarDados(lista);
      },
      alConducir,
      alVentajas: mostrarVentajas,
      alError: (texto, empezo) => {
        if (empezo) {
          estado.interfaz.avisar(texto);
          return estado.interfaz.repintar();
        }
        $("#error-inicio").textContent = texto;
        $("#elegir button[type=submit]").disabled = false;
        $(".capa").replaceChildren();
      },
      alCerrar: (texto, empezo) => {
        if (empezo) {
          if (!estado.interfaz.terminada()) estado.interfaz.cortar(texto || "Se perdió la conexión con el servidor.");
          return;
        }
        $("#error-inicio").textContent = texto || "No se pudo conectar con el servidor del juego.";
        $("#elegir button[type=submit]").disabled = false;
        $(".capa").replaceChildren();
      },
    },
  );
});
