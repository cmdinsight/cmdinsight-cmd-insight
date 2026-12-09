// Fechas "del día" en la hora de Uruguay.
//
// `new Date().toISOString().slice(0, 10)` da la fecha en UTC: en Uruguay
// (UTC−3), un control cargado después de las 21 h quedaba guardado con la
// fecha del día siguiente, y el control de ese día siguiente lo pisaba.

export const ZONA_HORARIA = "America/Montevideo";

/** Fecha (AAAA-MM-DD) de hoy en la hora de Uruguay. Sirve en servidor y navegador. */
export function hoyISO(fecha: Date = new Date()): string {
  // en-CA formatea como AAAA-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(fecha);
}

/** Fecha (AAAA-MM-DD) de hoy según el reloj del dispositivo (para formularios). */
export function hoyLocalISO(fecha: Date = new Date()): string {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Suma días a una fecha AAAA-MM-DD. */
export function sumarDias(iso: string, dias: number): string {
  return new Date(Date.parse(iso + "T00:00:00Z") + dias * 86_400_000).toISOString().slice(0, 10);
}

/** Lunes de la semana de una fecha AAAA-MM-DD. */
export function lunesDe(iso: string): string {
  const dow = new Date(iso + "T00:00:00Z").getUTCDay(); // 0 = domingo
  return sumarDias(iso, -((dow + 6) % 7));
}

/** "25/08" o "25/08/2026" a partir de AAAA-MM-DD. */
export function fechaCorta(iso: string, conAnio = false): string {
  const [y, m, d] = iso.split("-");
  return conAnio ? `${d}/${m}/${y}` : `${d}/${m}`;
}
