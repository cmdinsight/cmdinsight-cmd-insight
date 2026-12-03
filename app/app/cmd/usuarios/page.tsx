import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROL_LABEL, type Rol } from "@/lib/roles";
import { UsuarioAcciones } from "@/components/app/UsuarioAcciones";

export const dynamic = "force-dynamic";

// Buscador de usuarios de todas las organizaciones (para dar o recuperar accesos).
export default async function CmdUsuariosPage({ searchParams }: { searchParams: { q?: string } }) {
  const s = await requireRole("ADMIN_CMD");
  const q = (searchParams.q ?? "").trim();

  const usuarios = await prisma.usuario.findMany({
    where: q
      ? {
          OR: [
            { email: { contains: q, mode: "insensitive" } },
            { nombre: { contains: q, mode: "insensitive" } },
            { organizacion: { nombre: { contains: q, mode: "insensitive" } } },
          ],
        }
      : undefined,
    include: { organizacion: { select: { id: true, nombre: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/app/cmd" className="text-sm text-slatey hover:underline">← Resumen</Link>
      <h1 className="mt-3 font-display text-2xl font-extrabold text-ink">Usuarios</h1>
      <p className="mt-1 text-sm text-slatey">
        Buscá por nombre, email o cliente. Para crear usuarios nuevos, entrá a la ficha del cliente.
      </p>

      <form action="/app/cmd/usuarios" className="mt-4 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Nombre, email o cliente" className="input max-w-sm" />
        <button className="btn btn-primary">Buscar</button>
      </form>

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wide text-slatey">
              <th className="px-4 py-2.5">Usuario</th>
              <th className="px-4 py-2.5">Cliente</th>
              <th className="px-4 py-2.5">Rol</th>
              <th className="px-4 py-2.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id} className={`border-b border-line last:border-0 ${u.activo ? "" : "opacity-60"}`}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-ink">{u.nombre}</div>
                  <div className="text-xs text-slatey">{u.email}{!u.activo && " · dado de baja"}</div>
                </td>
                <td className="px-4 py-3">
                  {u.organizacion ? (
                    <Link href={`/app/cmd/${u.organizacion.id}`} className="text-ink hover:underline">
                      {u.organizacion.nombre}
                    </Link>
                  ) : (
                    <span className="text-slatey">CMD</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slatey">{ROL_LABEL[u.rol as Rol] ?? u.rol}</td>
                <td className="px-4 py-3">
                  <UsuarioAcciones id={u.id} activo={u.activo} esYo={u.id === s.sub} nombre={u.nombre} />
                </td>
              </tr>
            ))}
            {usuarios.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-slatey">No hay usuarios con esa búsqueda.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
