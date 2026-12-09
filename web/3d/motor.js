// Sonido del motor de cada vehículo, sintetizado en el navegador (sin archivos): grave en el hipercarro, ronco en
// el deportivo, agudo en el fórmula y zumbón en la moto. Sube con la velocidad y baja al cambiar de marcha.
const MOTORES = {
  hipercarro: { base: 46, forma: "sawtooth", segunda: "square", filtro: 520, volumen: .07 },
  deportivo: { base: 58, forma: "sawtooth", segunda: "sawtooth", filtro: 680, volumen: .065 },
  carro: { base: 92, forma: "sawtooth", segunda: "triangle", filtro: 1400, volumen: .05 },
  moto: { base: 78, forma: "square", segunda: "sawtooth", filtro: 1100, volumen: .05 },
};

let ctx = null;
function audio() {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
// En otra pestaña el motor se calla; al volver, sigue.
document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });

export function crearMotor() {
  let nodos = null, tipo = null;
  return {
    // arrancar suena el burro de arranque y deja el motor en mínima.
    arrancar(t) {
      this.parar();
      tipo = MOTORES[t] ? t : "hipercarro";
      const a = audio(), m = MOTORES[tipo], ahora = a.currentTime;
      const o1 = a.createOscillator(), o2 = a.createOscillator(), filtro = a.createBiquadFilter(), g = a.createGain();
      o1.type = m.forma; o2.type = m.segunda;
      filtro.type = "lowpass"; filtro.frequency.value = m.filtro; filtro.Q.value = 4;
      g.gain.setValueAtTime(.0001, ahora);
      g.gain.exponentialRampToValueAtTime(m.volumen * 1.4, ahora + .35);
      g.gain.exponentialRampToValueAtTime(m.volumen * .7, ahora + 1.1);
      o1.frequency.setValueAtTime(m.base * .4, ahora);
      o1.frequency.exponentialRampToValueAtTime(m.base * 1.6, ahora + .4);
      o1.frequency.exponentialRampToValueAtTime(m.base, ahora + 1);
      o2.frequency.value = m.base / 2;
      o1.connect(filtro); o2.connect(filtro); filtro.connect(g).connect(a.destination);
      o1.start(); o2.start();
      nodos = { o1, o2, filtro, g };
    },
    // actualizar: velocidad en km/h y si va acelerando. El tono sigue las revoluciones de la marcha.
    actualizar(kmh, acelerando) {
      if (!nodos) return;
      const m = MOTORES[tipo], t = ctx.currentTime, marcha = (kmh % 22) / 22, alta = Math.min(1, kmh / 110);
      const rpm = kmh < 1 ? 0 : .25 + marcha * .75;
      const f = m.base * (1 + rpm * 1.8 + alta * .6);
      nodos.o1.frequency.setTargetAtTime(f, t, .06);
      nodos.o2.frequency.setTargetAtTime(f / 2 * 1.01, t, .06);
      nodos.filtro.frequency.setTargetAtTime(m.filtro * (1 + rpm * 1.5 + (acelerando ? .6 : 0)), t, .08);
      nodos.g.gain.setTargetAtTime(m.volumen * (.7 + rpm * .5 + (acelerando ? .25 : 0)), t, .08);
    },
    encendido: () => nodos !== null,
    parar() {
      if (!nodos) return;
      const t = ctx.currentTime;
      nodos.g.gain.setTargetAtTime(.0001, t, .1);
      const { o1, o2 } = nodos;
      setTimeout(() => { o1.stop(); o2.stop(); }, 500);
      nodos = null;
    },
  };
}
