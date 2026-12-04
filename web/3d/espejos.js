import * as THREE from "./three.js";

// Espejos que funcionan: una cámara mira hacia atrás y su imagen se pinta en el vidrio de cada espejo.
// Una sola imagen sirve para todos: el izquierdo toma el lado izquierdo, el derecho el derecho y el central todo.
export function crearRetrovisor(render, escena) {
  const destino = new THREE.WebGLRenderTarget(384, 192, { samples: 2 });
  const camara = new THREE.PerspectiveCamera(62, 2, 0.04, 220);
  camara.rotation.set(0, Math.PI, 0);
  const material = new THREE.MeshBasicMaterial({ map: destino.texture });
  let cuadro = 0;

  return {
    material,
    // montar pone la cámara detrás del vehículo (en bloques), para que no se vea a sí mismo.
    montar(padre, atras, alto) {
      camara.position.set(0, alto, atras);
      padre.add(camara);
    },
    // actualizar dibuja lo de atrás un cuadro sí y uno no, para no gastar el doble.
    actualizar() {
      if (++cuadro % 2 || !camara.parent) return;
      const antes = render.getRenderTarget();
      render.setRenderTarget(destino);
      render.render(escena, camara);
      render.setRenderTarget(antes);
    },
  };
}

// vidrio arma el plano del espejo con la parte de la imagen que le toca, volteada como en un espejo de verdad.
// desde y hasta van de 0 (lado izquierdo del vehículo) a 1 (lado derecho).
export function vidrio(material, ancho, alto, desde = 0, hasta = 1) {
  const geo = new THREE.PlaneGeometry(ancho, alto);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const t = uv.getX(i);
    uv.setX(i, 1 - (desde + (hasta - desde) * t));
  }
  return new THREE.Mesh(geo, material);
}
