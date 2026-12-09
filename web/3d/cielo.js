// Cielo de día claro: degradé de azul con el horizonte claro y más cálido hacia el sol, un sol con resplandor
// justo donde está la luz que hace las sombras, y nubes de bloques que cruzan despacio con el viento.
import * as THREE from "./three.js";

export const HORIZONTE = 0xd6ecfb;
// Hacia dónde está el sol: a media altura, para que se vea manejando y las sombras queden largas.
export const SOL = new THREE.Vector3(54, 40, 36);
const RADIO = 360, NUBES = 30, ANCHO = 420, VIENTO = new THREE.Vector3(1.6, 0, .7);

function boveda() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      cenit: { value: new THREE.Color(0x2f7fd6) },
      horizonte: { value: new THREE.Color(HORIZONTE) },
      calido: { value: new THREE.Color(0xfff0d2) },
      sol: { value: SOL.clone().normalize() },
    },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 cenit; uniform vec3 horizonte; uniform vec3 calido; uniform vec3 sol; varying vec3 vDir;
      void main() {
        float alto = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(horizonte, cenit, pow(alto, 0.55));
        float cerca = max(dot(normalize(vDir), sol), 0.0);
        c = mix(c, calido, pow(cerca, 8.0) * 0.55 * (1.0 - alto * 0.6));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(RADIO, 32, 16), material);
  m.renderOrder = -2;
  m.frustumCulled = false;
  return m;
}

function brillo(tam, interior, exterior) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d"), d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, interior); d.addColorStop(.25, interior); d.addColorStop(.35, exterior); d.addColorStop(1, "rgba(255,240,200,0)");
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true }));
  s.scale.setScalar(tam);
  s.renderOrder = -1;
  return s;
}

// nubes: cada nube son varios bloques blancos juntos; todas en un solo InstancedMesh para dibujar rápido.
function nubes() {
  const bloques = [], azar = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let n = 0; n < NUBES; n++) {
    const cx = (azar() - .5) * ANCHO, cz = (azar() - .5) * ANCHO, cy = 42 + azar() * 26, largo = 10 + azar() * 16;
    const piezas = 5 + Math.floor(azar() * 6);
    for (let k = 0; k < piezas; k++) {
      const w = 5 + azar() * 7, h = 2.2 + azar() * 2.4, d = 5 + azar() * 6;
      bloques.push({ nube: n, x: cx + (azar() - .5) * largo, y: cy + (k % 3 === 0 ? h * .45 : 0), z: cz + (azar() - .5) * largo * .55, w, h, d });
    }
  }
  const malla = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdfe9f3, emissiveIntensity: .45 }), bloques.length);
  malla.frustumCulled = false;
  return { malla, bloques };
}

export function crearCielo(escena) {
  const cielo = boveda(), resplandor = brillo(70, "rgba(255,255,245,1)", "rgba(255,236,180,.55)"), disco = brillo(18, "rgba(255,255,255,1)", "rgba(255,250,220,.9)");
  const { malla, bloques } = nubes();
  escena.add(cielo, resplandor, disco, malla);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(), p = new THREE.Vector3(), corrido = new THREE.Vector3();
  const envolver = (v, centro) => ((v - centro + ANCHO / 2) % ANCHO + ANCHO) % ANCHO - ANCHO / 2 + centro;

  return {
    // actualizar sigue a la cámara (el cielo nunca se acerca) y mueve las nubes con el viento.
    actualizar(dt, camara) {
      const c = camara.getWorldPosition(p);
      cielo.position.copy(c);
      const dir = SOL.clone().normalize();
      resplandor.position.copy(c).addScaledVector(dir, RADIO * .9);
      disco.position.copy(c).addScaledVector(dir, RADIO * .88);
      corrido.addScaledVector(VIENTO, dt);
      bloques.forEach((b, i) => {
        m.compose(e.set(envolver(b.x + corrido.x, c.x), b.y, envolver(b.z + corrido.z, c.z)), q, new THREE.Vector3(b.w, b.h, b.d));
        malla.setMatrixAt(i, m);
      });
      malla.instanceMatrix.needsUpdate = true;
    },
  };
}
