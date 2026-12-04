// Billetes y cartas de Ciudad Lumen; los usan la hoja de impresos y la partida.
export const dinero = n => "L " + n.toLocaleString("es-CO");

function guilloche(cx, cy, R, r, d, escala, color, op, ancho = .7) {
  const mcd = (a, b) => b ? mcd(b, a % b) : a, vueltas = r / mcd(R, r), pasos = 360 * vueltas;
  let p = "";
  for (let i = 0; i <= pasos; i++) {
    const t = i / 360 * Math.PI * 2, k = (R - r) / r;
    const x = cx + escala * ((R - r) * Math.cos(t) + d * Math.cos(k * t)), y = cy + escala * ((R - r) * Math.sin(t) - d * Math.sin(k * t));
    p += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return `<path d="${p}" fill="none" stroke="${color}" stroke-width="${ancho}" opacity="${op}"/>`;
}
function ondas(y0, y1, paso, ancho, color, op) {
  let s = "";
  for (let y = y0, n = 0; y <= y1; y += paso, n++) {
    let d = `M0 ${y}`;
    for (let x = 0; x <= ancho; x += 20) d += ` L${x} ${(y + Math.sin(x / 38 + n * .55) * 5).toFixed(1)}`;
    s += `<path d="${d}" fill="none" stroke="${color}" stroke-width=".55" opacity="${op}"/>`;
  }
  return s;
}
const microtexto = (x, y, largo, color, txt = "BANCO DE LUMEN · ") =>
  `<text x="${x}" y="${y}" font-family="Inter, sans-serif" font-size="5.4" letter-spacing=".4" fill="${color}" opacity=".75" textLength="${largo}" lengthAdjust="spacingAndGlyphs">${txt.repeat(Math.ceil(largo / 52))}</text>`;
function grabado(id, img, x, y, w, h, colores, op = 1, ajuste = "xMidYMid meet") {
  const paradas = colores.map((c, i) => `<stop offset="${i / Math.max(1, colores.length - 1)}" stop-color="${c}"/>`).join("");
  return `<defs><linearGradient id="gt-${id}" x1="0" y1="0" x2="1" y2="1">${paradas}</linearGradient>
    <mask id="mk-${id}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><image href="img/${img}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${ajuste}" filter="url(#invertir)"/></mask></defs>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#gt-${id})" mask="url(#mk-${id})" opacity="${op}"/>`;
}
const foto = (img, x, y, w, h, ajuste = "xMidYMid meet") => `<image href="img/${img}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${ajuste}" style="mix-blend-mode:multiply"/>`;
const firma = (x, y, color) => `<path d="M${x} ${y}c8-14 14 6 20-6s8-16 12-2 6 10 14-4 10 2 16 4 12-10 20-2" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>`;

export const billetes = [
  { v: 10, palabra: "Diez", fondo: "#e2efdc", fondo2: "#c4e0b8", tinta: "#24502a", acento: "#1f7a8c", p: "gato", nombre: "Gato Contador", frase: "Ya hice las cuentas. Pierdes tú." },
  { v: 20, palabra: "Veinte", fondo: "#f7e3cf", fondo2: "#f0c49d", tinta: "#7a3d1c", acento: "#b8322a", p: "perro", nombre: "Perro Tranquilo", frase: "Todo bien. Nada se está quemando." },
  { v: 50, palabra: "Cincuenta", fondo: "#dbe7f5", fondo2: "#b8cfee", tinta: "#1f3f6e", acento: "#6a3a9a", p: "senor", nombre: "Señor Pensativo", frase: "Si compro todo, ¿quién me cobra?" },
  { v: 100, palabra: "Cien", fondo: "#eee0f4", fondo2: "#dcc0ea", tinta: "#4f2a63", acento: "#c0306e", p: "abuela", nombre: "Abuela Influencer", frase: "Dale like a mi edificio, mijo." },
  { v: 200, palabra: "Doscientos", fondo: "#f6ecc4", fondo2: "#ecd486", tinta: "#5e4a0e", acento: "#b5591a", p: "paloma", nombre: "Paloma Ejecutiva", frase: "Reunión a las 9. Traigo migas." },
  { v: 500, palabra: "Quinientos", fondo: "#d6eeea", fondo2: "#a9dcd3", tinta: "#14544e", acento: "#2363a8", p: "llama", nombre: "Llama Millonaria", frase: "No escupo. Invierto." }
];

function base(b, id) {
  return `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b.fondo}"/><stop offset=".55" stop-color="${b.fondo2}"/><stop offset="1" stop-color="${b.fondo}"/></linearGradient>
    <clipPath id="c${id}"><rect width="800" height="340" rx="14"/></clipPath></defs>
    <g clip-path="url(#c${id})"><rect width="800" height="340" fill="url(#g${id})"/>${ondas(-10, 350, 9, 800, b.tinta, .16)}`;
}
export function frente(b) {
  const id = "f" + b.v, t = b.tinta;
  return `<svg viewBox="0 0 800 340" role="img" aria-label="Cara del billete de ${b.v} lúmenes con ${b.nombre}" style="color:${t}">${base(b, id)}
    ${guilloche(660, 170, 7, 4, 3.2, 26, t, .22)}${guilloche(200, 170, 9, 5, 4, 28, t, .14)}
    <ellipse cx="660" cy="170" rx="72" ry="88" fill="#fff" opacity=".5"/>
    ${grabado("wf" + b.v, b.p, 596, 90, 128, 160, [t, t], .2)}
    <rect x="588" y="16" width="7" height="308" fill="${t}" opacity=".32"/>
    <path d="M591.5 24V318" stroke="#fff" stroke-width="2" stroke-dasharray="10 14" opacity=".8"/>
    <radialGradient id="lav${b.v}" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".7" stop-color="${b.fondo}" stop-opacity=".6"/><stop offset="1" stop-color="${b.acento}" stop-opacity=".28"/></radialGradient>
    <ellipse cx="200" cy="164" rx="108" ry="122" fill="url(#lav${b.v})"/>
    <ellipse cx="200" cy="164" rx="108" ry="122" fill="url(#h-fino)"/>
    <clipPath id="oval${b.v}"><ellipse cx="200" cy="164" rx="104" ry="118"/></clipPath>
    <g clip-path="url(#oval${b.v})">${foto(b.p, 90, 38, 220, 275)}</g>
    <ellipse cx="200" cy="164" rx="108" ry="122" fill="none" stroke="${t}" stroke-width="3"/>
    <ellipse cx="200" cy="164" rx="115" ry="129" fill="none" stroke="${t}" stroke-width="1.2" stroke-dasharray="1.5 3.5"/>
    <text x="200" y="306" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="600" font-size="13" letter-spacing="3" fill="${t}">${b.nombre.toUpperCase()}</text>
    </g>
    <rect x="12" y="12" width="776" height="316" rx="10" fill="none" stroke="${t}" stroke-width="2.2"/>
    <rect x="19" y="19" width="762" height="302" rx="7" fill="none" stroke="${t}" stroke-width=".8"/>
    ${microtexto(30, 28, 740, t)}${microtexto(30, 318, 740, t, "ESTE BILLETE SOLO TIENE VALOR DENTRO DEL JUEGO · ")}
    <text x="34" y="78" font-family="Oswald, sans-serif" font-weight="700" font-size="46" fill="${t}">${b.v}</text>
    <text x="456" y="74" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="700" font-size="27" letter-spacing="5" fill="${t}">BANCO DE LUMEN</text>
    <path d="M346 86H566" stroke="${t}" stroke-width="1"/>
    <text x="456" y="114" text-anchor="middle" font-family="Libre Baskerville, Georgia, serif" font-style="italic" font-size="22" fill="${t}">${b.palabra} lúmenes</text>
    <text x="456" y="142" text-anchor="middle" font-family="Libre Baskerville, Georgia, serif" font-style="italic" font-size="11.5" fill="${t}" opacity=".85">«${b.frase}»</text>
    <use href="#emblema" x="430" y="152" width="52" height="52"/>
    ${firma(352, 246, t)}${firma(470, 244, t)}
    <path d="M346 256H436M464 256H554" stroke="${t}" stroke-width=".8"/>
    <text x="391" y="270" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="${t}">Gerente</text>
    <text x="509" y="270" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="${t}">Tesorera</text>
    <text x="766" y="58" text-anchor="end" font-family="Courier Prime, Courier New, monospace" font-weight="700" font-size="17" fill="#9c1f1f">LM ${String(4521 + b.v * 13).padStart(7, "0")}</text>
    <text x="356" y="300" font-family="Courier Prime, Courier New, monospace" font-weight="700" font-size="15" fill="#9c1f1f">LM ${String(4521 + b.v * 13).padStart(7, "0")}</text>
    <text x="768" y="304" text-anchor="end" font-family="Oswald, sans-serif" font-weight="700" font-size="82" fill="${t}" stroke="#fff" stroke-width="1.5" paint-order="stroke">${b.v}</text>
  </svg>`;
}
export function reverso(b) {
  const id = "r" + b.v, t = b.tinta;
  let ciudad = "";
  const alturas = [60, 92, 70, 130, 84, 150, 110, 76, 170, 96, 124, 66, 88];
  alturas.forEach((h, i) => {
    const x = 250 + i * 40, w = 34;
    ciudad += `<rect x="${x}" y="${270 - h}" width="${w}" height="${h}" fill="${i % 2 ? b.acento : t}" fill-opacity=".22"/><rect x="${x}" y="${270 - h}" width="${w}" height="${h}" fill="url(#h-diag)" stroke="${t}" stroke-width="1.4"/>`;
    for (let y = 270 - h + 10; y < 262; y += 14) ciudad += `<path d="M${x + 6} ${y}h6M${x + 20} ${y}h6" stroke="${t}" stroke-width="2.4" opacity=".7"/>`;
  });
  return `<svg viewBox="0 0 800 340" role="img" aria-label="Reverso del billete de ${b.v} lúmenes con la ciudad" style="color:${t}">${base(b, id)}
    ${guilloche(140, 170, 7, 4, 3.2, 26, t, .22)}${guilloche(560, 120, 11, 6, 5, 22, t, .12)}
    <ellipse cx="140" cy="170" rx="72" ry="88" fill="#fff" opacity=".5"/>
    <g transform="translate(280 0) scale(-1 1)">${grabado("wr" + b.v, b.p, 76, 90, 128, 160, [t, t], .2)}</g>
    <rect x="205" y="16" width="7" height="308" fill="${t}" opacity=".32"/>
    <circle cx="600" cy="120" r="70" fill="#fff" opacity=".35"/>
    <circle cx="600" cy="120" r="70" fill="none" stroke="${t}" stroke-width="1.2" stroke-dasharray="2 4"/>
    ${ciudad}
    <path d="M236 270H784" stroke="${t}" stroke-width="2.5"/>
    ${ondas(276, 300, 6, 800, t, .4)}
    </g>
    <rect x="12" y="12" width="776" height="316" rx="10" fill="none" stroke="${t}" stroke-width="2.2"/>
    <rect x="19" y="19" width="762" height="302" rx="7" fill="none" stroke="${t}" stroke-width=".8"/>
    ${microtexto(30, 28, 740, t, "CIUDAD LUMEN · LA CIUDAD QUE SE NEGOCIA · ")}
    <text x="250" y="76" font-family="Oswald, sans-serif" font-weight="700" font-size="30" letter-spacing="6" fill="${t}">CIUDAD LUMEN</text>
    <text x="250" y="102" font-family="Libre Baskerville, Georgia, serif" font-style="italic" font-size="15" fill="${t}">${b.palabra} lúmenes · serie 2026</text>
    <text x="766" y="78" text-anchor="end" font-family="Oswald, sans-serif" font-weight="700" font-size="58" fill="none" stroke="${t}" stroke-width="2">${b.v}</text>
    <text x="40" y="312" font-family="Oswald, sans-serif" font-weight="700" font-size="40" fill="${t}">${b.v}</text>
  </svg>`;
}
function claro(hex) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] > .35;
}
function partir(txt, max) {
  const out = []; let cur = "";
  txt.split(" ").forEach(p => { if ((cur + " " + p).trim().length > max && cur) { out.push(cur); cur = p; } else cur = (cur + " " + p).trim(); });
  out.push(cur); return out;
}
const tamTitulo = (txt, max = 20, ancho = 196) => Math.min(max, ancho / (txt.length * .47)).toFixed(1);
function marcoCarta(etiqueta, color, contenido) {
  return `<svg viewBox="0 0 250 350" role="img" aria-label="${etiqueta}">
    <rect width="250" height="350" rx="12" fill="url(#papel)"/>
    ${guilloche(125, 205, 7, 4, 3.2, 12, color, .1)}
    <use href="#emblema" x="55" y="140" width="140" height="140" opacity=".05" style="color:${color}"/>
    <rect x="8" y="8" width="234" height="334" rx="5" fill="none" stroke="#222" stroke-width="1.6"/>
    <rect x="12" y="12" width="226" height="326" rx="3" fill="none" stroke="#222" stroke-width=".5"/>
    ${contenido}</svg>`;
}

export const barrios = [
  { nombre: "Puerto Viejo", color: "#b5543c", img: "puerto" },
  { nombre: "Barrio Jardín", color: "#5f9a4c", img: "jardin" },
  { nombre: "Distrito Arte", color: "#7b5ea7", img: "arte" },
  { nombre: "Mercado Mayor", color: "#e07a2f", img: "mercado" },
  { nombre: "Ciudad Universitaria", color: "#c99a1f", img: "universidad" },
  { nombre: "La Ribera", color: "#2f9c95", img: "ribera" },
  { nombre: "Centro Financiero", color: "#2f5fa7", img: "centro" },
  { nombre: "Las Colinas", color: "#9c2f45", img: "colinas" }
];
const imgCalles = ["muelle", "redes", "puerto", "guayacan", "orquidea", "jardin", "arte", "taller", "paleta", "mercado", "frutas", "granero",
  "campus", "universidad", "laboratorios", "malecon", "ribera", "sauces", "centro", "bolsa", "cristal", "colinas", "bosque", "cumbre"];
// [barrio, calle, precio, base, 1 casa, 2, 3, 4, edificio, costo casa, hipoteca] según docs/reglas.md
export const calles = [
  [0, "Calle del Muelle", 100, 8, 40, 120, 260, 330, 400, 60, 50], [0, "Callejón de las Redes", 100, 8, 40, 120, 260, 330, 400, 60, 50], [0, "Calle Faro Chico", 120, 10, 40, 125, 275, 345, 420, 60, 60],
  [1, "Calle Guayacán", 150, 12, 55, 165, 360, 450, 550, 80, 75], [1, "Pasaje Orquídea", 150, 12, 55, 165, 360, 450, 550, 80, 75], [1, "Avenida Girasol", 170, 14, 55, 170, 370, 465, 570, 80, 85],
  [2, "Calle del Mural", 200, 16, 75, 225, 490, 615, 750, 110, 100], [2, "Pasaje del Taller", 200, 16, 75, 225, 490, 615, 750, 110, 100], [2, "Avenida Paleta", 220, 18, 75, 230, 500, 630, 770, 110, 110],
  [3, "Calle de la Plaza", 250, 20, 95, 285, 620, 780, 950, 140, 125], [3, "Calle de las Frutas", 250, 20, 95, 285, 620, 780, 950, 140, 125], [3, "Avenida del Granero", 270, 22, 95, 290, 630, 795, 970, 140, 135],
  [4, "Calle del Campus", 300, 24, 110, 330, 715, 900, 1100, 160, 150], [4, "Avenida Biblioteca", 300, 24, 110, 330, 715, 900, 1100, 160, 150], [4, "Calle de los Laboratorios", 320, 26, 110, 335, 730, 920, 1120, 160, 160],
  [5, "Malecón del Río", 350, 28, 125, 375, 810, 1025, 1250, 180, 175], [5, "Calle Puente Azul", 350, 28, 125, 375, 810, 1025, 1250, 180, 175], [5, "Paseo de los Sauces", 370, 30, 125, 380, 825, 1040, 1270, 180, 185],
  [6, "Avenida de las Torres", 400, 32, 145, 435, 940, 1190, 1450, 210, 200], [6, "Calle de la Bolsa", 400, 32, 145, 435, 940, 1190, 1450, 210, 200], [6, "Plaza Cristal", 420, 34, 145, 440, 955, 1205, 1470, 210, 210],
  [7, "Mirador Alto", 450, 36, 170, 510, 1105, 1395, 1700, 250, 225], [7, "Camino del Bosque", 450, 36, 170, 510, 1105, 1395, 1700, 250, 225], [7, "Cumbre Lumen", 500, 40, 175, 525, 1140, 1435, 1750, 250, 250]
].map(([b, nombre, precio, ...r], i) => ({ barrio: barrios[b], img: imgCalles[i], nombre, precio, renta: r.slice(0, 6), casa: r[6], hipoteca: r[7], orden: i % 3 + 1, casas: [2, 0, 0, 0, 1, 0, 5, 0, 0, 0, 0, 3, 0, 0, 0, 4, 0, 0, 0, 5, 0, 0, 0, 1][i] }));

function iconoCasa(x, y, lleno, color) {
  return `<path d="M${x} ${y + 7}L${x + 8} ${y}L${x + 16} ${y + 7}V${y + 18}H${x}Z" fill="${lleno ? color : "#fffef8"}" stroke="#222" stroke-width="1.2" stroke-linejoin="round"/>
    ${lleno ? `<rect x="${x + 6}" y="${y + 11}" width="4" height="7" fill="#fff" opacity=".8"/>` : ""}`;
}
function iconoEdificio(x, y, lleno, color) {
  let s = `<rect x="${x}" y="${y - 6}" width="18" height="24" fill="${lleno ? color : "#fffef8"}" stroke="#222" stroke-width="1.2"/>`;
  if (lleno) for (let f = 0; f < 3; f++) s += `<path d="M${x + 4} ${y - 1 + f * 6}h3M${x + 11} ${y - 1 + f * 6}h3" stroke="#fff" stroke-width="2" opacity=".85"/>`;
  return s;
}
export function escritura(k) {
  const g = k.barrio, txt = claro(g.color) ? "#1c1c1c" : "#fff";
  const filas = ["Arriendo", "Con 1 casa", "Con 2 casas", "Con 3 casas", "Con 4 casas", "Con edificio"];
  const estado = estadoCasas(k.casas);
  let c = `<rect x="18" y="18" width="214" height="56" fill="${g.color}" stroke="#222" stroke-width="1.4"/>
    <text x="125" y="35" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="7.5" letter-spacing="1.4" fill="${txt}">ESCRITURA · ${g.nombre.toUpperCase()} · ${k.orden}/3</text>
    <text x="125" y="61" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="600" font-size="${tamTitulo(k.nombre)}" fill="${txt}">${k.nombre.toUpperCase()}</text>
    <rect x="18" y="80" width="214" height="70" fill="#fff"/>${foto(k.img, 18, 80, 214, 70, "xMidYMid slice")}
    <rect x="18" y="80" width="214" height="70" fill="none" stroke="#222" stroke-width="1"/>`;
  filas.forEach((f, n) => {
    const y = 166 + n * 16, actual = k.casas === n, fuerte = n === 0 || n === 5;
    if (actual) c += `<rect x="18" y="${y - 11.5}" width="214" height="15" fill="${g.color}" fill-opacity=".16"/>`;
    c += `<text x="24" y="${y}" font-family="Inter, sans-serif" font-size="10.5" font-weight="${fuerte || actual ? 700 : 400}" fill="#1c1c1c">${f}</text>
      <path d="M${fuerte ? 92 : 86} ${y - 3}H170" stroke="#222" stroke-width=".6" stroke-dasharray="1 3"/>
      <text x="226" y="${y}" text-anchor="end" font-family="Inter, sans-serif" font-size="10.5" font-weight="${fuerte || actual ? 700 : 600}" fill="#1c1c1c">${dinero(k.renta[n])}</text>`;
  });
  c += `<path d="M18 258H232" stroke="#222" stroke-width="1"/>
    <text x="125" y="272" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#1c1c1c">Cada casa ${dinero(k.casa)} · Edificio ${dinero(k.casa)} + 4 casas</text>
    <text x="125" y="285" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#1c1c1c">Compra ${dinero(k.precio)} · Hipoteca ${dinero(k.hipoteca)}</text>
    <path d="M18 294H232" stroke="#222" stroke-width=".6"/>
    <text x="24" y="314" font-family="Inter, sans-serif" font-weight="600" font-size="8.5" letter-spacing=".8" fill="#333">CONSTRUCCIONES</text>
    <text x="24" y="328" font-family="Inter, sans-serif" font-size="9.5" fill="#1c1c1c">${estado}</text>`;
  for (let n = 0; n < 4; n++) c += iconoCasa(122 + n * 21, 308, k.casas > n && k.casas < 5, g.color);
  c += iconoEdificio(208, 308, k.casas === 5, g.color);
  return marcoCarta(`Escritura de ${k.nombre}`, g.color, c);
}
export const estadoCasas = n => n === 0 ? "Sin construir" : n === 5 ? "Edificio" : `${n} ${n === 1 ? "casa" : "casas"}`;

export const estacionesMetro = ["Estación Faro", "Estación Museo", "Estación Puente", "Estación Torres"];
export function metro(nombre) {
  const color = "#2b2f36";
  let c = `<rect x="18" y="18" width="214" height="56" fill="${color}" stroke="#222" stroke-width="1.4"/>
    <text x="125" y="35" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="7.5" letter-spacing="1.4" fill="#fff">METRO DE LUMEN</text>
    <text x="125" y="61" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="600" font-size="${tamTitulo(nombre)}" fill="#fff">${nombre.toUpperCase()}</text>
    <rect x="18" y="80" width="214" height="70" fill="#fff"/>${foto("metro", 18, 80, 214, 70, "xMidYMid slice")}
    <rect x="18" y="80" width="214" height="70" fill="none" stroke="#222" stroke-width="1"/>`;
  [["Con 1 estación", 30], ["Con 2 estaciones", 60], ["Con 3 estaciones", 120], ["Con las 4", 240]].forEach(([f, v], i) => {
    const y = 172 + i * 19;
    c += `<text x="24" y="${y}" font-family="Inter, sans-serif" font-size="10.5" font-weight="${i === 3 ? 700 : 400}" fill="#1c1c1c">${f}</text>
      <path d="M110 ${y - 3}H184" stroke="#222" stroke-width=".6" stroke-dasharray="1 3"/>
      <text x="226" y="${y}" text-anchor="end" font-family="Inter, sans-serif" font-size="10.5" font-weight="700" fill="#1c1c1c">L ${v}</text>`;
  });
  c += `<path d="M18 258H232" stroke="#222"/>
    <text x="125" y="276" text-anchor="middle" font-family="Inter, sans-serif" font-size="9" fill="#1c1c1c">Compra L 250 · Hipoteca L 125</text>
    <path d="M18 294H232" stroke="#222" stroke-width=".6"/>
    <text x="125" y="320" text-anchor="middle" font-family="Inter, sans-serif" font-size="8.5" fill="#444">El arriendo sube con cada estación del mismo dueño</text>`;
  return marcoCarta(`Escritura de ${nombre}`, color, c);
}

export const colorSuerte = { sorpresa: "#d6455d", caja: "#2f9c95" };
export const nombreSuerte = { sorpresa: "Sorpresa", caja: "Caja Vecinal" };
export const textos = {
  sorpresa: [
    "Te quedaste dormido en el metro y te pasaste de parada. Avanza a la siguiente estación.", "El GPS te mandó por una trocha. Retrocede 3 casillas.",
    "Tu tía te pidió que la llevaras a mercar. Avanza a Calle de las Frutas.", "Te invitaron a almorzar en Cumbre Lumen y no supiste decir que no. Avanza a Cumbre Lumen.",
    "Amaneciste con ganas de empezar de cero. Avanza a Salida.", "Un agente de tránsito te pilló dando reversa en la glorieta. Ve directo a la Comisaría.",
    "Encontraste plata en una chaqueta que no usabas desde diciembre. Cobra L 50.", "Ganaste el karaoke del barrio con una ranchera. Cobra L 100.",
    "Parqueaste en el andén y te tomaron foto. Paga L 30.", "Te nombraron tesorero de la junta de acción comunal y te tocó invitar. Paga L 20 a cada jugador.",
    "Revisión del gas en todos tus inmuebles. Paga L 25 por casa y L 100 por edificio.", "*Carta Fianza*Sales gratis de la Comisaría. Guárdala o negóciala.",
    "Subsidio de arranque. Si tienes el patrimonio más bajo de la mesa, cobra L 200. Si no, cobra L 50.", "Hacienda Lumen revisa tus lujos. Si tienes el patrimonio más alto de la mesa, paga L 150. Si no, cobra L 25.",
    "Te regalaron la tarde libre. Avanza al Parque Central.", "Vendiste tu álbum de láminas completo. Cobra L 120."
  ],
  caja: [
    "Vendiste todas las empanadas en el bazar del colegio. Cobra L 100.", "Te llegó la cuota de administración atrasada. Paga L 80.",
    "Es tu cumpleaños y te cantaron hasta en el ascensor. Cada jugador te da L 20.", "La junta pintó las fachadas. Paga L 40 por casa y L 115 por edificio.",
    "Te ganaste la natilla en la novena de aguinaldos. Cobra L 25.", "Hacienda Lumen te devolvió plata. Cobra L 60.",
    "Mordiste un bocadillo muy duro y fuiste al odontólogo. Paga L 50.", "Fondo de solidaridad del barrio. Si tienes el patrimonio más bajo de la mesa, cobra L 150. Si no, cobra L 20.",
    "Te confundieron con otro porque tenían la misma gorra. Ve directo a la Comisaría.", "Alguien dijo que en Salida regalan tinto. Avanza a Salida.",
    "*Carta Fianza*Sales gratis de la Comisaría. Guárdala o negóciala.", "Se dañó la nevera justo antes del paseo. Paga L 75.",
    "Vendiste la bicicleta vieja por internet. Cobra L 45.", "Tu balcón ganó el premio al más florido. Cobra L 75.",
    "Pagaste el curso de inglés que juraste empezar en enero. Paga L 100.", "Organizaste la vaca para el asado. Cada jugador te da L 15 y tú pagas L 30 de carbón."
  ]
};
const limpio = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// La Carta Fianza llega como "*Carta Fianza*..." en la muestra y como "Carta Fianza. ..." desde el servidor.
const FIANZA = /^(\*Carta Fianza\*|Carta Fianza\.\s*)/;
export function suerte(tipo, texto, n) {
  const color = colorSuerte[tipo], nombre = nombreSuerte[tipo];
  const fianza = FIANZA.test(texto), cuerpo = limpio(texto.replace(FIANZA, ""));
  let c = `<rect x="18" y="18" width="214" height="40" fill="${color}" stroke="#222" stroke-width="1.4"/>
    <text x="125" y="45" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="600" font-size="20" letter-spacing="2.5" fill="#fff">${nombre.toUpperCase()}</text>
    <rect x="18" y="64" width="214" height="118" fill="#fff"/>${foto(tipo, 18, 64, 214, 118)}
    <rect x="18" y="64" width="214" height="118" fill="none" stroke="#222" stroke-width="1"/>`;
  let y = 206;
  if (fianza) { c += `<text x="125" y="${y}" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="600" font-size="17" letter-spacing="1.5" fill="${color}">CARTA FIANZA</text>`; y += 22; }
  partir(cuerpo, 30).forEach((l, i) => c += `<text x="125" y="${y + i * 17}" text-anchor="middle" font-family="Libre Baskerville, Georgia, serif" font-style="italic" font-size="11.5" fill="#1c1c1c">${l}</text>`);
  c += `<path d="M18 306H232" stroke="#222" stroke-width=".6"/>
    <text x="24" y="326" font-family="Inter, sans-serif" font-size="8.5" letter-spacing="1.2" fill="#444">CIUDAD LUMEN</text>
    <text x="226" y="326" text-anchor="end" font-family="Inter, sans-serif" font-size="8.5" fill="#444">${n}/16</text>`;
  return marcoCarta(`Carta de ${nombre} ${n}: ${cuerpo}`, color, c);
}
export function dorso(tipo) {
  const color = colorSuerte[tipo], nombre = nombreSuerte[tipo];
  const esquina = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="#fff" stroke-width="1.4" opacity=".9">
    <path d="M0 34V0H34M6 28V6H28"/><circle cx="14" cy="14" r="4" fill="#fff"/><path d="M22 14h8M14 22v8" stroke-width="1"/></g>`;
  let rombos = "";
  for (let x = 30; x <= 220; x += 10) rombos += `<path d="M${x} 24l3 3-3 3-3-3z M${x} 320l3 3-3 3-3-3z" fill="#fff" opacity=".6"/>`;
  for (let y = 40; y <= 310; y += 10) rombos += `<path d="M24 ${y}l3 3-3 3-3-3z M226 ${y}l3 3-3 3-3-3z" fill="#fff" opacity=".6"/>`;
  return `<svg viewBox="0 0 250 350" role="img" aria-label="Dorso de las cartas de ${nombre}">
    <defs><radialGradient id="d-${tipo}" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>
      <pattern id="rayas-${tipo}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#fff" stroke-width="1" opacity=".1"/></pattern>
      <clipPath id="medalla-${tipo}"><circle cx="125" cy="150" r="60"/></clipPath></defs>
    <rect width="250" height="350" rx="12" fill="${color}"/>
    <rect width="250" height="350" rx="12" fill="url(#rayas-${tipo})"/>
    <rect width="250" height="350" rx="12" fill="url(#d-${tipo})"/>
    ${guilloche(125, 150, 7, 4, 3.2, 14.5, "#fff", .45, .7)}${guilloche(125, 150, 11, 6, 5, 7.5, "#fff", .3, .6)}
    <rect x="12" y="12" width="226" height="326" rx="7" fill="none" stroke="#fff" stroke-width="2"/>
    <rect x="18" y="18" width="214" height="314" rx="5" fill="none" stroke="#fff" stroke-width=".7" opacity=".8"/>
    ${rombos}${esquina(30, 30, 1, 1)}${esquina(220, 30, -1, 1)}${esquina(30, 320, 1, -1)}${esquina(220, 320, -1, -1)}
    <circle cx="125" cy="150" r="72" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 4"/>
    <circle cx="125" cy="150" r="64" fill="#fffef8"/>
    <g clip-path="url(#medalla-${tipo})">${foto(tipo, 55, 85, 140, 130)}</g>
    <circle cx="125" cy="150" r="64" fill="none" stroke="#fff" stroke-width="5"/>
    <circle cx="125" cy="150" r="67.5" fill="none" stroke="#222" stroke-width=".8" opacity=".35"/>
    <path d="M38 236H212L202 252L212 268H38L48 252Z" fill="#fffef8" stroke="#222" stroke-width=".8"/>
    <path d="M38 236L48 252L38 268M212 236L202 252L212 268" fill="none" stroke="${color}" stroke-width="1.2"/>
    <text x="125" y="259" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="700" font-size="${tipo === "caja" ? 18 : 20}" letter-spacing="3" fill="${color}">${nombre.toUpperCase()}</text>
    <text x="125" y="292" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="8.5" letter-spacing="3" fill="#fff">CIUDAD LUMEN</text></svg>`;
}

export function ponerDefs() {
  if (document.getElementById("papel")) return;
  document.body.insertAdjacentHTML("afterbegin", `<svg class="sprite" aria-hidden="true" focusable="false" style="position:absolute;inline-size:0;block-size:0;overflow:hidden"><defs>
    <pattern id="h-diag" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="4" stroke="#000" stroke-width="1.1" opacity=".38"/></pattern>
    <pattern id="h-cruz" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path d="M0 0V4M0 0H4" stroke="#000" stroke-width=".8" opacity=".3"/></pattern>
    <pattern id="h-fino" width="3" height="3" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="3" stroke="#000" stroke-width=".6" opacity=".14"/></pattern>

    <linearGradient id="papel" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fffef8"/><stop offset="1" stop-color="#f3ecdc"/></linearGradient>
    <filter id="invertir" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="-1 0 0 0 1 0 -1 0 0 1 0 0 -1 0 1 0 0 0 1 0"/></filter>

    <symbol id="emblema" viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" stroke-width="3"/>
      <circle cx="100" cy="100" r="82" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 4"/>
      <path d="M42 140V112H56V96H66V140H74V70L86 60L98 70V140H104V102H118V82H130V140H138V110H158V140Z" fill="currentColor"/>
      <path d="M36 146H164" stroke="currentColor" stroke-width="3"/>
      <text x="100" y="168" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="600" font-size="16" letter-spacing="4" fill="currentColor">LUMEN</text>
    </symbol>
  </defs></svg>`);
}
