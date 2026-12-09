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
import { crearAPie, NOMBRES } from "./a-pie.js";
import { crearCielo, HORIZONTE, SOL } from "./cielo.js";
import { crearMotor } from "./motor.js";
import { dibujarMapa } from "./mapa.js";
import { colorLibre, fichaLibre, cuantosListos, soyAnfitrion, pintarPuestos, rivalesDe, enlaceInvitacion, TIPO_DE_FICHA } from "./sala-espera.js";

// Ciudad Lumen en 3D: el servidor decide los dados y la casilla; el jugador maneja hasta ella en primera persona.
const SEGUNDOS_TURNO = 20;
const COLOR = { carro: "#e5484d", hipercarro: "#3e63dd", deportivo: "#f76b15", moto: "#0090ff" };
// Colores que acepta el servidor; si el del vehículo ya lo tiene una máquina, se toma el primero libre.
const COLORES = ["#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#12a594", "#0090ff", "#3e63dd", "#8e4ec6", "#d6409f", "#8b5a2b"];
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
escena.background = new THREE.Color(HORIZONTE);
escena.environment = ambiente(render);
// Día claro: niebla suave del color del horizonte, cielo azul con nubes y sol fuerte.
escena.fog = new THREE.Fog(HORIZONTE, 90, 260);
escena.add(new THREE.HemisphereLight(0xe4f3ff, 0x5b7a3a, 1.7));
const cielo = crearCielo(escena);
const motor = crearMotor();
const sol = new THREE.DirectionalLight(0xfff3dc, 2.9);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });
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
// fase: inicio (panel) → a-pie (camina hasta un vehículo) → subiendo → esperando (la sala arranca) → jugando.
const estado = { vehiculo: null, tipo: "carro", casilla: 0, destino: 0, partida: null, interfaz: null, enSala: false, foto: null,
  fase: "inicio", aPie: null, sala: null, cercano: null, color: null, rivales: 0, nivel: "normal", modo: "maquinas", codigo: null, intentos: [] };
const variasPersonas = () => estado.modo !== "maquinas";

function ajustar() {
  const { clientWidth: w, clientHeight: h } = lienzo;
  render.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
}
new ResizeObserver(ajustar).observe(lienzo);

function subirAlVehiculo(casilla) {
  const v = crearVehiculo(estado.tipo, estado.color ?? COLOR[estado.tipo]);
  const { punto, dir } = puntoCasilla(casilla);
  v.colocar(punto, dir);
  v.cabina.add(camara);
  camara.position.copy(v.ojo);
  camara.rotation.order = "YXZ";
  camara.rotation.set(v.mirada, 0, 0);
  escena.add(v.grupo);
  vestirCabina(v);
  if (!motor.encendido()) motor.arrancar(estado.tipo);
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
  const primera = !estado.foto;
  estado.foto = f;
  if (primera) alLlegarALaSalida(f);
  estado.interfaz.pintar(f);
  if (f.fase === "terminada") motor.parar();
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
  estado.interfaz.manejando(true);
}

// llegar: suena la casilla, como en el tablero 2D, y salen la compra o la carta que esperaban.
function llegar() {
  if (DATOS[estado.destino]) sonar(DATOS[estado.destino]);
  estado.casilla = estado.destino;
  estado.interfaz.contador(0);
  estado.interfaz.manejando(false);
  estado.partida.llegue();
  estado.interfaz.llegada(estado.destino);
}

// alLlegarALaSalida: la primera foto pone a todos en la línea de salida con su plata; se quita la escena a pie.
function alLlegarALaSalida(f) {
  // Entre varias personas, quien no alcanzó a subirse sale en el vehículo de su ficha (o en el hipercarro).
  if (estado.fase === "a-pie" || !estado.color) {
    const yo = f.jugadores[f.yo];
    if (estado.fase === "a-pie") estado.tipo = TIPO_DE_FICHA[yo?.ficha] ?? "hipercarro";
    estado.color = yo?.color;
  }
  estado.fase = "jugando";
  controles.aPie(false);
  $(".capa").hidden = false;
  $("#subir").hidden = $("#aviso-pie").hidden = $("#sala").hidden = $("#listos").hidden = true;
  if (estado.aPie) {
    fundir();
    estado.aPie.limpiar();
    estado.aPie = null;
  }
  const empieza = f.jugadores[f.turno];
  estado.interfaz.avisar(`¡Todos en la línea de salida con ${f.jugadores.length} vehículos! Empieza ${empieza?.nombre ?? ""}.`);
}

// fundir oscurece un instante la pantalla para pasar del parqueadero a la línea de salida sin salto.
function fundir() {
  const f = $("#fundido");
  f.classList.add("activo");
  setTimeout(() => f.classList.remove("activo"), menosMovimiento.matches ? 0 : 350);
}

function cuadroAPie(dt) {
  const vista = controles.mirar(dt);
  const raton = controles.giroDelRaton();
  const cercano = estado.aPie.actualizar(dt, estado.fase === "a-pie" ? { ...controles.leer(), raton } : {}, vista);
  $("#al-frente").hidden = estado.fase !== "a-pie" || (Math.abs(vista.giro) < .15 && Math.abs(vista.alto) < .1);
  if (estado.fase !== "a-pie") return;
  estado.cercano = cercano;
  const b = $("#subir");
  b.hidden = !cercano;
  if (cercano) b.textContent = `Subirse a ${NOMBRES[cercano]} (Enter)`;
  const p = estado.aPie.posicion();
  sol.position.set(p.x + SOL.x, SOL.y, p.z + SOL.z);
  sol.target.position.copy(p);
}

// enCalleLibre: la calle sin los vehículos de los rivales; el jugador choca con ellos en vez de atravesarlos.
const enCalleLibre = (x, z) => enCalle(x, z) && !otros.ocupa(x, z);

// minimapa: el mismo GPS en una esquina de la pantalla (sirve también en la moto y el fórmula, que no tienen
// pantalla de mapa) y aviso cuando un rival pasa por el lado.
const lienzoMapa = $("#minimapa"), pincel = lienzoMapa.getContext("2d"), cerca = new Set();
let esperaMapa = 0;
function minimapa(dt, datos) {
  lienzoMapa.hidden = false;
  for (const o of datos.otros) {
    const d = Math.hypot(o.x - datos.yo.x, o.z - datos.yo.z);
    if (d < 3.5 && o.moviendo && !cerca.has(o.nombre)) {
      cerca.add(o.nombre);
      estado.interfaz.avisar(`${o.nombre} te pasa por el lado`);
    } else if (d > 7) cerca.delete(o.nombre);
  }
  esperaMapa -= dt;
  if (esperaMapa > 0) return;
  esperaMapa = 1 / 12;
  const { width: w, height: h } = lienzoMapa;
  pincel.clearRect(0, 0, w, h);
  pincel.save();
  pincel.beginPath(); pincel.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); pincel.clip();
  dibujarMapa(pincel, [0, 0, w, h], 1, datos);
  pincel.restore();
}

function cuadro(tiempo) {
  reloj.update(tiempo);
  const dt = Math.min(reloj.getDelta(), 0.05);
  otros.mover(dt, estado.vehiculo ? { x: estado.vehiculo.grupo.position.x, z: estado.vehiculo.grupo.position.z } : null);
  if (estado.aPie && !estado.vehiculo) cuadroAPie(dt);
  const v = estado.vehiculo;
  if (v) {
    const entrada = !recorrido.activo ? { detener: 1 } : recorrido.piloto ? recorrido.pilotar(v) : controles.leer();
    v.actualizar(dt, entrada, enCalleLibre);
    const vista = controles.mirar(dt), suave = Math.min(1, 10 * dt);
    camara.rotation.y += (vista.giro - camara.rotation.y) * suave;
    camara.rotation.x += (v.mirada + vista.alto - camara.rotation.x) * suave;
    $("#al-frente").hidden = Math.abs(vista.giro) < .15 && Math.abs(vista.alto) < .1;
    if (recorrido.actualizar(dt, v).llego) llegar();
    const kmh = Math.abs(v.velocidad) * METROS * 3.6;
    motor.actualizar(kmh, (entrada.acelerar ?? 0) > 0);
    $("#velocidad").textContent = `${Math.round(kmh)} km/h`;
    const p = v.grupo.position;
    const datosMapa = { yo: { x: p.x, z: p.z, rumbo: v.rumbo }, otros: otros.posiciones(), destino: recorrido.activo ? estado.destino : null, tiempo: tiempo / 1000 };
    pantalla.actualizar(dt, kmh, Math.abs(v.velocidad) / 11, datosMapa);
    minimapa(dt, datosMapa);
    retrovisor.actualizar();
    if (!menosMovimiento.matches) {
      camara.fov = 72 + Math.min(12, Math.abs(v.velocidad) * 1.2);
      camara.updateProjectionMatrix();
    }
    sol.position.set(v.grupo.position.x + SOL.x, SOL.y, v.grupo.position.z + SOL.z);
    sol.target.position.copy(v.grupo.position);
  }
  cielo.actualizar(dt, camara);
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

// mostrarVentajas: en Difícil la sala espera; el mismo botón pasa a ir por el vehículo.
function mostrarVentajas(ventajas) {
  const caja = $("#ventajas"), b = $("#elegir button[type=submit]");
  caja.innerHTML = "<b>Así juegan las máquinas en Difícil:</b><ul></ul>";
  for (const v of ventajas) caja.querySelector("ul").append(Object.assign(document.createElement("li"), { textContent: v }));
  caja.hidden = false;
  $("#elegir").querySelectorAll("input, select").forEach((x) => { x.disabled = true; });
  b.textContent = "Ir por mi vehículo";
  b.disabled = false;
  $("#cambiar").hidden = false;
  estado.enSala = true;
  caja.focus({ preventScroll: true });
  $("#cambiar").scrollIntoView({ block: "end", behavior: menosMovimiento.matches ? "auto" : "smooth" });
}
$("#cambiar").addEventListener("click", () => location.reload());

// alSala: cuando la sala ya tiene todas las máquinas, en Fácil y Normal se va directo a pie; en Difícil, antes las ventajas.
function alSala(sala) {
  estado.sala = sala;
  if (variasPersonas()) return alSalaVarias(sala);
  if (estado.fase !== "inicio" || sala.puestos.length < estado.rivales + 1) return;
  const ventajas = (sala.ventajas ?? []).filter((v) => typeof v === "string");
  if (estado.nivel === "dificil" && ventajas.length) mostrarVentajas(ventajas);
  else empezarAPie();
}

// alSalaVarias: la sala de espera con el código y quién está; la escena a pie y el botón de empezar se ponen al día.
function alSalaVarias(sala) {
  pintarPuestos($("#puestos"), sala);
  const ventajas = (sala.ventajas ?? []).filter((v) => typeof v === "string");
  const caja = $("#ventajas-sala");
  caja.hidden = !ventajas.length;
  if (ventajas.length) {
    caja.innerHTML = "<b>Así juegan las máquinas:</b><ul></ul>";
    for (const v of ventajas) caja.querySelector("ul").append(Object.assign(document.createElement("li"), { textContent: v }));
  }
  if (estado.fase === "inicio") {
    estado.fase = "sala";
    $("#elegir").hidden = $(".capa").hidden = true;
    $("#sala").hidden = false;
  }
  estado.aPie?.sincronizar(rivalesDe(sala));
  if (estado.fase === "listo") pintarListos();
}

// pintarListos: ya subido, quien organiza ve cuántos faltan y el botón para empezar; los demás esperan.
function pintarListos() {
  const sala = estado.sala, { listos, total, puede } = cuantosListos(sala);
  const organiza = sala.puestos.find((p) => p.puesto === sala.anfitrion)?.nombre ?? "quien organiza";
  $("#listos").hidden = false;
  $("#listos-texto").textContent = soyAnfitrion(sala)
    ? (puede ? `¡Todos montados (${listos} de ${total})! Ya puedes empezar.` : `Montados ${listos} de ${total}. Espera a que todos se suban.`)
    : `Montados ${listos} de ${total}. Espera a que ${organiza} empiece la partida.`;
  const b = $("#empezar");
  b.hidden = !soyAnfitrion(sala);
  b.disabled = !puede || b.dataset.enviado === "1";
}

// elegirMiVehiculo: entre varias personas, el color y la ficha (que lleva el vehículo) se piden al servidor.
// Si otra persona ya los tiene, se prueba con otro libre sin cortar la sala.
function elegirMiVehiculo() {
  const sala = estado.sala;
  estado.color = colorLibre(sala, COLOR[estado.tipo], estado.intentos);
  const ficha = fichaLibre(sala, estado.tipo, estado.intentos);
  if (!estado.partida.elegir({ color: estado.color, ficha })) volverAlInicio("Se perdió la conexión con el servidor del juego.");
}

// empezarAPie: todos son personas junto a la Salida y los vehículos esperan parqueados.
function empezarAPie() {
  const sala = estado.sala;
  const rivales = rivalesDe(sala);
  estado.rivalesSala = rivales;
  estado.aPie = crearAPie(escena, camara, { rivales, pinturas: COLOR });
  estado.fase = "a-pie";
  controles.aPie(true);
  $("#elegir").hidden = $("#sala").hidden = true;
  $(".capa").hidden = true;
  $("#mandos").hidden = false;
  $("#aviso-pie").hidden = false;
}

// subir: la persona se sube al vehículo que tiene cerca; las máquinas toman los demás y arranca la partida.
function subir() {
  const tipo = estado.cercano;
  if (estado.fase !== "a-pie" || !tipo) return;
  if (variasPersonas()) {
    if (!estado.aPie.subir(tipo, () => { estado.fase = "listo"; elegirMiVehiculo(); pintarListos(); }, { soloYo: true })) return;
    estado.tipo = tipo;
    estado.fase = "subiendo";
    motor.arrancar(tipo);
    controles.aPie(false);
    controles.alFrente();
    $("#subir").hidden = $("#aviso-pie").hidden = true;
    return;
  }
  if (!estado.aPie.subir(tipo, (asignacion) => {
    const usados = new Set(estado.rivalesSala.map((r) => r.color.toLowerCase()));
    estado.color = usados.has(COLOR[tipo]) ? COLORES.find((c) => !usados.has(c)) : COLOR[tipo];
    otros.asignar(new Map(estado.rivalesSala.map((r, k) => [r.puesto, asignacion[k]])));
    estado.fase = "esperando";
    if (!estado.partida.subirseYEmpezar(estado.color)) volverAlInicio("Se perdió la conexión con el servidor del juego.");
  })) return;
  estado.tipo = tipo;
  estado.fase = "subiendo";
  motor.arrancar(tipo);
  controles.aPie(false);
  controles.alFrente();
  $("#subir").hidden = $("#aviso-pie").hidden = true;
}
$("#subir").addEventListener("click", subir);
addEventListener("keydown", (e) => {
  if ((e.code === "Enter" || e.code === "Space") && estado.fase === "a-pie" && estado.cercano) {
    e.preventDefault();
    subir();
  }
});

// volverAlInicio: algo falló antes de empezar; se quita la escena a pie y vuelve el panel con el aviso.
function volverAlInicio(texto) {
  motor.parar();
  controles.aPie(false);
  estado.aPie?.limpiar();
  Object.assign(estado, { aPie: null, fase: "inicio", enSala: false, sala: null, cercano: null, intentos: [] });
  $("#subir").hidden = $("#aviso-pie").hidden = $("#mandos").hidden = $("#sala").hidden = $("#listos").hidden = $("#minimapa").hidden = true;
  $("#empezar").dataset.enviado = "";
  $("#elegir").hidden = false;
  $(".capa").hidden = false;
  $(".capa").replaceChildren();
  $("#elegir").querySelectorAll("input, select").forEach((x) => { x.disabled = false; });
  $("#ventajas").hidden = $("#cambiar").hidden = true;
  $("#elegir button[type=submit]").textContent = "Jugar";
  $("#elegir button[type=submit]").disabled = false;
  $("#error-inicio").textContent = texto;
  camara.position.set(58, 32, 58);
  camara.rotation.set(0, 0, 0);
  camara.lookAt(0, 0, 0);
}
$("#al-frente").addEventListener("click", () => controles.alFrente());
$("#ir-vehiculo").addEventListener("click", empezarAPie);
$("#empezar").addEventListener("click", () => {
  $("#empezar").dataset.enviado = "1";
  $("#empezar").disabled = true;
  if (!estado.partida.empezar()) volverAlInicio("Se perdió la conexión con el servidor del juego.");
});
$("#copiar-enlace").addEventListener("click", async () => {
  const b = $("#copiar-enlace");
  try {
    await navigator.clipboard.writeText(enlaceInvitacion(estado.codigo));
    b.textContent = "¡Enlace copiado!";
  } catch {
    b.textContent = enlaceInvitacion(estado.codigo);
  }
  setTimeout(() => { b.textContent = "Copiar enlace para invitar"; }, 2500);
});

// Modos del panel de inicio: contra máquinas, crear sala (máquinas opcionales) o unirse con código.
function pintarModo() {
  const modo = $("#elegir").querySelector("input[name=modo]:checked").value;
  $(".solo-unirse").hidden = modo !== "unirse";
  $(".solo-maquinas").hidden = modo === "unirse";
  const ninguna = $("#rivales option[value='0']");
  ninguna.hidden = modo !== "crear";
  if (modo !== "crear" && $("#rivales").value === "0") $("#rivales").value = "2";
  if (modo === "crear" && $("#rivales").value === "2") $("#rivales").value = "0";
}
$("#elegir").addEventListener("change", (e) => { if (e.target.name === "modo") pintarModo(); });
const invitado = new URLSearchParams(location.search).get("sala");
if (invitado && /^[a-z0-9]{6}$/i.test(invitado)) {
  $("#elegir").querySelector("input[value=unirse]").checked = true;
  $("#codigo").value = invitado.toUpperCase();
}
pintarModo();

$("#elegir").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (estado.enSala) {
    $("#ventajas").hidden = $("#cambiar").hidden = true;
    empezarAPie();
    return;
  }
  const datos = new FormData(e.currentTarget);
  estado.modo = datos.get("modo") ?? "maquinas";
  estado.rivales = estado.modo === "unirse" ? 0 : Number(datos.get("rivales"));
  estado.nivel = datos.get("nivel");
  const codigo = String(datos.get("codigo") ?? "").trim().toUpperCase();
  if (estado.modo === "unirse" && !/^[A-Z0-9]{6}$/.test(codigo)) {
    $("#error-inicio").textContent = "Escribe el código de 6 letras y números que te dieron.";
    return $("#codigo").focus();
  }
  $("#elegir button[type=submit]").disabled = true;
  $("#error-inicio").textContent = "";
  estado.interfaz = montarInterfaz($(".capa"), {
    alTirar: () => estado.partida.tirar(),
    alAccion: (accion, d) => estado.partida.accion(accion, d),
    ocupado: () => estado.partida?.ocupado() ?? false,
  });
  estado.partida = await iniciarPartida(
    { nombre: datos.get("nombre").trim(), rivales: estado.rivales, nivel: estado.nivel, codigo: estado.modo === "unirse" ? codigo : null },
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
      alSala,
      alBienvenida: (d) => {
        estado.codigo = d.codigo;
        $("#codigo-sala").textContent = d.codigo ?? "······";
      },
      alError: (texto, empezo, { codigo: error, definitivo } = {}) => {
        if (empezo) {
          estado.interfaz.avisar(texto);
          return estado.interfaz.repintar();
        }
        if (definitivo) return volverAlInicio(texto);
        // Dentro de la sala: color o ficha ocupados se vuelven a pedir con otro; lo demás solo se avisa.
        if ((error === "color_ocupado" || error === "ficha_ocupada") && estado.intentos.length < 12) {
          estado.intentos.push(error === "color_ocupado" ? estado.color : fichaLibre(estado.sala, estado.tipo, estado.intentos));
          return elegirMiVehiculo();
        }
        $("#empezar").dataset.enviado = "";
        if (estado.fase === "listo") pintarListos();
        $("#error-sala").textContent = texto;
      },
      alCerrar: (texto, empezo) => {
        if (empezo) {
          if (!estado.interfaz.terminada()) estado.interfaz.cortar(texto || "Se perdió la conexión con el servidor.");
          return;
        }
        volverAlInicio(texto || "No se pudo conectar con el servidor del juego.");
      },
    },
  );
});
