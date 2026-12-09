// Inicio a pie: antes de empezar, todos son personas junto a la Salida y los cuatro vehículos esperan parqueados en
// la calle. La persona camina en primera persona hasta uno y se sube; después las máquinas van a los que quedan.
import * as THREE from "./three.js";
import { crearVehiculo } from "./vehiculos.js";
import { puntoCasilla, enCalle } from "./ciudad.js";
import { persona, animar, piloto } from "./personas.js";
import { letrero } from "./texturas-lote.js";
import { SONIDOS } from "../js/sonidos.js";

export const TIPOS = ["hipercarro", "deportivo", "moto", "carro"];
export const NOMBRES = { hipercarro: "Hipercarro de pista", deportivo: "Carro deportivo", moto: "Moto deportiva", carro: "Carro de fórmula" };
const ESCALA = .9, OJO = .57, PASO = 1.8, GIRO = 2.4, CERCA = 1.2, SUBIR = 1.1, RIVAL_SUBE = 1.8;

// Puestos de los vehículos: [adelante de la Salida, a un lado de la calle], en bloques.
const PUESTOS = [[2.6, -1.1], [2.6, 1.1], [5.2, -1.1], [5.2, 1.1]];
// Donde espera de pie cada rival, en la orilla de la calle junto a los vehículos.
const DE_PIE = [[1.2, -1.75], [1.2, 1.75], [3.9, -1.75], [3.9, 1.75], [-.2, -1.75], [-.2, 1.75]];

function etiqueta(nombre, color) {
  const t = letrero([{ texto: nombre, tam: 40, color: "#fff", banda: color }], { ancho: 256, alto: 64, fondo: "#1c2b4b", borde: "#fbfaf5" });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false }));
  s.scale.set(.34, .085, 1);
  s.position.y = .88;
  return s;
}

// crearAPie arma la escena. rivales: [{ nombre, color }]. pinturas: color de cada vehículo parqueado.
export function crearAPie(escena, camara, { rivales, pinturas }) {
  const salida = puntoCasilla(0), frente = salida.dir.clone(), lado = new THREE.Vector3(-frente.z, 0, frente.x);
  const rumboFrente = Math.atan2(-frente.x, -frente.z);
  const lugar = (adelante, costado) => salida.punto.clone().addScaledVector(frente, adelante).addScaledVector(lado, costado);
  const grupo = new THREE.Group();
  escena.add(grupo);

  const vehiculos = TIPOS.map((tipo, k) => {
    const v = crearVehiculo(tipo, pinturas[tipo]);
    v.colocar(lugar(...PUESTOS[k]), frente);
    grupo.add(v.grupo);
    v.grupo.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(v.grupo);
    return { tipo, v, caja, ocupado: false };
  });

  // ponerPersona: alguien de pie en la orilla de la calle, al lado de los vehículos, mirando hacia ellos.
  function ponerPersona(r, k) {
    const p = persona(r.color, k + 1);
    p.scale.setScalar(ESCALA);
    p.position.copy(lugar(...DE_PIE[k % DE_PIE.length]));
    p.rotation.y = rumboFrente;
    p.add(etiqueta(r.nombre, r.color));
    p.visible = !r.listo;
    grupo.add(p);
    return { p, ...r, semilla: k + 1, hacia: null, desde: null, t: 0, vehiculo: null };
  }
  let gente = rivales.map(ponerPersona);

  const yo = { pos: lugar(-1.2, 0), rumbo: rumboFrente, paso: 0 };
  // subido: ya está en la cabina; la cámara queda ahí hasta que la partida pone el vehículo en la salida.
  let subiendo = null, subido = false, tiempo = 0;
  const sobre = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();

  // libre: la persona cabe en la calle y no se mete dentro de un vehículo.
  const libre = (x, z) => [[.15, 0], [-.15, 0], [0, .15], [0, -.15]].every(([dx, dz]) => enCalle(x + dx, z + dz))
    && !vehiculos.some(({ caja }) => x > caja.min.x - .12 && x < caja.max.x + .12 && z > caja.min.z - .12 && z < caja.max.z + .12);

  function cercano() {
    let mejor = null, distancia = CERCA;
    for (const veh of vehiculos) {
      sobre.set(yo.pos.x, 0, yo.pos.z);
      const d = veh.caja.distanceToPoint(sobre.setY(veh.caja.min.y + .01));
      if (d < distancia) { mejor = veh; distancia = d; }
    }
    return mejor?.tipo ?? null;
  }

  return {
    // actualizar mueve a la persona y la cámara; devuelve el vehículo al que se puede subir, si hay uno cerca.
    actualizar(dt, { acelerar = 0, frenar = 0, girar = 0, raton = 0 } = {}, vista = { giro: 0, alto: 0 }) {
      tiempo += dt;
      for (const g of gente) {
        if (g.hacia) {
          g.t = Math.min(1, g.t + dt / RIVAL_SUBE);
          g.p.position.lerpVectors(g.desde, g.hacia, g.t);
          animar(g.p, dt, g.t < 1, tiempo);
          // Al llegar se sienta al volante: la persona que caminaba se quita y aparece el piloto.
          if (g.t >= 1 && g.p.visible) { g.p.visible = false; piloto(g.vehiculo, g.color, g.semilla); }
        } else animar(g.p, dt, false, tiempo);
      }
      if (subiendo) {
        subiendo.t = Math.min(1, subiendo.t + dt / SUBIR);
        const s = subiendo.t * subiendo.t * (3 - 2 * subiendo.t);
        camara.position.lerpVectors(subiendo.desde, subiendo.hacia, s);
        camara.quaternion.slerpQuaternions(q0, q1, s);
        if (subiendo.t >= 1 && gente.every((g) => !g.hacia || g.t >= 1)) {
          const listo = subiendo.alListo;
          subiendo = null;
          subido = true;
          listo();
        }
        return null;
      }
      if (subido) return null;
      // El mouse tomado gira a la persona: a la derecha, gira a la derecha.
      yo.rumbo += girar * GIRO * dt - raton;
      const avance = (acelerar - frenar * .7) * PASO * dt;
      const x = yo.pos.x - Math.sin(yo.rumbo) * avance, z = yo.pos.z - Math.cos(yo.rumbo) * avance;
      if (libre(x, z)) yo.pos.set(x, 0, z);
      else if (libre(x, yo.pos.z)) yo.pos.x = x;
      else if (libre(yo.pos.x, z)) yo.pos.z = z;
      const pisada = Math.floor(yo.paso / Math.PI);
      yo.paso += Math.abs(avance) * 7;
      // Un paso suena cada vez que el pie toca el piso (cada medio vaivén de la cabeza).
      if (Math.floor(yo.paso / Math.PI) !== pisada) SONIDOS.paso();
      camara.rotation.order = "YXZ";
      camara.position.set(yo.pos.x, OJO + Math.sin(yo.paso) * .012, yo.pos.z);
      camara.rotation.set(-.08 + vista.alto, yo.rumbo + vista.giro, 0);
      return cercano();
    },
    posicion: () => yo.pos,
    // sincronizar sigue la sala entre varias personas: llega gente, se va gente o alguien ya se subió.
    sincronizar(lista) {
      const siguen = new Set(lista.map((r) => r.puesto));
      for (const g of gente) if (!siguen.has(g.puesto)) grupo.remove(g.p);
      gente = gente.filter((g) => siguen.has(g.puesto));
      lista.forEach((r) => {
        const g = gente.find((x) => x.puesto === r.puesto);
        if (!g) gente.push(ponerPersona(r, gente.length));
        else if (!g.hacia) g.p.visible = !r.listo;
      });
    },
    // subir lleva la cámara a la cabina del vehículo elegido y manda a cada máquina a uno de los que quedan.
    // alListo(asignacion) recibe qué vehículo tomó cada rival, en el orden de la lista de rivales.
    // Entre varias personas (soloYo) nadie más camina: cada quien se sube desde su propio equipo.
    subir(tipo, alListo, { soloYo = false } = {}) {
      const veh = vehiculos.find((x) => x.tipo === tipo);
      if (!veh || subiendo) return false;
      veh.ocupado = true;
      const asignacion = [];
      if (!soloYo) gente.forEach((g, k) => {
        const otro = vehiculos.find((x) => !x.ocupado);
        if (!otro) return;
        otro.ocupado = true;
        asignacion[k] = otro.tipo;
        g.vehiculo = otro.v;
        g.desde = g.p.position.clone();
        g.hacia = otro.v.grupo.position.clone().addScaledVector(lado, k % 2 ? .5 : -.5);
        g.p.rotation.y = Math.atan2(-(g.hacia.x - g.desde.x), -(g.hacia.z - g.desde.z));
        g.t = 0;
      });
      const v = veh.v;
      v.grupo.updateMatrixWorld(true);
      q0.copy(camara.quaternion);
      q1.setFromEuler(new THREE.Euler(v.mirada, v.rumbo, 0, "YXZ"));
      subiendo = { t: 0, desde: camara.position.clone(), hacia: v.cabina.localToWorld(v.ojo.clone()), alListo: () => alListo(asignacion) };
      return true;
    },
    limpiar() {
      escena.remove(grupo);
    },
  };
}
