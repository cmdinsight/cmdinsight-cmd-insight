import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROL_LABEL, type Rol } from "@/lib/roles";
import { ORG_TIPO_LABEL, PLAN_LABEL, precioUYU } from "@/lib/planes";
import { ingresoMensual } from "@/lib/ingresos";
import { OrgEditor } from "@/components/app/OrgEditor";
import { InvitacionCard } from "@/components/app/InvitacionCard";
import { UsuarioForm } from "@/components/app/UsuarioForm";
import { UsuarioAcciones } from "@/components/app/UsuarioAcciones";

export const dynamic = "force-dynamic";

// Ficha de un cliente para el Admin CMD: plan y precio, accesos (usuarios y
// link de invitación) y plantel.
export default async function OrgDetailPage({ params }: { params: { id: string } }) {
  const s = await requireRole("ADMIN_CMD");

  const org = await prisma.organizacion.findUnique({
    where: { id: params.id },
    include: {
      usuarios: {
        select: { id: true, nombre: true, email: true, rol: true, activo: true },
        orderBy: [{ rol: "desc" }, { nombre: "asc" }],
      },
      suscripcion: { select: { estado: true, pagaHasta: true } },
      _count: { select: { deportistas: true } },
    },
  });
  if (!org) notFound();

  const deportistasSinUsuario = await prisma.deportista.findMany({
    where: { organizacionId: org.id, activo: true, usuarioId: null },
    select: { id: true, nombre: true },
    orderBy: { nombre: "asc" },
  });

  const roles: Rol[] = ["ADMIN_ORG", "ENTRENADOR", "MEDICO", "DEPORTISTA"];

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/app/cmd" className="text-sm text-slatey hover:underline">← Resumen</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">{org.nombre}</h1>
          <p className="text-sm text-slatey">
            {ORG_TIPO_LABEL[org.tipo] ?? org.tipo} · {PLAN_LABEL[org.plan] ?? org.plan} ·{" "}
            <b className="text-ink">{precioUYU(ingresoMensual(org))} / mes</b> · cliente desde el{" "}
            {org.createdAt.toLocaleDateString("es-UY")}
          </p>
        </div>
        <Link href={`/app/plantel?org=${org.id}`} className="btn btn-ghost">Ver plantel ({org._count.deportistas})</Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-slatey">Plan y precio</h2>
          <OrgEditor
            org={{
              id: org.id,
              nombre: org.nombre,
              tipo: org.tipo,
              plan: org.plan,
              cmdCubierta: org.cmdCubierta,
              trialHasta: org.trialHasta ? org.trialHasta.toISOString() : null,
              notas: org.notas,
              precioMensual: org.precioMensual,
            }}
          />
          {org.suscripcion && (
            <p className="mt-3 text-xs text-slatey">
              Suscripción dLocal: <b>{org.suscripcion.estado}</b>
              {org.suscripcion.pagaHasta ? ` · pago hasta ${org.suscripcion.pagaHasta.toLocaleDateString("es-UY")}` : ""}.
              Detalle en <Link href="/app/cmd/cobros" className="underline">Cobros</Link>.
            </p>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-slatey">
              Accesos ({org.usuarios.length})
            </h2>
            <div className="card divide-y divide-line">
              {org.usuarios.map((u) => (
                <div key={u.id} className={`flex flex-wrap items-start justify-between gap-2 p-3 text-sm ${u.activo ? "" : "opacity-60"}`}>
                  <div>
                    <div className="font-medium text-ink">{u.nombre}</div>
                    <div className="text-xs text-slatey">
                      {u.email} · {ROL_LABEL[u.rol as Rol] ?? u.rol}
                      {!u.activo && " · dado de baja"}
                    </div>
                  </div>
                  <UsuarioAcciones id={u.id} activo={u.activo} esYo={u.id === s.sub} nombre={u.nombre} />
                </div>
              ))}
              {org.usuarios.length === 0 && <div className="p-3 text-sm text-slatey">Sin usuarios.</div>}
            </div>
          </div>

          {org.tipo !== "INDIVIDUAL" && (
            <InvitacionCard codigo={org.codigoInvitacion} orgId={org.id} orgNombre={org.nombre} />
          )}
        </div>
      </div>

      <h2 className="mb-3 mt-8 font-display text-sm font-bold uppercase tracking-wide text-slatey">Dar un acceso nuevo</h2>
      <UsuarioForm
        orgId={org.id}
        roles={roles.map((r) => ({ value: r, label: ROL_LABEL[r] }))}
        deportistasSinUsuario={deportistasSinUsuario}
      />
    </div>
  );
}
