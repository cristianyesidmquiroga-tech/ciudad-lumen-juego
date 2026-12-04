import * as THREE from "./three.js";

// ambiente arma un cielo con degradé para que la pintura, el vidrio y el metal reflejen algo de verdad.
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
