import * as THREE from "./three.js";
import { crearCarro } from "./carro.js";
import { crearMoto } from "./moto.js";
import { hayModelo, copiaModelo } from "./modelos.js";

// Fichas: el fórmula y la moto hechos en código pieza por pieza, y los carros realistas (hipercarro y deportivo). El frente mira a -Z.
// Los modelos se arman en metros y se achican a la ciudad, donde un bloque (un piso) son unos 3 m.
export const METROS = 3;

// En bloques por segundo: 10 son unos 108 km/h.
const AJUSTES = {
  carro: { maxima: 10, aceleracion: 5, frenado: 9, reversa: 2, giro: 1.9 },
  hipercarro: { maxima: 10.5, aceleracion: 5.2, frenado: 9, reversa: 2, giro: 1.8 },
  deportivo: { maxima: 9.5, aceleracion: 4.6, frenado: 8.5, reversa: 2, giro: 1.8 },
  moto: { maxima: 11, aceleracion: 5.5, frenado: 8, reversa: 1.5, giro: 2.3 },
};

// crearVehiculo arma el modelo y su física de juego: acelera, frena, gira y rebota en el borde de la calle.
export function crearVehiculo(tipo, color) {
  // Si un carro realista no cargó, se usa el fórmula hecho en código.
  const modelo = hayModelo(tipo) ? copiaModelo(tipo) : tipo === "moto" ? crearMoto(color) : crearCarro(color);
  const ajuste = AJUSTES[tipo] ?? AJUSTES.carro;
  const grupo = new THREE.Group();
  modelo.grupo.scale.setScalar(1 / METROS);
  // cabina se inclina con la moto: la cámara va ahí, así el tablero no se corre al tomar una curva.
  const cabina = new THREE.Group();
  grupo.add(modelo.grupo, cabina);
  const v = {
    tipo, grupo, cabina, cuerpo: modelo.grupo, volante: modelo.volante, ruedas: modelo.ruedas,
    ojo: modelo.ojo.clone().divideScalar(METROS), mirada: modelo.mirada ?? -0.05, espejos: modelo.espejos ?? [], pantalla: modelo.pantalla,
    velocidad: 0, rumbo: 0, inclinacion: 0, giro: 0,
  };
  const adelante = new THREE.Vector3();
  v.direccion = () => adelante.set(-Math.sin(v.rumbo), 0, -Math.cos(v.rumbo));
  v.colocar = (punto, dir) => {
    v.grupo.position.copy(punto);
    v.rumbo = Math.atan2(-dir.x, -dir.z);
    v.grupo.rotation.y = v.rumbo;
    v.velocidad = 0;
  };
  v.actualizar = (dt, entrada, enCalle) => mover(v, ajuste, dt, entrada, enCalle);
  v.rodar = (dt, avance) => rodar(v, dt, avance);
  return v;
}

function mover(v, a, dt, { acelerar = 0, frenar = 0, girar = 0, detener = 0 }, enCalle) {
  if (detener) v.velocidad -= Math.sign(v.velocidad) * Math.min(Math.abs(v.velocidad), a.frenado * dt);
  if (acelerar) v.velocidad += a.aceleracion * acelerar * dt * (1 - v.velocidad / a.maxima);
  if (frenar) v.velocidad = v.velocidad > 0.5 ? v.velocidad - a.frenado * frenar * dt : Math.max(v.velocidad - 4 * dt, -a.reversa);
  if (!acelerar && !frenar && !detener) v.velocidad *= 1 - Math.min(1, 0.8 * dt);
  const agarre = Math.min(1, Math.abs(v.velocidad) / 2) * Math.sign(v.velocidad);
  v.rumbo += girar * a.giro * dt * agarre * (1 - 0.35 * Math.abs(v.velocidad) / a.maxima);
  const siguiente = v.grupo.position.clone().addScaledVector(v.direccion(), v.velocidad * dt);
  if (enCalle(siguiente.x, siguiente.z)) v.grupo.position.copy(siguiente);
  else v.velocidad *= -0.25;
  v.grupo.rotation.y = v.rumbo;
  v.giro += (girar - v.giro) * Math.min(1, 8 * dt);
  const objetivo = v.tipo === "moto" ? -v.giro * 0.4 * Math.min(1, Math.abs(v.velocidad) / 5) : 0;
  v.inclinacion += (objetivo - v.inclinacion) * Math.min(1, 6 * dt);
  v.cuerpo.rotation.z = v.cabina.rotation.z = v.inclinacion;
  if (v.tipo === "moto") v.volante.rotation.y = v.giro * 0.25;
  else v.volante.rotation.z = -v.giro * 0.6;
  rodar(v, dt, v.velocidad * dt);
}

// rodar hace girar las llantas según lo que avanzó y dobla las delanteras al girar.
function rodar(v, dt, avance) {
  for (const r of v.ruedas) {
    r.giro.rotation.x -= (avance * METROS) / r.radio;
    if (r.delantera) r.soporte.rotation.y = v.giro * (v.tipo === "moto" ? 0.2 : 0.35);
  }
}
