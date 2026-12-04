// Frase para cada evento del servidor. Solo lee la foto: no calcula nada.
import { dinero } from "./impresos.js";
import { DATOS, nombreDe } from "./mesa.js";

// siguiente: el evento que viene después, para saber si un arriendo se pagó o quedó como deuda.
export function textoEvento(e, foto, siguiente) {
  const quien = foto?.jugadores?.[e.jugador]?.nombre ?? "Alguien";
  const casilla = DATOS[e.casilla] ? nombreDe(DATOS[e.casilla]) : "una casilla";
  const monto = dinero(e.monto ?? 0);
  switch (e.tipo) {
    case "dados": return `${quien} sacó ${e.dados[0]} y ${e.dados[1]}${e.dados[0] === e.dados[1] ? ": ¡par!" : ""}`;
    case "salida": return e.monto ? `${quien} pasó por Salida y cobró ${monto}` : `${quien} pasó por Salida; el predial se llevó todo el pago`;
    case "compra": return `${quien} compró ${casilla} por ${monto}`;
    case "sin_compra": return `${quien} no compró ${casilla}`;
    case "subasta": return `Se subasta ${casilla}`;
    case "puja": return `${quien} ofrece ${monto} por ${casilla}`;
    case "retiro": return `${quien} se retiró de la subasta`;
    case "subasta_ganada": return `${quien} ganó ${casilla} en la subasta por ${monto}`;
    case "subasta_desierta": return `Nadie ofreció: ${casilla} sigue en el banco`;
    case "arriendo": {
      const dueno = foto?.jugadores?.[e.a ?? foto?.duenos?.[e.casilla]]?.nombre;
      if (siguiente?.tipo === "deuda" && siguiente.jugador === e.jugador) return `${quien} le debe ${monto} de arriendo${dueno ? ` a ${dueno}` : ""}`;
      return `${quien} pagó ${monto} de arriendo${dueno ? ` a ${dueno}` : ""}`;
    }
    case "carta": return `${quien} sacó ${e.mazo === "caja_vecinal" ? "Caja Vecinal" : "Sorpresa"}: ${e.texto ?? ""}`;
    case "comisaria": return `${quien} fue a la Comisaría`;
    case "libre": return `${quien} salió de la Comisaría`;
    case "construccion": return `${quien} construyó en ${casilla} por ${monto}`;
    case "venta": return `${quien} vendió una construcción de ${casilla} y recibió ${monto}`;
    case "hipoteca": return `${quien} hipotecó ${casilla} y recibió ${monto}`;
    case "deshipoteca": return `${quien} recuperó ${casilla} pagando ${monto}`;
    case "pago": return `${quien} pagó ${monto}${e.a >= 0 && foto?.jugadores?.[e.a] ? ` a ${foto.jugadores[e.a].nombre}` : e.a === -1 ? " al banco" : ""}`;
    case "cobro": return `${quien} cobró ${monto}`;
    case "deuda": return `${quien} quedó debiendo ${monto}`;
    case "quiebra": return `${quien} quebró y sale de la partida`;
    case "fin": return `¡${quien} ganó la partida!`;
    case "turno": return `Turno de ${quien}`;
    default: return "";
  }
}
