import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listRosterWithRisk } from "@/lib/data/deportistas";
import { TeamDashboard } from "@/components/roster/TeamDashboard";
import { teamWeeklyLoad, emergentes } from "@/lib/roster";
import { hoyISO, fechaCorta } from "@/lib/fechas";

export const dynamic = "force-dynamic";

export default async function PlantelPage({
  searchParams,
}: {
  searchParams: { org?: string; grupo?: string };
}) {
  const session = await requireRole("ENTRENADOR", "MEDICO", "ADMIN_ORG", "ADMIN_CMD");

  const orgId = session.rol === "ADMIN_CMD" ? searchParams.org ?? null : session.orgId;

  if (!orgId) {
    const orgs = await prisma.organizacion.findMany({ orderBy: { nombre: "asc" } });
    return (
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink">Plantel</h1>
        <p className="mt-2 text-sm text-slatey">Elegí una organización para ver su plantel.</p>
        <ul className="mt-4 grid gap-2">
          {orgs.map((o) => (
            <li key={o.id}>
              <Link href={`/app/plantel?org=${o.id}`} className="card block p-4 hover:shadow-pop">
                <span className="font-semibold text-ink">{o.nombre}</span>
                <span className="ml-2 text-xs text-slatey">{o.tipo}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const org = await prisma.organizacion.findUnique({ where: { id: orgId } });
  const roster = await listRosterWithRisk(orgId, searchParams.grupo ?? null);
  // El tablero es "de hoy": antes tomaba la fecha del último control cargado
  // por cualquiera, y un plantel que dejó de cargar se veía como si estuviera al día.
  const hoy = hoyISO();

  return (
    <TeamDashboard
      title={org?.nombre ?? "Plantel"}
      asOfLabel={`Estado al ${fechaCorta(hoy, true)}`}
      linkBase="/app/plantel"
      players={roster}
      hoy={hoy}
      weeklyLoad={teamWeeklyLoad(roster, hoy)}
      emergentes={emergentes(roster, hoy)}
    />
  );
}
