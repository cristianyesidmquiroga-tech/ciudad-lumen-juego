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
import { ambiente } from "./piezas.js";
import { cargarModelos, hayModelo, MODELOS } from "./modelos.js";
import { crearRetrovisor, vidrio } from "./espejos.js";
import { crearPantalla } from "./pantalla.js";
import { cabinaCarro } from "./cabina-carro.js";
import { material as piezas } from "./piezas.js";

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
const controles = crearControles($("#mandos"));
const otros = crearOtros(escena);
const camara = new THREE.PerspectiveCamera(72, 1, 0.03, 400);
camara.position.set(40, 22, 40);
camara.lookAt(0, 0, 0);
const reloj = new THREE.Timer();
const retrovisor = crearRetrovisor(render, escena);
const pantalla = crearPantalla();
const estado = { vehiculo: null, tipo: "carro", casilla: 0, destino: 0, partida: null, interfaz: null };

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
  camara.rotation.set(v.mirada, 0, 0);
  escena.add(v.grupo);
  vestirCabina(v);
  estado.vehiculo = v;
  estado.casilla = casilla;
}

// vestirCabina pone lo que ve el piloto: manubrio o volante con todo su detalle, tablero vivo y espejos que reflejan.
function vestirCabina(v) {
  const tipo = estado.tipo, real = hayModelo(tipo);
  let extra = null;
  if (real) extra = cabinaCarro({ retrovisor, pantalla, ...MODELOS[tipo] });
  if (extra) {
    extra.grupo.scale.setScalar(1 / METROS);
    v.cabina.add(extra.grupo);
    v.volante = extra.volante;
  } else if (tipo === "moto") {
    for (const e of v.espejos) {
      const cristal = vidrio(retrovisor.material, e.ancho, e.alto, e.lado < 0 ? 0 : 0.5, e.lado < 0 ? 0.5 : 1);
      cristal.position.set(...e.posicion);
      v.cuerpo.add(cristal);
    }
    const p = v.pantalla, tablero = new THREE.Mesh(new THREE.PlaneGeometry(p.ancho, p.alto), pantalla.material);
    tablero.position.set(...p.posicion);
    tablero.rotation.x = p.giro;
    v.cuerpo.add(tablero);
  } else if (tipo === "carro") {
    for (const lado of [-1, 1]) {
      const cristal = vidrio(retrovisor.material, 0.11, 0.045, lado < 0 ? 0 : 0.5, lado < 0 ? 0.5 : 1);
      cristal.position.set(lado * 0.46, 0.72, -0.475);
      v.cuerpo.add(cristal);
    }
    v.volante.traverse((o) => { if (o.material === piezas.pantalla) o.material = pantalla.material; });
  }
  retrovisor.montar(v.cabina, tipo === "moto" ? 0.4 : 0.9, tipo === "moto" ? 0.45 : 0.4);
}

// alFoto: la foto es la verdad; si la casilla cambió sin manejar (Comisaría o carta), el vehículo salta.
function alFoto(f) {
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

function alConducir(desde, hasta) {
  estado.destino = hasta;
  recorrido.iniciar(desde, hasta, Infinity);
  estado.interfaz.contador(SEGUNDOS_TURNO, () => { recorrido.piloto = true; });
  estado.interfaz.avisar("¡A manejar! Sigue la flecha amarilla hasta tu casilla.");
}

function llegar() {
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
    if (recorrido.actualizar(dt, v).llego) llegar();
    const kmh = Math.abs(v.velocidad) * METROS * 3.6;
    $("#velocidad").textContent = `${Math.round(kmh)} km/h`;
    pantalla.actualizar(dt, kmh, Math.abs(v.velocidad) / 11);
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

// Los modelos realistas pesan unos 6 MB: el botón espera a que carguen; si fallan, se juega con los de código.
cargarModelos()
  .catch(() => { $("#error-inicio").textContent = "No cargaron los vehículos realistas; se usan los sencillos."; })
  .finally(() => {
    const b = $("#elegir button");
    b.disabled = false;
    b.textContent = "Jugar";
  });

$("#elegir").addEventListener("submit", async (e) => {
  e.preventDefault();
  const datos = new FormData(e.currentTarget);
  estado.tipo = datos.get("ficha");
  $("#elegir button").disabled = true;
  $("#error-inicio").textContent = "";
  estado.interfaz = montarInterfaz($(".capa"), {
    alTirar: () => estado.partida.tirar(),
    alAccion: (accion, d) => estado.partida.accion(accion, d),
  });
  estado.partida = await iniciarPartida(
    { nombre: datos.get("nombre").trim(), color: COLOR[estado.tipo], rivales: Number(datos.get("rivales")) },
    {
      alFoto: (f) => {
        $("#elegir").hidden = true;
        $("#mandos").hidden = $("#velocidad").hidden = false;
        alFoto(f);
      },
      alEventos: (lista) => estado.interfaz.eventos(lista),
      alConducir,
      alError: (texto, empezo) => {
        if (empezo) return estado.interfaz.avisar(texto);
        $("#error-inicio").textContent = texto;
        $("#elegir button").disabled = false;
        $(".capa").replaceChildren();
      },
      alCerrar: () => estado.interfaz?.avisar("Se cerró la conexión con el servidor."),
    },
  );
});
