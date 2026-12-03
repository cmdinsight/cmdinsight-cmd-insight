import type { NextRequest } from "next/server";
import { signSession, COOKIE_NAME } from "@/lib/session";
import { json, handler, ApiError } from "@/lib/api";
import { unirseConCodigo } from "@/lib/data/invitacion";

export const runtime = "nodejs";

// Alta pública de un deportista con el link de invitación de su club.
// Crea la cuenta dentro de la organización del código y abre sesión.
export const POST = handler(async (req: NextRequest) => {
  const body = await req.json().catch(() => ({}));

  // Honeypot: si el campo oculto viene lleno, es un bot.
  if (typeof body?.website === "string" && body.website.trim() !== "") {
    throw new ApiError(400, "Solicitud inválida.");
  }

  const usuario = await unirseConCodigo(body);

  const token = await signSession({
    sub: usuario.id,
    email: usuario.email,
    nombre: usuario.nombre,
    rol: "DEPORTISTA",
    orgId: usuario.organizacionId,
  });

  const res = json({ ok: true }, 201);
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
});
