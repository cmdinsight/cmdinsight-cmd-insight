import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api";
import { PERFIL_KEYS } from "@/lib/score/perfiles";

// Link de invitación de una organización (club o gimnasio).
// El club lo comparte por WhatsApp y cada deportista se crea su propia cuenta,
// en vez de que el administrador cargue mail y contraseña de cada uno.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Código corto, aleatorio y difícil de adivinar (11 caracteres, apto para URL). */
export function nuevoCodigo(): string {
  return randomBytes(8).toString("base64url");
}

/** Activa (o cambia) el link de la organización. El link anterior deja de funcionar. */
export async function generarInvitacion(orgId: string) {
  const org = await prisma.organizacion.findUnique({ where: { id: orgId } });
  if (!org) throw new ApiError(404, "Organización no encontrada.");
  if (org.tipo === "INDIVIDUAL") throw new ApiError(400, "El plan individual no usa link de invitación.");
  return prisma.organizacion.update({
    where: { id: orgId },
    data: { codigoInvitacion: nuevoCodigo() },
  });
}

export async function desactivarInvitacion(orgId: string) {
  return prisma.organizacion.update({ where: { id: orgId }, data: { codigoInvitacion: null } });
}

/** Organización + deportistas que todavía no tienen cuenta, para la pantalla /unirse. */
export async function leerInvitacion(codigo: string) {
  if (!codigo) return null;
  return prisma.organizacion.findUnique({
    where: { codigoInvitacion: codigo },
    select: {
      id: true,
      nombre: true,
      tipo: true,
      deportistas: {
        where: { activo: true, usuarioId: null },
        select: { id: true, nombre: true, dorsal: true },
        orderBy: { nombre: "asc" },
      },
    },
  });
}

export interface UnirseInput {
  codigo?: unknown;
  deportistaId?: unknown; // si se eligió de la lista del plantel
  nombre?: unknown; // si no está en la lista
  email?: unknown;
  password?: unknown;
  acepta?: unknown;
}

/**
 * Crea la cuenta DEPORTISTA dentro de la organización del código.
 * Si eligió su nombre de la lista, se vincula a ese deportista (conserva su
 * historial y ficha); si no, se crea un deportista nuevo en el plantel.
 */
export async function unirseConCodigo(i: UnirseInput) {
  const codigo = String(i.codigo ?? "").trim();
  const email = String(i.email ?? "").toLowerCase().trim();
  const password = String(i.password ?? "");
  const deportistaId = String(i.deportistaId ?? "").trim();
  const nombreNuevo = String(i.nombre ?? "").trim();

  const org = codigo
    ? await prisma.organizacion.findUnique({ where: { codigoInvitacion: codigo } })
    : null;
  if (!org) throw new ApiError(404, "El link de invitación no es válido o ya no está activo. Pedile uno nuevo a tu club.");

  if (!EMAIL_RE.test(email)) throw new ApiError(400, "El email no es válido.");
  if (password.length < 8) throw new ApiError(400, "La contraseña necesita al menos 8 caracteres.");
  if (i.acepta !== true) throw new ApiError(400, "Tenés que aceptar los Términos y la Política de Privacidad.");
  if (!deportistaId && nombreNuevo.length < 2) throw new ApiError(400, "Elegí tu nombre de la lista o escribilo.");

  if (await prisma.usuario.findUnique({ where: { email } })) {
    throw new ApiError(409, "Ya existe una cuenta con ese email. Probá acceder.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const perfilDefault = org.tipo === "GIMNASIO" && (PERFIL_KEYS as string[]).includes("FITNESS") ? "FITNESS" : "EQUIPO";

  return prisma.$transaction(async (tx) => {
    let nombre = nombreNuevo;
    if (deportistaId) {
      const d = await tx.deportista.findUnique({ where: { id: deportistaId } });
      if (!d || d.organizacionId !== org.id || !d.activo) throw new ApiError(400, "Ese deportista no está en el plantel.");
      if (d.usuarioId) throw new ApiError(409, "Ese nombre ya tiene una cuenta. Si sos vos, probá acceder.");
      nombre = d.nombre;
    }

    const usuario = await tx.usuario.create({
      data: {
        nombre,
        email,
        passwordHash,
        rol: "DEPORTISTA" as never,
        organizacionId: org.id,
        // Entra por un link que le dio su club: no se le pide verificar el email.
        emailVerificadoEn: new Date(),
      },
    });

    if (deportistaId) {
      // Solo si sigue sin cuenta: si dos personas eligen el mismo nombre a la
      // vez, la segunda recibe el aviso en vez de quedar con una cuenta sin perfil.
      const r = await tx.deportista.updateMany({
        where: { id: deportistaId, usuarioId: null },
        data: { usuarioId: usuario.id },
      });
      if (r.count === 0) throw new ApiError(409, "Ese nombre ya tiene una cuenta. Si sos vos, probá acceder.");
    } else {
      await tx.deportista.create({
        data: { nombre, organizacionId: org.id, usuarioId: usuario.id, perfil: perfilDefault as never },
      });
    }
    return usuario;
  });
}
