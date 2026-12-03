import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PLAN_LABEL, ORG_TIPO_LABEL, precioUYU } from "@/lib/planes";
import { ingresoMensual, valorBonificado } from "@/lib/ingresos";
import { trialInfo, fmtFecha } from "@/lib/trial";
import { SeedDemoButton } from "@/components/app/SeedDemoButton";

export const dynamic = "force-dynamic";

// Panel general de CMD: resumen de clientes, plata y actividad + lista de
// organizaciones con filtro por tipo y búsqueda.

const TIPOS = [
  { v: "", t: "Todas" },
  { v: "CLUB", t: "Clubes" },
  { v: "GIMNASIO", t: "Gimnasios" },
  { v: "INDIVIDUAL", t: "Individuales" },
];

function Kpi({ n, label, sub }: { n: string | number; label: string; sub?: string }) {
  return (
    <div className="card p-4">
      <div className="font-display text-2xl font-extrabold text-ink">{n}</div>
      <div className="text-xs font-semibold text-ink">{label}</div>
      {sub && <div className="mt-0.5 text-xs text-slatey">{sub}</div>}
    </div>
  );
}

export default async function CmdPage({
  searchParams,
}: {
  searchParams: { tipo?: string; q?: string };
}) {
  await requireRole("ADMIN_CMD");
  const tipo = ["CLUB", "GIMNASIO", "INDIVIDUAL"].includes(searchParams.tipo ?? "") ? searchParams.tipo! : "";
  const q = (searchParams.q ?? "").trim();

  const hace7 = new Date(Date.now() - 7 * 86_400_000);
  const hace30 = new Date(Date.now() - 30 * 86_400_000);
  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);

  const [orgs, activosRows, cobradoMes, totalDeportistas, conCuenta, mensajesSinLeer] = await Promise.all([
    prisma.organizacion.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        suscripcion: { select: { estado: true } },
        _count: { select: { deportistas: true, usuarios: true } },
      },
    }),
    // Deportistas que cargaron al menos un control en los últimos 7 días, por organización.
    prisma.$queryRaw<{ org: string; n: number }[]>`
      SELECT d."organizacionId" AS org, COUNT(DISTINCT c."deportistaId")::int AS n
      FROM "ControlDiario" c JOIN "Deportista" d ON d.id = c."deportistaId"
      WHERE c."fecha" >= ${hace7}
      GROUP BY d."organizacionId"`,
    prisma.pago.aggregate({ _sum: { monto: true }, where: { pagado: true, fecha: { gte: inicioMes } } }),
    prisma.deportista.count({ where: { activo: true } }),
    prisma.deportista.count({ where: { activo: true, usuarioId: { not: null } } }),
    prisma.contactoMensaje.count({ where: { leido: false } }),
  ]);

  const activosPorOrg = new Map(activosRows.map((r) => [r.org, Number(r.n)]));
  const activos7 = activosRows.reduce((t, r) => t + Number(r.n), 0);

  const porTipo = (t: string) => orgs.filter((o) => o.tipo === t);
  const ingreso = orgs.reduce((t, o) => t + ingresoMensual(o), 0);
  const bonificado = orgs.reduce((t, o) => t + valorBonificado(o), 0);
  const pagan = orgs.filter((o) => ingresoMensual(o) > 0).length;
  const nuevas30 = orgs.filter((o) => o.createdAt >= hace30).length;
  const porVencer = orgs
    .map((o) => ({ o, t: trialInfo(o) }))
    .filter(({ t }) => t.estado === "por_vencer" || t.estado === "vencido")
    .slice(0, 8);

  const lista = orgs
    .filter((o) => !tipo || o.tipo === tipo)
    .filter((o) => !q || o.nombre.toLowerCase().includes(q.toLowerCase()));

  const filtroHref = (t: string) => {
    const p = new URLSearchParams();
    if (t) p.set("tipo", t);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/app/cmd?${s}` : "/app/cmd";
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow">Panel de CMD</div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Resumen</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/cmd/usuarios" className="btn btn-ghost">Buscar usuario</Link>
          <Link href="/app/cmd/nueva" className="btn btn-primary">Nuevo cliente</Link>
        </div>
      </div>

      {/* Clientes */}
      <section>
        <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-slatey">Clientes</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Kpi n={orgs.length} label="Clientes en total" sub={`${nuevas30} nuevos en 30 días`} />
          <Kpi n={porTipo("CLUB").length} label="Clubes" sub={`${porTipo("CLUB").filter((o) => o.cmdCubierta).length} con CMD en cancha`} />
          <Kpi n={porTipo("GIMNASIO").length} label="Gimnasios" />
          <Kpi n={porTipo("INDIVIDUAL").length} label="Individuales" sub={`${porTipo("INDIVIDUAL").filter((o) => o.plan === "TRIAL").length} en prueba`} />
        </div>
      </section>

      {/* Plata */}
      <section>
        <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-slatey">Economía</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Kpi n={precioUYU(ingreso)} label="Ingreso mensual estimado" sub={`${pagan} clientes que pagan`} />
          <Kpi n={precioUYU(cobradoMes._sum.monto ?? 0)} label="Cobrado este mes" sub="Plan Individual por dLocal" />
          <Kpi n={precioUYU(bonificado)} label="Bonificado por mes" sub="Cortesías e incluidos, a precio de lista" />
          <Kpi n={precioUYU(ingreso * 12)} label="Proyección anual" sub="Si se mantiene el mes" />
        </div>
        <p className="mt-2 text-xs text-slatey">
          El ingreso estimado sale del plan de cada cliente (o del precio acordado que cargues en su
          ficha). Detalle de cobros reales en <Link href="/app/cmd/cobros" className="underline">Cobros</Link>.
        </p>
      </section>

      {/* Uso */}
      <section>
        <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-slatey">Uso</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Kpi n={totalDeportistas} label="Deportistas activos" />
          <Kpi n={conCuenta} label="Con cuenta propia" sub="Pueden cargar sus controles" />
          <Kpi n={activos7} label="Cargaron en 7 días" sub={totalDeportistas ? `${Math.round((activos7 / totalDeportistas) * 100)}% del total` : undefined} />
          <Link href="/app/cmd/mensajes" className="card p-4 hover:shadow-pop">
            <div className="font-display text-2xl font-extrabold text-ink">{mensajesSinLeer}</div>
            <div className="text-xs font-semibold text-ink">Mensajes sin leer</div>
            <div className="mt-0.5 text-xs text-slatey">Formulario de contacto</div>
          </Link>
        </div>
      </section>

      {porVencer.length > 0 && (
        <section className="card p-5">
          <div className="font-display text-sm font-bold text-ink">Pruebas por vencer o vencidas</div>
          <ul className="mt-2 divide-y divide-line text-sm">
            {porVencer.map(({ o, t }) => (
              <li key={o.id} className="flex items-center justify-between py-2">
                <Link href={`/app/cmd/${o.id}`} className="font-medium text-ink hover:underline">{o.nombre}</Link>
                <span className={t.estado === "vencido" ? "text-[#b91c1c]" : "text-slatey"}>
                  {t.estado === "vencido" ? "Venció" : "Vence"} el {t.venceEl ? fmtFecha(t.venceEl) : "—"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Lista */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1">
            {TIPOS.map((t) => (
              <Link
                key={t.v}
                href={filtroHref(t.v)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                  tipo === t.v ? "bg-navy text-white" : "text-slatey hover:bg-mist"
                }`}
              >
                {t.t}
              </Link>
            ))}
          </div>
          <form action="/app/cmd" className="flex gap-2">
            {tipo && <input type="hidden" name="tipo" value={tipo} />}
            <input name="q" defaultValue={q} placeholder="Buscar por nombre" className="input max-w-[220px]" />
            <button className="btn btn-ghost">Buscar</button>
          </form>
        </div>

        {lista.length === 0 ? (
          <div className="card mt-4 p-8 text-sm text-slatey">
            {orgs.length === 0
              ? "Todavía no hay clientes. Creá uno, o cargá los datos de demostración."
              : "No hay clientes con ese filtro."}
          </div>
        ) : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-slatey">
                  <th className="px-4 py-2.5">Cliente</th>
                  <th className="px-4 py-2.5">Tipo</th>
                  <th className="px-4 py-2.5">Plan</th>
                  <th className="px-4 py-2.5 text-right">$ / mes</th>
                  <th className="px-4 py-2.5 text-right">Deportistas</th>
                  <th className="px-4 py-2.5 text-right">Cargaron 7 d</th>
                  <th className="px-4 py-2.5">Alta</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-0 hover:bg-mist">
                    <td className="px-4 py-3">
                      <Link href={`/app/cmd/${o.id}`} className="font-semibold text-ink hover:underline">
                        {o.nombre}
                      </Link>
                      {o.cmdCubierta && <span className="ml-2 text-xs text-teal-deep">CMD en cancha</span>}
                    </td>
                    <td className="px-4 py-3 text-slatey">{ORG_TIPO_LABEL[o.tipo] ?? o.tipo}</td>
                    <td className="px-4 py-3 text-slatey">{PLAN_LABEL[o.plan] ?? o.plan}</td>
                    <td className="px-4 py-3 text-right text-ink">{precioUYU(ingresoMensual(o))}</td>
                    <td className="px-4 py-3 text-right text-slatey">{o._count.deportistas}</td>
                    <td className="px-4 py-3 text-right text-slatey">{activosPorOrg.get(o.id) ?? 0}</td>
                    <td className="px-4 py-3 text-slatey">{o.createdAt.toLocaleDateString("es-UY")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div>
        <SeedDemoButton />
      </div>
    </div>
  );
}
