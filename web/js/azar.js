// Dado justo: azar criptográfico y se descartan los valores que darían sesgo.
export function dado() {
  const b = new Uint8Array(1);
  do crypto.getRandomValues(b); while (b[0] >= 252);
  return (b[0] % 6) + 1;
}
