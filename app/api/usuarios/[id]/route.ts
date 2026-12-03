import type { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireApi, json, handler, ApiError } from "@/lib/api";
import { crearLinkReset } from "@/lib/data/reset";

export const runtime = "nodejs";

const ROLES_ORG = ["DEPORTISTA", "ENTRENADOR", "MEDICO", "ADMIN_ORG"];

// Gestión de un usuario: nueva contraseña, dar de baja / reactivar, cambiar rol.
// Admin CMD: cualquier usuario. Admin del club: solo los de su organización
// (y no puede tocar a otros administradores).
export const PATCH = handler(async (req: NextRequest, ctx: { params: { id: string } }) => {
  const s = await requireApi("ADMIN_ORG", "ADMIN_CMD");
  const b = await req.json().catch(() => ({}));

  const u = await prisma.usuario.findUnique({ where: { id: ctx.params.id } });
  if (!u) throw new ApiError(404, "Usuario no encontrado.");
  if (s.rol !== "ADMIN_CMD") {
    if (u.organizacionId !== s.orgId) throw new ApiError(403, "Sin permiso sobre ese usuario.");
    if (u.rol === "ADMIN_CMD" || (u.rol === "ADMIN_ORG" && u.id !== s.sub)) {
      throw new ApiError(403, "No podés modificar a otro administrador.");
    }
  }

  // Link de un solo uso para que la persona ponga su contraseña (se manda por WhatsApp).
  if (b.generarLink) {
    if (!u.activo) throw new ApiError(400, "El usuario está dado de baja.");
    const url = await crearLinkReset(u.id, req.nextUrl.origin);
    return json({ ok: true, url });
  }

  const data: Record<string, unknown> = {};

  if (b.password !== undefined) {
    const pw = String(b.password ?? "");
    if (pw.length < 8) throw new ApiError(400, "La contraseña necesita al menos 8 caracteres.");
    data.passwordHash = await bcrypt.hash(pw, 10);
  }

  if (b.activo !== undefined) {
    if (u.id === s.sub && !b.activo) throw new ApiError(400, "No podés darte de baja a vos mismo.");
    data.activo = !!b.activo;
  }

  if (b.rol !== undefined) {
    if (s.rol !== "ADMIN_CMD") throw new ApiError(403, "Solo CMD puede cambiar roles.");
    if (!ROLES_ORG.includes(String(b.rol))) throw new ApiError(400, "Rol inválido.");
    if (u.rol === "ADMIN_CMD") throw new ApiError(400, "No se cambia el rol de un Admin CMD desde acá.");
    data.rol = b.rol;
  }

  if (Object.keys(data).length === 0) throw new ApiError(400, "Nada para cambiar.");
  await prisma.usuario.update({ where: { id: u.id }, data });
  return json({ ok: true });
});
