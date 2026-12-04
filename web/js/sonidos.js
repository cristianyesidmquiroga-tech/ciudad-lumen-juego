// Sonidos sintetizados en el navegador: originales, sin archivos ni licencias de terceros.
let ctx = null, salida = null;

// Todo pasa por un volumen general alto con compresor, para que se oiga fuerte sin rajarse.
function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    salida = ctx.createGain();
    salida.gain.value = 2.8;
    salida.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function ruido(a, dur) {
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource();
  s.buffer = b;
  return s;
}
// Golpe de ruido filtrado con caída rápida.
function golpe(a, t, { frec = 2000, q = 1, dur = .08, vol = .3, tipo = "bandpass" } = {}) {
  const s = ruido(a, dur), f = a.createBiquadFilter(), g = a.createGain();
  f.type = tipo; f.frequency.value = frec; f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(salida);
  s.start(t); s.stop(t + dur);
}
function tono(a, t, { frec = 880, hasta = frec, dur = .15, vol = .12, forma = "sine" } = {}) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = forma;
  o.frequency.setValueAtTime(frec, t);
  o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + .01);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(salida);
  o.start(t); o.stop(t + dur + .02);
}

export const SONIDOS = {
  dados() {
    const a = audio();
    const t = a.currentTime;
    [0, .07, .16, .23, .34, .41, .55, .63, .78].forEach((d, i) => golpe(a, t + d, { frec: 1800 + Math.random() * 1600, q: 6, dur: .05, vol: .35 - i * .03 }));
  },
  paso() {
    const a = audio();
    golpe(a, a.currentTime, { frec: 900, q: 3, dur: .06, vol: .18 });
  },
  tren() {
    const a = audio();
    const t = a.currentTime;
    for (let i = 0; i < 6; i++) golpe(a, t + i * .17, { frec: 380, q: 1.5, dur: .12, vol: .1 + (i < 3 ? i : 5 - i) * .025, tipo: "lowpass" });
    tono(a, t + .15, { frec: 620, dur: .5, vol: .04, forma: "triangle" });
    tono(a, t + .15, { frec: 780, dur: .5, vol: .03, forma: "triangle" });
  },
  calle() {
    const a = audio();
    const t = a.currentTime;
    tono(a, t, { frec: 660, dur: .25, vol: .08 });
    tono(a, t + .09, { frec: 990, dur: .35, vol: .06 });
  },
  carta() {
    const a = audio();
    const t = a.currentTime;
    golpe(a, t, { frec: 3500, q: .7, dur: .14, vol: .12, tipo: "highpass" });
    golpe(a, t + .12, { frec: 2500, q: .7, dur: .1, vol: .1, tipo: "highpass" });
  },
  sorpresa() {
    SONIDOS.carta();
    const a = audio();
    const t = a.currentTime + .2;
    [523, 659, 784, 1047].forEach((f, i) => tono(a, t + i * .07, { frec: f, dur: .22, vol: .06, forma: "triangle" }));
  },
  caja() {
    SONIDOS.carta();
    const a = audio();
    const t = a.currentTime + .2;
    tono(a, t, { frec: 392, dur: .3, vol: .07, forma: "triangle" });
    tono(a, t + .12, { frec: 523, dur: .4, vol: .07, forma: "triangle" });
  },
  monedas() {
    const a = audio();
    const t = a.currentTime;
    [0, .06, .13, .19].forEach((d, i) => tono(a, t + d, { frec: 2200 + i * 260, hasta: 1800 + i * 200, dur: .18, vol: .06 }));
  },
  parque() {
    const a = audio();
    const t = a.currentTime;
    [0, .18, .45].forEach((d) => tono(a, t + d, { frec: 2600, hasta: 3600, dur: .09, vol: .04 }));
  },
  carcel() {
    const a = audio();
    const t = a.currentTime;
    golpe(a, t, { frec: 700, q: 12, dur: .35, vol: .3 });
    golpe(a, t + .02, { frec: 1400, q: 18, dur: .3, vol: .15 });
    golpe(a, t + .4, { frec: 500, q: 10, dur: .25, vol: .22 });
  },
  sirena() {
    const a = audio();
    const t = a.currentTime;
    tono(a, t, { frec: 700, hasta: 1000, dur: .35, vol: .05, forma: "triangle" });
    tono(a, t + .35, { frec: 1000, hasta: 700, dur: .35, vol: .05, forma: "triangle" });
  },
  ficha(tipo) {
    const a = audio();
    const t = a.currentTime;
    if (tipo === "chiva") {
      [0, .22].forEach((d) => { tono(a, t + d, { frec: 415, dur: .17, vol: .09, forma: "square" }); tono(a, t + d, { frec: 523, dur: .17, vol: .07, forma: "square" }); });
    } else if (tipo === "bici") {
      [0, .14].forEach((d) => { tono(a, t + d, { frec: 2350, dur: .4, vol: .1 }); tono(a, t + d, { frec: 3100, dur: .3, vol: .06 }); });
    } else {
      golpe(a, t, { frec: 3200, q: 22, dur: .3, vol: .3 });
      tono(a, t, { frec: 1900, dur: .35, vol: .05 });
    }
  },
};
