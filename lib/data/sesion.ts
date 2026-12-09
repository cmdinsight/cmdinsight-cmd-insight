import { prisma } from "@/lib/prisma";
import type { SessionPayload } from "@/lib/session";
import type { Rol } from "@/lib/roles";

/**
 * La cookie de sesión dura 30 días y guarda rol y organización. Sin esta
 * verificación, a un usuario dado de baja o con el rol cambiado le seguía
 * funcionando la sesión vieja (con los permisos viejos) hasta que vencía.
 *
 * Devuelve la sesión con los datos actuales de la base, o null si el usuario
 * ya no existe o está dado de baja.
 */
export async function sesionVigente(s: SessionPayload | null): Promise<SessionPayload | null> {
  if (!s?.sub) return null;
  const u = await prisma.usuario.findUnique({
    where: { id: s.sub },
    select: { id: true, email: true, nombre: true, rol: true, activo: true, organizacionId: true },
  });
  if (!u || !u.activo) return null;
  return {
    sub: u.id,
    email: u.email,
    nombre: u.nombre,
    rol: u.rol as Rol,
    orgId: u.organizacionId,
  };
}
