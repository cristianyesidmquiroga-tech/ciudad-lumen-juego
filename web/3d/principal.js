import * as THREE from "./three.js";
import { crearCiudad, puntoCasilla, enCalle, CASILLAS } from "./ciudad.js";
import { crearCasilla } from "./casillas-relleno.js";
import { crearVehiculo } from "./vehiculos.js";
import { crearControles } from "./controles.js";
import { crearRecorrido } from "./recorrido.js";
import { semilla } from "./texturas.js";

// Prototipo de manejo: los dados aquí son de muestra; en el juego los manda el servidor.
const SEGUNDOS_TURNO = 20;
const $ = (id) => document.getElementById(id);
const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

const lienzo = $("escena");
const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
render.setPixelRatio(Math.min(devicePixelRatio, 2));
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFSoftShadowMap;

const escena = new THREE.Scene();
escena.background = new THREE.Color(0xa9d3ee);
escena.fog = new THREE.Fog(0xa9d3ee, 70, 190);
escena.add(new THREE.HemisphereLight(0xdff1ff, 0x5b7a3a, 1.6));
const sol = new THREE.DirectionalLight(0xfff1d6, 2.6);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 });
sol.shadow.bias = -0.0005;
escena.add(sol, sol.target);

crearCiudad(escena, semilla(2026), crearCasilla);
const recorrido = crearRecorrido(escena);
const controles = crearControles($("mandos"));
const camara = new THREE.PerspectiveCamera(72, 1, 0.05, 400);
const reloj = new THREE.Clock();
const estado = { vehiculo: null, casilla: 0 };

function ajustar() {
  const { clientWidth: w, clientHeight: h } = lienzo;
  render.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
}
new ResizeObserver(ajustar).observe(lienzo);

function elegir(tipo) {
  const v = crearVehiculo(tipo, tipo === "moto" ? 0x1f6feb : 0xd7263d);
  const { punto, dir } = puntoCasilla(estado.casilla);
  v.colocar(punto, dir);
  v.grupo.add(camara);
  camara.position.copy(v.ojo);
  camara.rotation.set(-0.06, 0, 0);
  escena.add(v.grupo);
  estado.vehiculo = v;
  $("elegir").hidden = true;
  $("hud").hidden = $("mandos").hidden = false;
  avisar("Tira los dados para salir.");
  $("tirar").focus();
}

function tirar() {
  const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
  const destino = (estado.casilla + a + b) % CASILLAS;
  $("total").value = `${a} + ${b} = ${a + b}`;
  $("tirar").disabled = true;
  recorrido.iniciar(estado.casilla, destino, SEGUNDOS_TURNO);
  estado.destino = destino;
  avisar(`Maneja ${a + b} casillas hasta la ${destino}. Sigue la flecha amarilla.`);
}

function avisar(texto) {
  $("aviso").textContent = texto;
}

function cuadro() {
  const dt = Math.min(reloj.getDelta(), 0.05);
  const v = estado.vehiculo;
  if (v) {
    const entrada = !recorrido.activo ? { detener: 1 } : recorrido.piloto ? recorrido.pilotar(v) : controles.leer();
    v.actualizar(dt, entrada, enCalle);
    const { llego, faltan } = recorrido.actualizar(dt, v);
    if (llego) llegar();
    medir(v, faltan);
    seguirSol(v.grupo.position);
  }
  render.render(escena, camara);
}

function llegar() {
  estado.casilla = estado.destino;
  $("tirar").disabled = false;
  $("contador").textContent = "";
  avisar(`Llegaste a la casilla ${estado.casilla}. Tira otra vez.`);
}

function medir(v, faltan) {
  $("velocidad").textContent = `${Math.round(Math.abs(v.velocidad) * 3.6)} km/h`;
  if (recorrido.activo) {
    $("contador").textContent = recorrido.piloto ? "Piloto automático" : `${Math.ceil(recorrido.restante)} s · faltan ${faltan}`;
  }
  if (!menosMovimiento.matches) {
    camara.fov = 72 + Math.min(14, Math.abs(v.velocidad) * 0.5);
    camara.updateProjectionMatrix();
  }
}

function seguirSol(pos) {
  sol.position.set(pos.x + 30, 60, pos.z + 20);
  sol.target.position.copy(pos);
}

// Sin pestaña visible no se dibuja: ahorra batería en el celular.
function animar(encendido) {
  render.setAnimationLoop(encendido ? cuadro : null);
  if (encendido) reloj.getDelta();
}
document.addEventListener("visibilitychange", () => animar(!document.hidden));
animar(true);

for (const b of document.querySelectorAll("[data-ficha]")) b.addEventListener("click", () => elegir(b.dataset.ficha));
$("tirar").addEventListener("click", tirar);
