import * as THREE from "./three.js";

// Espejos que funcionan: una cámara mira hacia atrás y su imagen se pinta en el vidrio de cada espejo.
// Una sola imagen sirve para los dos: el izquierdo toma la mitad izquierda y el derecho la derecha.
export function crearRetrovisor(render, escena) {
  const destino = new THREE.WebGLRenderTarget(384, 192, { samples: 2 });
  const camara = new THREE.PerspectiveCamera(62, 2, 0.04, 220);
  camara.rotation.set(0, Math.PI, 0);
  const material = new THREE.MeshBasicMaterial({ map: destino.texture, side: THREE.DoubleSide });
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
