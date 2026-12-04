// Conexión con el servidor del juego: sobre {t, n, d}, latido y dirección según dónde corre la página.
const LOCAL = "ws://127.0.0.1:8080/ws";
const SILENCIO_MAXIMO = 45000;

// En el PC se usa el servidor local; publicado, la dirección sale de config.json (la pone el despliegue).
export async function direccionServidor() {
  if (["127.0.0.1", "localhost"].includes(location.hostname)) {
    const pedida = new URLSearchParams(location.search).get("servidor");
    return pedida && /^ws:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/ws$/.test(pedida) ? pedida : LOCAL;
  }
  try {
    const r = await fetch("config.json", { cache: "no-store" });
    const { servidor } = await r.json();
    if (/^wss:\/\//.test(servidor)) return servidor;
  } catch { /* sin config: se intenta el mismo dominio */ }
  return `wss://${location.host}/ws`;
}

export function conectar(url, { alAbrir, alMensaje, alCerrar }) {
  const ws = new WebSocket(url);
  let n = 0, ultimo = Date.now();
  const vigia = setInterval(() => { if (Date.now() - ultimo > SILENCIO_MAXIMO) ws.close(4000, "sin latido"); }, 5000);
  ws.addEventListener("open", () => alAbrir?.());
  ws.addEventListener("message", (m) => {
    ultimo = Date.now();
    let datos;
    try { datos = JSON.parse(m.data); } catch { return; }
    if (typeof datos?.t === "string") alMensaje(datos.t, datos.d ?? {}, datos.n ?? 0);
  });
  ws.addEventListener("close", () => { clearInterval(vigia); alCerrar?.(); });
  return {
    enviar(t, d = {}) {
      if (ws.readyState !== WebSocket.OPEN) return -1;
      ws.send(JSON.stringify({ t, n: ++n, d }));
      return n;
    },
    cerrar() { ws.close(); },
  };
}
