// Personas de bloques: cabeza con ojos, cejas, nariz, boca, orejas y pelo; cuello, tronco con camisa y cinturón;
// brazos con codo y mano; piernas con rodilla y zapato. Miden unos 0,74 bloques sin escalar. El cuerpo gira en la
// cadera (CADERA), así la misma figura camina, se sienta al volante o se inclina sobre la moto.
import * as THREE from "./three.js";

const materiales = new Map();
const m = (hex) => {
  if (!materiales.has(hex)) materiales.set(hex, new THREE.MeshLambertMaterial({ color: hex }));
  return materiales.get(hex);
};
const PIELES = ["#f1c7a0", "#d9a273", "#b67a4f", "#8a5634", "#e8b48c"];
const PELOS = ["#2b1d14", "#5a3a22", "#1c1c1c", "#9a6a3a", "#3b2a1e"];
const PANTALONES = ["#2f3e5c", "#3b3b40", "#4a5a3a", "#22304a"];
const CADERA = .29;

function pieza(padre, w, h, d, color, x = 0, y = 0, z = 0) {
  const malla = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(color));
  malla.position.set(x, y, z);
  malla.castShadow = malla.receiveShadow = true;
  padre.add(malla);
  return malla;
}

// articulacion: un grupo que gira en (x, y, z); lo que cuelga de él va hacia abajo.
function articulacion(padre, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  padre.add(g);
  return g;
}

// brazo: hombro → brazo de la camisa → codo → antebrazo de piel → mano.
function brazo(cuerpo, lado, camisa, piel) {
  const hombro = articulacion(cuerpo, lado * .155, .5 - CADERA, 0);
  pieza(hombro, .07, .13, .08, camisa, 0, -.06, 0);
  const codo = articulacion(hombro, 0, -.13, 0);
  pieza(codo, .06, .11, .065, piel, 0, -.055, 0);
  pieza(codo, .065, .055, .06, piel, 0, -.135, .005);
  pieza(codo, .02, .035, .02, piel, -lado * .03, -.12, .025);
  // mano: centro de la mano, para llevarla al volante o al manubrio.
  const mano = new THREE.Object3D();
  mano.position.set(0, -.135, .005);
  codo.add(mano);
  return { hombro, codo, mano };
}

// pierna: cadera → muslo → rodilla → canilla → zapato que apunta al frente (-Z).
function pierna(raiz, lado, pantalon) {
  const cadera = articulacion(raiz, lado * .055, CADERA, 0);
  pieza(cadera, .085, .15, .095, pantalon, 0, -.075, 0);
  const rodilla = articulacion(cadera, 0, -.15, 0);
  pieza(rodilla, .08, .13, .09, pantalon, 0, -.065, 0);
  pieza(rodilla, .085, .035, .14, "#1d1d22", 0, -.13, -.022);
  pieza(rodilla, .086, .012, .142, "#f4f1e8", 0, -.146, -.022);
  return { cadera, rodilla };
}

// cara: todo va en el frente de la cabeza (z negativo, que es hacia donde mira la persona).
function cabeza(cuerpo, piel, pelo, semilla) {
  const c = articulacion(cuerpo, 0, .6 - CADERA, 0);
  pieza(c, .15, .16, .15, piel, 0, .02, 0);
  pieza(c, .16, .05, .16, pelo, 0, .115, .005);
  pieza(c, .16, .09, .04, pelo, 0, .065, .06);
  if (semilla % 2) pieza(c, .03, .07, .15, pelo, -.075, .06, .005), pieza(c, .03, .07, .15, pelo, .075, .06, .005);
  for (const s of [-1, 1]) {
    pieza(c, .028, .022, .006, "#ffffff", s * .035, .035, -.077);
    pieza(c, .013, .017, .006, "#2a1d14", s * .035, .033, -.081);
    pieza(c, .034, .008, .006, pelo, s * .036, .056, -.078);
    pieza(c, .018, .035, .03, piel, s * .083, .02, 0);
  }
  pieza(c, .022, .035, .022, new THREE.Color(piel).multiplyScalar(.9).getStyle(), 0, .008, -.085);
  pieza(c, .045, .01, .006, "#9a3b3b", 0, -.025, -.078);
  pieza(c, .06, .035, .06, piel, 0, -.07, 0);
  // ojo: punto entre los ojos, para poner al piloto con la vista donde la tiene el vehículo.
  c.add(Object.assign(new THREE.Object3D(), { name: "ojo" }));
  c.getObjectByName("ojo").position.set(0, .035, -.07);
  return c;
}

// persona arma una figura; el frente mira a -Z como los vehículos. userData guarda las articulaciones.
export function persona(camisa, semilla = 0) {
  const piel = PIELES[semilla % PIELES.length], pelo = PELOS[(semilla * 3 + 1) % PELOS.length];
  const g = new THREE.Group(), cuerpo = articulacion(g, 0, CADERA, 0), y = (v) => v - CADERA;
  pieza(cuerpo, .2, .22, .12, camisa, 0, y(.41), 0);
  pieza(cuerpo, .09, .03, .121, "#fbfaf5", 0, y(.505), -.001);
  pieza(cuerpo, .012, .1, .006, new THREE.Color(camisa).multiplyScalar(.75).getStyle(), 0, y(.44), -.062);
  pieza(cuerpo, .205, .03, .125, "#3a2a1e", 0, y(.305), 0);
  pieza(cuerpo, .03, .022, .01, "#c9a44a", 0, y(.305), -.064);
  pieza(cuerpo, .19, .05, .11, PANTALONES[semilla % PANTALONES.length], 0, y(.27), 0);
  const izq = brazo(cuerpo, -1, camisa, piel), der = brazo(cuerpo, 1, camisa, piel);
  const pi = pierna(g, -1, PANTALONES[semilla % PANTALONES.length]), pd = pierna(g, 1, PANTALONES[semilla % PANTALONES.length]);
  const cab = cabeza(cuerpo, piel, pelo, semilla);
  g.userData = { cuerpo, cabeza: cab, brazos: [izq, der], piernas: [pi, pd], fase: 0 };
  return g;
}

// animar: fase avanza con lo que camina; quieta, la persona respira y mira un poco a los lados.
export function animar(p, dt, caminando, tiempo = 0) {
  const u = p.userData;
  if (caminando) u.fase += dt * 9;
  const paso = caminando ? Math.sin(u.fase) : 0, abre = caminando ? .55 : 0;
  u.piernas.forEach((l, k) => {
    const s = k ? -1 : 1;
    l.cadera.rotation.x = s * paso * abre;
    // La rodilla dobla hacia atrás (+Z) solo cuando la pierna va atrás.
    l.rodilla.rotation.x = -Math.max(0, -s * paso) * abre * 1.1;
  });
  u.brazos.forEach((b, k) => {
    const s = k ? 1 : -1;
    b.hombro.rotation.x = s * paso * abre * .8;
    b.codo.rotation.x = -.25 - (caminando ? .2 : 0);
    b.hombro.rotation.z = (k ? -1 : 1) * .05;
  });
  u.cuerpo.position.y = CADERA + (caminando ? Math.abs(Math.cos(u.fase)) * .012 : Math.sin(tiempo * 2) * .003);
  u.cabeza.rotation.y = caminando ? 0 : Math.sin(tiempo * .7 + p.id) * .35;
}

// Posturas al manejar, en radianes: [inclinación del tronco, muslo, rodilla, hombro, codo, cabeza].
// Muslo y hombro positivos llevan la pierna y el brazo hacia adelante; tronco negativo se inclina adelante.
const POSTURAS = {
  hipercarro: [.25, 1.45, -1.2, 1.05, -.35, -.2],
  deportivo: [.2, 1.45, -1.25, 1.05, -.35, -.15],
  carro: [.95, 1.6, -.05, .75, -.55, -.85],
  moto: [-.38, 1.05, -1.6, .95, -.45, .35],
};

// cajaLocal mide un objeto en el marco del vehículo (frente a -Z), sin importar hacia dónde mire en la ciudad.
function cajaLocal(objeto, ref) {
  const caja = new THREE.Box3(), inversa = ref.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  objeto.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    caja.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inversa, o.matrixWorld)));
  });
  return caja;
}

// agarres: dónde van las manos, en el marco del vehículo. En los carros, a los lados del volante;
// en la moto, en las puntas del manubrio, arriba y atrás de la horquilla.
function agarres(v) {
  const caja = cajaLocal(v.volante, v.grupo), centro = caja.getCenter(new THREE.Vector3()), tam = caja.getSize(new THREE.Vector3());
  if (v.tipo === "moto") return [-1, 1].map((s) => new THREE.Vector3(centro.x + s * tam.x * .46, caja.max.y - .01, caja.max.z - .015));
  return [-1, 1].map((s) => new THREE.Vector3(centro.x + s * tam.x * .42, centro.y + tam.y * .08, centro.z));
}

// alcanzar dobla hombro y codo (IK por descenso cíclico) para que la mano quede en el punto (en coordenadas del mundo).
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _j = new THREE.Vector3(), _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qj = new THREE.Quaternion();
function alcanzar(brazo, punto, raiz) {
  for (let vuelta = 0; vuelta < 14; vuelta++) {
    for (const junta of [brazo.codo, brazo.hombro]) {
      raiz.updateMatrixWorld(true);
      junta.getWorldPosition(_j);
      _a.copy(brazo.mano.getWorldPosition(_a)).sub(_j).normalize();
      _b.copy(punto).sub(_j).normalize();
      _q.setFromUnitVectors(_a, _b);
      junta.getWorldQuaternion(_qj);
      junta.parent.getWorldQuaternion(_qp);
      junta.quaternion.copy(_qp.invert().multiply(_q.multiply(_qj)));
    }
  }
  raiz.updateMatrixWorld(true);
}

// piloto sienta a una persona en el vehículo v con la postura de ese vehículo y los ojos donde el vehículo
// tiene la vista (v.ojo). Queda dentro de la cabina, que se inclina con la moto en las curvas.
// Tamaño de cada piloto para que quepa en su cabina sin salirse por el techo, las puertas ni el piso.
const TAMANO = { hipercarro: .6, deportivo: .62, carro: .47, moto: .6 };
// HUNDIR baja al piloto bajo la línea de la vista: en el fórmula solo asoman el casco y los hombros.
const HUNDIR = { carro: .06 };
// ADELANTE acerca al piloto de la moto al tanque, para que llegue al manubrio sin estirarse de más.
const ADELANTE = { moto: .05 };

// casco: en el fórmula y la moto la cabeza va con casco del color del jugador y visor oscuro.
function casco(cabeza, color) {
  pieza(cabeza, .175, .17, .175, color, 0, .03, .002);
  pieza(cabeza, .155, .05, .01, "#1a2230", 0, .035, -.088);
}

export function piloto(v, camisa, semilla = 0, escala = TAMANO[v.tipo] ?? .6) {
  const p = persona(camisa, semilla), u = p.userData;
  if (v.tipo === "carro" || v.tipo === "moto") casco(u.cabeza, camisa);
  const [tronco, muslo, rodilla, hombro, codo, cabeza] = POSTURAS[v.tipo] ?? POSTURAS.hipercarro;
  u.cuerpo.rotation.x = tronco;
  u.piernas.forEach((l, k) => { l.cadera.rotation.x = muslo; l.rodilla.rotation.x = rodilla; l.cadera.rotation.z = (k ? -1 : 1) * (v.tipo === "moto" ? .18 : .05); });
  u.brazos.forEach((b, k) => { b.hombro.rotation.x = hombro; b.codo.rotation.x = codo; b.hombro.rotation.z = (k ? 1 : -1) * .12; });
  u.cabeza.rotation.x = cabeza;
  p.scale.setScalar(escala);
  p.updateMatrixWorld(true);
  const ojo = p.getObjectByName("ojo").getWorldPosition(new THREE.Vector3());
  p.position.copy(v.ojo).sub(ojo);
  p.position.y -= HUNDIR[v.tipo] ?? 0;
  p.position.z -= ADELANTE[v.tipo] ?? 0;
  v.cabina.add(p);
  // Las manos van al volante o al manubrio: cada brazo se dobla hasta su lado del agarre.
  if (v.volante) {
    v.grupo.updateMatrixWorld(true);
    const [izq, der] = agarres(v).map((a) => v.grupo.localToWorld(a));
    alcanzar(u.brazos[0], izq, v.grupo);
    alcanzar(u.brazos[1], der, v.grupo);
  }
  return p;
}
