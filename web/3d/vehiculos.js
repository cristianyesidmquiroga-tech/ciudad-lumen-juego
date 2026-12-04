import * as THREE from "./three.js";

// Dos fichas: un carro de fórmula y una moto de carreras, de bloques y sin marcas. El frente del modelo mira a -Z.
// Los modelos se arman en metros y se achican a la ciudad, donde un bloque (un piso) son unos 3 m.
export const METROS = 3;
const NEGRO = 0x15171a, METAL = 0x9aa3ab, BLANCO = 0xf2f2ee;

function pieza(grupo, color, [sx, sy, sz], [x, y, z], opciones = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshLambertMaterial({ color, ...opciones }));
  m.position.set(x, y, z);
  m.castShadow = true;
  grupo.add(m);
  return m;
}

function carro(color) {
  const g = new THREE.Group();
  pieza(g, color, [0.9, 0.4, 3.2], [0, 0.35, 0]);
  pieza(g, color, [0.5, 0.25, 1.2], [0, 0.3, -2.1]);
  pieza(g, BLANCO, [1.8, 0.08, 0.45], [0, 0.15, -2.6]);
  for (const x of [-0.9, 0.9]) pieza(g, color, [0.06, 0.25, 0.45], [x, 0.2, -2.6]);
  for (const x of [-0.65, 0.65]) pieza(g, color, [0.45, 0.35, 1.4], [x, 0.32, 0.3]);
  pieza(g, color, [0.6, 0.5, 1.2], [0, 0.6, 0.9]);
  pieza(g, NEGRO, [0.35, 0.35, 0.4], [0, 0.95, 0.25]);
  for (const x of [-0.3, 0.3]) pieza(g, NEGRO, [0.08, 0.55, 0.08], [x, 0.75, 1.95]);
  pieza(g, BLANCO, [1.4, 0.08, 0.4], [0, 1.05, 1.95]);
  for (const x of [-0.7, 0.7]) pieza(g, color, [0.06, 0.35, 0.45], [x, 0.95, 1.95]);
  for (const [x, z, ancho] of [[-0.85, -1.25, 0.42], [0.85, -1.25, 0.42], [-0.88, 1.35, 0.52], [0.88, 1.35, 0.52]]) {
    pieza(g, NEGRO, [ancho, 0.62, 0.62], [x, 0.31, z]);
  }
  pieza(g, NEGRO, [0.55, 0.05, 0.8], [0, 0.56, -0.1]);
  const volante = pieza(g, NEGRO, [0.42, 0.22, 0.05], [0, 0.66, -0.5]);
  pieza(volante, 0x2ad1a0, [0.16, 0.08, 0.02], [0, 0.02, -0.03], { emissive: 0x1a8f6e });
  return { grupo: g, ojo: new THREE.Vector3(0, 0.98, 0), volante };
}

function moto(color) {
  const g = new THREE.Group();
  for (const z of [-0.75, 0.75]) pieza(g, NEGRO, [0.16, 0.62, 0.62], [0, 0.31, z]);
  pieza(g, color, [0.38, 0.5, 0.7], [0, 0.75, -0.55]);
  pieza(g, 0x9cc9e0, [0.3, 0.2, 0.08], [0, 1.06, -0.66], { transparent: true, opacity: 0.55 });
  pieza(g, color, [0.36, 0.25, 0.5], [0, 0.9, -0.05]);
  pieza(g, NEGRO, [0.3, 0.1, 0.45], [0, 0.9, 0.4]);
  pieza(g, color, [0.3, 0.25, 0.4], [0, 1.0, 0.72]);
  pieza(g, NEGRO, [0.34, 0.35, 0.6], [0, 0.5, 0]);
  for (const x of [-0.1, 0.1]) pieza(g, METAL, [0.06, 0.6, 0.06], [x, 0.55, -0.75]);
  pieza(g, METAL, [0.1, 0.1, 0.5], [0.18, 0.45, 0.6]);
  const volante = new THREE.Group();
  volante.position.set(0, 1.0, -0.38);
  g.add(volante);
  pieza(volante, NEGRO, [0.62, 0.05, 0.05], [0, 0, 0]);
  for (const x of [-0.31, 0.31]) pieza(volante, 0x30343a, [0.1, 0.07, 0.07], [x, 0, 0]);
  pieza(volante, 0x2ad1a0, [0.18, 0.09, 0.03], [0, 0.04, -0.08], { emissive: 0x1a8f6e });
  return { grupo: g, ojo: new THREE.Vector3(0, 1.42, 0.2), volante };
}

// En bloques por segundo: 10 son unos 108 km/h.
const AJUSTES = {
  carro: { maxima: 10, aceleracion: 5, frenado: 9, reversa: 2, giro: 1.9 },
  moto: { maxima: 11, aceleracion: 5.5, frenado: 8, reversa: 1.5, giro: 2.3 },
};

// crearVehiculo arma el modelo y su física de juego: acelera, frena, gira y rebota en el borde de la calle.
export function crearVehiculo(tipo, color) {
  const modelo = tipo === "moto" ? moto(color) : carro(color);
  const ajuste = AJUSTES[tipo];
  const grupo = new THREE.Group();
  modelo.grupo.scale.setScalar(1 / METROS);
  grupo.add(modelo.grupo);
  const v = { tipo, grupo, cuerpo: modelo.grupo, volante: modelo.volante, ojo: modelo.ojo.clone().divideScalar(METROS), velocidad: 0, rumbo: 0, inclinacion: 0 };
  const adelante = new THREE.Vector3();
  v.direccion = () => adelante.set(-Math.sin(v.rumbo), 0, -Math.cos(v.rumbo));
  v.colocar = (punto, dir) => {
    v.grupo.position.copy(punto);
    v.rumbo = Math.atan2(-dir.x, -dir.z);
    v.velocidad = 0;
  };
  v.actualizar = (dt, entrada, enCalle) => mover(v, ajuste, dt, entrada, enCalle);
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
  const objetivo = v.tipo === "moto" ? -girar * 0.4 * Math.min(1, Math.abs(v.velocidad) / 5) : 0;
  v.inclinacion += (objetivo - v.inclinacion) * Math.min(1, 6 * dt);
  v.cuerpo.rotation.z = v.inclinacion;
  v.volante.rotation.z = v.tipo === "moto" ? 0 : -girar * 0.5;
  if (v.tipo === "moto") v.volante.rotation.y = girar * 0.25;
}
