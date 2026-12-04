// Dados 3D: armado, cara visible y tirada animada.
const PUNTOS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const GIRO = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const TORRE = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="oroT" x1="0" x2="1"><stop offset="0" stop-color="#a5741f"/><stop offset=".5" stop-color="#fff1c4"/><stop offset="1" stop-color="#b8862c"/></linearGradient></defs><g fill="url(#oroT)"><path d="M46 40h8l4 48H42z"/><rect x="38" y="30" width="24" height="10" rx="5"/><path d="M48 12h4l1 18h-6z"/><rect x="33" y="88" width="34" height="5" rx="2"/></g><rect x="39" y="33" width="22" height="4" rx="2" fill="#9fd6ff"/><circle cx="50" cy="10" r="2.4" fill="#fff3cf"/><g stroke="#f2cf86" stroke-width="2.4" stroke-linecap="round" opacity=".8"><path d="M68 30l14-6M68 36h16M32 30l-14-6M32 36H16"/></g></svg>`;

export function crearDado(estilo) {
  const lanzador = document.createElement("div");
  lanzador.className = "lanzador";
  const dado = document.createElement("div");
  dado.className = `dado ${estilo}`;
  for (let n = 1; n <= 6; n++) {
    const nucleo = document.createElement("div");
    nucleo.className = `nucleo f${n}`;
    dado.append(nucleo);
  }
  for (let n = 1; n <= 6; n++) {
    const cara = document.createElement("div");
    cara.className = `cara f${n}`;
    if (estilo === "titanio" && n === 1) cara.innerHTML = TORRE;
    else for (const p of PUNTOS[n]) {
      const punto = document.createElement("span");
      punto.className = "punto";
      punto.style.gridArea = `${Math.ceil(p / 3)} / ${((p - 1) % 3) + 1}`;
      cara.append(punto);
    }
    dado.append(cara);
  }
  const sombra = document.createElement("div");
  sombra.className = "sombra-dado";
  lanzador.append(dado, sombra);
  return { lanzador, dado, sombra, rx: -20, ry: 25 };
}

const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mostrar(d, valor) {
  const [gx, gy] = GIRO[valor];
  d.rx = gx - 16;
  d.ry = gy + 20;
  d.dado.style.setProperty("--rx", `${d.rx}deg`);
  d.dado.style.setProperty("--ry", `${d.ry}deg`);
}

// Altura en cada instante: cae desde arriba y rebota perdiendo energía (rebote e) hasta quedarse rodando.
function altura(u, e) {
  const caida = .2;
  if (u < caida) return 1 - (u / caida) ** 2;
  let t = u - caida, alto = 1;
  for (let j = 0; j < 6; j++) {
    alto *= e;
    const tramo = 2 * caida * Math.sqrt(alto);
    if (t < tramo) { const q = t / tramo; return 4 * alto * q * (1 - q); }
    t -= tramo;
  }
  return 0;
}

// Tirada con física: entra lanzado, rebota, rueda con fricción constante y se detiene en la cara que salió.
export function rodar(mesa, dados, valores) {
  const anterior = dados.map((d) => [d.rx, d.ry]);
  dados.forEach((d, i) => mostrar(d, valores[i]));
  if (quieto) return Promise.resolve();
  const ancho = mesa.clientWidth || 300, alto = mesa.clientHeight || 200;
  return Promise.all(dados.map((d, i) => {
    const [rx0, ry0] = anterior[i];
    const vueltasX = 2 + ((valores[i] + i) % 2), vueltasY = 1 + (valores[1 - i] % 2);
    const rxF = d.rx - 360 * Math.ceil((d.rx - rx0) / 360 + vueltasX);
    const ryF = d.ry + 360 * Math.ceil((ry0 - d.ry) / 360 + vueltasY);
    const x0 = -ancho * (.5 + .08 * i), y0 = alto * (i ? .3 : -.25), sube = alto * .42, e = .3;
    const mov = [], giro = [], suelo = [];
    for (let k = 0; k <= 60; k++) {
      const u = k / 60, avance = 1 - (1 - u) ** 2, vuelta = 1 - (1 - u) ** 2.6, h = altura(u, e);
      const x = x0 * (1 - avance), y = y0 * (1 - avance) - sube * h, cerca = 1 + .22 * h;
      mov.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${cerca.toFixed(3)})` });
      giro.push({ transform: `rotateX(${(rx0 + (rxF - rx0) * vuelta).toFixed(1)}deg) rotateY(${(ry0 + (ryF - ry0) * vuelta).toFixed(1)}deg)` });
      suelo.push({ transform: `translateY(${(sube * h / cerca).toFixed(1)}px) scale(${(1 - .45 * h).toFixed(3)})`, opacity: (1 - .6 * h).toFixed(2) });
    }
    const tiempo = { duration: 1700 + 160 * i, delay: 70 * i, easing: "linear", fill: "backwards" };
    d.lanzador.animate(mov, tiempo);
    d.sombra.animate(suelo, tiempo);
    return d.dado.animate(giro, tiempo).finished;
  }));
}
