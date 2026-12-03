// Cuánto aporta por mes cada organización (función pura, para el panel de CMD).
// Es una ESTIMACIÓN a partir del plan; lo cobrado de verdad (dLocal) está en Cobros.

import { PRECIO_MENSUAL_UYU } from "./planes";

export interface OrgIngreso {
  plan: string;
  cmdCubierta?: boolean | null;
  precioMensual?: number | null;
  suscripcion?: { estado: string } | null;
}

/** Pesos por mes que paga (o se estima que paga) la organización. */
export function ingresoMensual(o: OrgIngreso): number {
  if (o.plan === "TRIAL" || o.plan === "CORTESIA_CMD") return 0;
  // Precio acordado a mano: manda sobre el de lista.
  if (o.precioMensual != null) return Math.max(0, o.precioMensual);
  switch (o.plan) {
    case "CLUB_MENSUAL":
      // Incluido sin costo si CMD le cubre los entrenamientos.
      return o.cmdCubierta ? 0 : PRECIO_MENSUAL_UYU.CLUB_MENSUAL;
    case "GIMNASIO":
      return PRECIO_MENSUAL_UYU.GIMNASIO;
    case "INDIVIDUAL":
      // Con suscripción de dLocal: solo si está al día. Asignado a mano: precio de lista.
      if (o.suscripcion) return o.suscripcion.estado === "ACTIVA" ? PRECIO_MENSUAL_UYU.INDIVIDUAL : 0;
      return PRECIO_MENSUAL_UYU.INDIVIDUAL;
    default:
      return 0;
  }
}

/** Lo que valdría a precio de lista lo que CMD regala (cortesías y planes incluidos). */
export function valorBonificado(o: OrgIngreso & { tipo: string }): number {
  const lista =
    o.tipo === "CLUB" ? PRECIO_MENSUAL_UYU.CLUB_MENSUAL : o.tipo === "GIMNASIO" ? PRECIO_MENSUAL_UYU.GIMNASIO : 0;
  if (o.plan === "CORTESIA_CMD") return lista;
  if (o.plan === "CLUB_MENSUAL" && o.cmdCubierta && o.precioMensual == null) return lista;
  return 0;
}
