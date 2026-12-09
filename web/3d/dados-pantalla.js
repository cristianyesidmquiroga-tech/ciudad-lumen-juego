// Dados en la pantalla del vehículo: ruedan un momento y se quedan quietos mostrando lo que mandó el servidor.
// El resultado nunca se inventa aquí: mientras ruedan se ven caras al azar y al final las del evento `dados`.
const RODAR = 1.3, MOSTRAR = 2.6;
const PUNTOS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };

function dado(g, cx, cy, lado, valor, giro) {
  g.save();
  g.translate(cx, cy);
  g.rotate(giro);
  const r = lado * .18, m = lado / 2;
  g.fillStyle = "#fbfaf5";
  g.beginPath();
  g.roundRect(-m, -m, lado, lado, r);
  g.fill();
  g.lineWidth = Math.max(1, lado * .04);
  g.strokeStyle = "#c9c3b6";
  g.stroke();
  g.fillStyle = valor === 1 ? "#d1453b" : "#1c2b4b";
  for (const [x, y] of PUNTOS[valor] ?? []) {
    g.beginPath();
    g.arc(x * lado * .26, y * lado * .26, lado * (valor === 1 ? .12 : .085), 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export function crearDados(menosMovimiento = () => false) {
  let tiro = null;
  return {
    // lanzar empieza la animación con las caras del servidor; quien es el nombre del rival, o null si tiraste tú.
    lanzar(valores, quien = null) {
      if (!Array.isArray(valores) || valores.length !== 2 || !valores.every((v) => Number.isInteger(v) && v >= 1 && v <= 6)) return;
      tiro = { valores, quien, t: 0, azar: [1, 1] };
    },
    activo: () => tiro !== null,
    avanzar(dt) {
      if (!tiro) return;
      tiro.t += dt;
      if (tiro.t > RODAR + MOSTRAR) tiro = null;
    },
    // dibujar pinta los dados dentro del rectángulo (x, y, w, h) del canvas g.
    dibujar(g, x, y, w, h) {
      if (!tiro) return;
      const quieto = menosMovimiento();
      const rodando = !quieto && tiro.t < RODAR, avance = Math.min(1, tiro.t / RODAR);
      if (rodando) tiro.azar = tiro.azar.map(() => 1 + Math.floor(Math.random() * 6));
      g.save();
      g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.fillStyle = "#0b2a1d";
      g.fillRect(x, y, w, h);
      g.fillStyle = "#12422d";
      g.fillRect(x + w * .04, y + h * .2, w * .92, h * .74);
      const lado = Math.min(h * .42, w * .26);
      const caras = rodando ? tiro.azar : tiro.valores;
      [-1, 1].forEach((s, k) => {
        const salto = rodando ? Math.abs(Math.sin(avance * Math.PI * 3 + k)) * (1 - avance) * h * .22 : 0;
        const giro = rodando ? (1 - avance) * (6 + k * 2) : 0;
        const cx = x + w * (.5 + s * .17) - (rodando ? (1 - avance) * w * .25 : 0);
        dado(g, cx, y + h * .58 - salto, lado, caras[k], giro);
      });
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#cfe9d8";
      g.font = `700 ${Math.round(h * .13)}px 'Exo 2', system-ui, sans-serif`;
      const titulo = tiro.quien === null ? (rodando ? "Tiras los dados…" : "Tu tiro") : rodando ? `${tiro.quien} tira…` : tiro.quien;
      g.fillText(titulo, x + w / 2, y + h * .11, w * .9);
      if (!rodando) {
        const [a, b] = tiro.valores, par = a === b;
        g.fillStyle = par ? "#ffd23f" : "#fbfaf5";
        g.font = `800 ${Math.round(h * .16)}px 'Exo 2', system-ui, sans-serif`;
        g.fillText(par ? `${a + b} · ¡par!` : `${a} + ${b} = ${a + b}`, x + w / 2, y + h * .92, w * .9);
      }
      g.restore();
    },
  };
}
