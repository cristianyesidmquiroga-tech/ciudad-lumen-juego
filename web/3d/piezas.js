import * as THREE from "./three.js";

// Materiales y piezas para los vehículos: carrocería con perfil redondeado, ruedas de verdad y pintura con brillo.
// Todo en metros; el frente del vehículo mira a -Z.

export const material = {
  pintura: (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.15, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.6 }),
  carbono: new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: 0.25, roughness: 0.45 }),
  goma: new THREE.MeshStandardMaterial({ color: 0x121212, metalness: 0, roughness: 0.92 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xc3c8cd, metalness: 1, roughness: 0.28 }),
  titanio: new THREE.MeshStandardMaterial({ color: 0x8d7b6a, metalness: 1, roughness: 0.35 }),
  rin: new THREE.MeshStandardMaterial({ color: 0x2b2f35, metalness: 0.9, roughness: 0.3 }),
  blanco: new THREE.MeshPhysicalMaterial({ color: 0xf4f4f0, metalness: 0.1, roughness: 0.35, clearcoat: 1 }),
  vidrio: new THREE.MeshPhysicalMaterial({ color: 0x3d5566, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 }),
  luzRoja: new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1a1a, emissiveIntensity: 2 }),
  luzBlanca: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 1.6 }),
  pantalla: new THREE.MeshStandardMaterial({ color: 0x0b2a24, emissive: 0x23d6a6, emissiveIntensity: 1.2 }),
  oro: new THREE.MeshStandardMaterial({ color: 0xd4a72c, metalness: 1, roughness: 0.25 }),
  pinza: new THREE.MeshStandardMaterial({ color: 0xc8202a, metalness: 0.4, roughness: 0.35 }),
  negroBrillo: new THREE.MeshPhysicalMaterial({ color: 0x0e0f12, metalness: 0.2, roughness: 0.3, clearcoat: 1 }),
};

function sombras(m) {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// perfil extruye una silueta lateral (u hacia adelante, v hacia arriba) a lo ancho, con bordes redondeados.
export function perfil(puntos, ancho, mat, { x = 0, bisel = 0.06 } = {}) {
  const forma = new THREE.Shape(puntos.map(([u, v]) => new THREE.Vector2(u, v)));
  const b = Math.min(bisel, ancho / 3);
  const geo = new THREE.ExtrudeGeometry(forma, { depth: ancho - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 12 });
  geo.rotateY(Math.PI / 2);
  geo.translate(-(ancho - 2 * b) / 2 + x, 0, 0);
  return sombras(new THREE.Mesh(geo, mat));
}

// curva suaviza una silueta con una spline que pasa por los puntos dados.
export function curva(puntos, pasos = 40) {
  const spline = new THREE.SplineCurve(puntos.map(([u, v]) => new THREE.Vector2(u, v)));
  return spline.getPoints(pasos).map((p) => [p.x, p.y]);
}

export function caja(sx, sy, sz, mat, [x, y, z], giro = [0, 0, 0]) {
  const m = sombras(new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat));
  m.position.set(x, y, z);
  m.rotation.set(...giro);
  return m;
}

export function tubo(desde, hasta, radio, mat) {
  const a = new THREE.Vector3(...desde), b = new THREE.Vector3(...hasta);
  const m = sombras(new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, a.distanceTo(b), 10), mat));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

// tuboCurvo: un tubo que sigue una curva suave (halo, escape).
export function tuboCurvo(puntos, radio, mat, cerrado = false) {
  const curva3 = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)), cerrado);
  return sombras(new THREE.Mesh(new THREE.TubeGeometry(curva3, 48, radio, 10, cerrado), mat));
}

// llanta con hombros redondeados, como una de verdad; el eje queda en X.
function llanta(radio, ancho) {
  const r = radio, w = ancho / 2;
  const perfilLlanta = [[0.64, -1], [0.92, -1], [0.98, -0.82], [1, -0.5], [1, 0.5], [0.98, 0.82], [0.92, 1], [0.64, 1]]
    .map(([a, b]) => new THREE.Vector2(a * r, b * w));
  const m = sombras(new THREE.Mesh(new THREE.LatheGeometry(perfilLlanta, 48), material.goma));
  m.rotation.z = Math.PI / 2;
  return m;
}

// rueda: llanta, franja de color, rin de rayos con borde de metal y disco de freno; gira sobre su eje X.
export function rueda(radio, ancho, franja, { rayos = 5, disco = 0, pinza = false } = {}) {
  const giro = new THREE.Group();
  giro.add(llanta(radio, ancho));
  const color = new THREE.MeshStandardMaterial({ color: franja, roughness: 0.55 });
  for (const lado of [-1, 1]) {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(radio * 0.8, radio * 0.025, 8, 48), color);
    aro.rotation.y = Math.PI / 2;
    aro.position.x = lado * ancho * 0.47;
    const borde = new THREE.Mesh(new THREE.TorusGeometry(radio * 0.63, radio * 0.02, 8, 48), material.metal);
    borde.rotation.y = Math.PI / 2;
    borde.position.x = lado * ancho * 0.45;
    const rin = new THREE.Mesh(new THREE.CylinderGeometry(radio * 0.62, radio * 0.62, 0.01, 32), material.rin);
    rin.rotation.z = Math.PI / 2;
    rin.position.x = lado * ancho * 0.38;
    giro.add(aro, borde, rin);
    for (let k = 0; k < rayos; k++) {
      const rayo = caja(0.014, radio * 0.56, radio * 0.08, material.metal, [lado * ancho * 0.4, 0, 0]);
      rayo.geometry.translate(0, radio * 0.3, 0);
      rayo.rotation.x = (k / rayos) * Math.PI * 2;
      giro.add(rayo);
    }
  }
  const centro = new THREE.Mesh(new THREE.CylinderGeometry(radio * 0.11, radio * 0.11, ancho * 0.9, 12), material.metal);
  centro.rotation.z = Math.PI / 2;
  giro.add(centro);
  for (const lado of disco === 2 ? [-1, 1] : disco ? [1] : []) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(radio * 0.55, radio * 0.55, 0.008, 32), material.metal);
    d.rotation.z = Math.PI / 2;
    d.position.x = lado * (ancho / 2 + 0.025);
    giro.add(d);
  }
  const soporte = new THREE.Group();
  soporte.add(giro);
  if (pinza) {
    for (const lado of disco === 2 ? [-1, 1] : [1]) soporte.add(caja(0.04, 0.12, 0.08, material.pinza, [lado * (ancho / 2 + 0.05), radio * 0.42, -radio * 0.2]));
  }
  return { soporte, giro, radio };
}

// cielo arma un ambiente con degradé para que la pintura y el metal reflejen algo de verdad.
export function ambiente(render) {
  const escena = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const colores = [];
  const arriba = new THREE.Color(0x7fb6e6), horizonte = new THREE.Color(0xe8f2fa), abajo = new THREE.Color(0x4d5b46);
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const y = geo.attributes.position.getY(i) / 10;
    const c = y > 0 ? horizonte.clone().lerp(arriba, y) : horizonte.clone().lerp(abajo, Math.min(1, -y * 3));
    colores.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colores, 3));
  escena.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pmrem = new THREE.PMREMGenerator(render);
  const textura = pmrem.fromScene(escena, 0.03).texture;
  pmrem.dispose();
  return textura;
}
