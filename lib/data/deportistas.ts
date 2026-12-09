import { prisma } from "@/lib/prisma";
import { computeRisk, type RiskResult } from "@/lib/score/engine";
import { analyzeTrend, type TrendAnalysis } from "@/lib/score/trend";
import type {
  DailyLog,
  PerfilDeportista,
  SpecialEvent,
  WeeklyLog,
  SpecialEventType,
  TipoDolor,
} from "@/lib/score/types";
import { zonaToLabel } from "./zonas";
import { hoyISO, sumarDias } from "@/lib/fechas";
import type {
  ControlDiario,
  ControlSemanal,
  EventoEspecial,
} from "@prisma/client";

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function mapControl(c: ControlDiario): DailyLog {
  return {
    date: isoDate(c.fecha),
    rpe: c.rpe,
    minutes: c.minutos,
    dolor: c.dolor,
    zona: zonaToLabel(c.zona),
    fatiga: c.fatiga,
    sueno: c.sueno,
    estres: c.estres,
    km: c.km ?? undefined,
    tipoDolor: c.tipoDolor ? (c.tipoDolor.toLowerCase() as TipoDolor) : undefined,
    entrenoAlFallo: c.entrenoAlFallo ?? undefined,
  };
}

export function mapEvento(e: EventoEspecial): SpecialEvent {
  return {
    date: isoDate(e.fecha),
    tipos: e.tipos as SpecialEventType[],
    comentario: e.comentario ?? undefined,
  };
}

export function mapSemanal(w: ControlSemanal): WeeklyLog {
  return {
    weekStart: isoDate(w.semanaInicio),
    dolorPersistente: w.dolorPersistente,
    dolorLimitoRendimiento: w.dolorLimitoRendimiento,
    piernasPesadas: w.piernasPesadas,
    horasSueno: w.horasSueno,
    entrenoConDolor: w.entrenoConDolor,
  };
}

/**
 * Fecha de corte del score: el último control diario o el último evento, lo
 * que sea más reciente (sin pasar de hoy). Antes era solo el último control:
 * si el médico registraba una lesión de un deportista que no venía cargando
 * controles, el evento quedaba "en el futuro" y no sumaba al riesgo.
 */
function fechaDeCorte(dailyLogs: DailyLog[], events: SpecialEvent[]): string | undefined {
  const tope = sumarDias(hoyISO(), 1);
  let max = "";
  for (const l of dailyLogs) if (l.date <= tope && l.date > max) max = l.date;
  for (const e of events) if (e.date <= tope && e.date > max) max = e.date;
  return max || undefined;
}

/** Último control diario (AAAA-MM-DD) o null. */
function ultimoControl(dailyLogs: DailyLog[]): string | null {
  let max = "";
  for (const l of dailyLogs) if (l.date > max) max = l.date;
  return max || null;
}

/**
 * Controles que necesita el tablero del plantel por deportista: el score mira
 * hasta 35 días hacia atrás (ACWR de 28 días + comparación con hace 7) y hay
 * como mucho un control por día. Se toman los últimos, no "desde hoy", para que
 * el score de alguien que dejó de cargar no cambie.
 */
const CONTROLES_PLANTEL = 60;
const EVENTOS_PLANTEL = 30;

export interface DeportistaConRiesgo {
  id: string;
  nombre: string;
  posicion: string | null;
  dorsal: number | null;
  grupo: string | null;
  perfil: PerfilDeportista;
  dailyLogs: DailyLog[];
  events: SpecialEvent[];
  risk: RiskResult;
  trend: TrendAnalysis;
  /** Fecha del último control diario (null si nunca cargó). */
  ultimoControl: string | null;
}

/** Plantel de una organización con el score de cada deportista. */
export async function listRosterWithRisk(
  organizacionId: string,
  grupoId?: string | null,
): Promise<DeportistaConRiesgo[]> {
  // Solo la historia que hace falta: antes se traían todos los controles de
  // todos los deportistas desde el primer día (se iba a poner lento).
  const deportistas = await prisma.deportista.findMany({
    where: {
      organizacionId,
      activo: true,
      ...(grupoId ? { grupoId } : {}),
    },
    include: {
      grupo: true,
      controles: { orderBy: { fecha: "desc" }, take: CONTROLES_PLANTEL },
      eventos: { orderBy: { fecha: "desc" }, take: EVENTOS_PLANTEL },
      semanales: { orderBy: { semanaInicio: "desc" }, take: 1 },
    },
    orderBy: { nombre: "asc" },
  });

  return deportistas.map((d) => {
    const dailyLogs = [...d.controles].reverse().map(mapControl);
    const events = d.eventos.map(mapEvento);
    const weekly = d.semanales[0] ? mapSemanal(d.semanales[0]) : null;
    const perfil = d.perfil as PerfilDeportista;
    return {
      id: d.id,
      nombre: d.nombre,
      posicion: d.posicion,
      dorsal: d.dorsal,
      grupo: d.grupo?.nombre ?? null,
      perfil,
      dailyLogs,
      events,
      risk: computeRisk({ dailyLogs, events, weekly, perfil, asOf: fechaDeCorte(dailyLogs, events) }),
      trend: analyzeTrend(dailyLogs, events, undefined, perfil),
      ultimoControl: ultimoControl(dailyLogs),
    };
  });
}

export type DeportistaFull = NonNullable<Awaited<ReturnType<typeof getDeportistaFull>>>;

export async function getDeportistaFull(id: string) {
  const d = await prisma.deportista.findUnique({
    where: { id },
    include: {
      organizacion: true,
      grupo: true,
      usuario: true,
      fichaMedica: true,
      controles: { orderBy: { fecha: "asc" } },
      eventos: { orderBy: { fecha: "desc" } },
      semanales: { orderBy: { semanaInicio: "desc" } },
    },
  });
  if (!d) return null;

  const dailyLogs = d.controles.map(mapControl);
  const events = d.eventos.map(mapEvento);
  const weekly = d.semanales[0] ? mapSemanal(d.semanales[0]) : null;
  const perfil = d.perfil as PerfilDeportista;

  return {
    ...d,
    dailyLogs,
    events,
    weekly,
    perfil,
    risk: computeRisk({ dailyLogs, events, weekly, perfil, asOf: fechaDeCorte(dailyLogs, events) }),
    trend: analyzeTrend(dailyLogs, events, undefined, perfil),
    ultimoControl: ultimoControl(dailyLogs),
  };
}

/** Deportista vinculado al usuario logueado (rol DEPORTISTA). */
export async function getMiDeportista(usuarioId: string) {
  const d = await prisma.deportista.findFirst({ where: { usuarioId } });
  if (!d) return null;
  return getDeportistaFull(d.id);
}

/** Solo el perfil del deportista del usuario logueado (para renderizar el formulario). */
export async function getMiPerfil(usuarioId: string): Promise<PerfilDeportista | null> {
  const d = await prisma.deportista.findFirst({
    where: { usuarioId },
    select: { perfil: true },
  });
  return (d?.perfil as PerfilDeportista) ?? null;
}
