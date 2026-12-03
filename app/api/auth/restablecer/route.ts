import type { NextRequest } from "next/server";
import { signSession, COOKIE_NAME } from "@/lib/session";
import type { Rol } from "@/lib/roles";
import { json, handler } from "@/lib/api";
import { restablecer } from "@/lib/data/reset";

export const runtime = "nodejs";

// Pone la contraseña nueva con el link y deja la sesión abierta.
export const POST = handler(async (req: NextRequest) => {
  const body = await req.json().catch(() => ({}));
  const u = await restablecer(body?.token, body?.password);

  const token = await signSession({
    sub: u.id,
    email: u.email,
    nombre: u.nombre,
    rol: u.rol as Rol,
    orgId: u.organizacionId,
  });
  const res = json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
});
