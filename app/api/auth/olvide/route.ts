import type { NextRequest } from "next/server";
import { json, handler } from "@/lib/api";
import { pedirReset } from "@/lib/data/reset";

export const runtime = "nodejs";

// Pedido de "olvidé mi contraseña". Siempre responde lo mismo, exista o no el
// email, para no revelar quién tiene cuenta.
export const POST = handler(async (req: NextRequest) => {
  const body = await req.json().catch(() => ({}));
  try {
    await pedirReset(body?.email, req.nextUrl.origin);
  } catch (e) {
    console.error("[olvide] no se pudo procesar:", e);
  }
  return json({ ok: true });
});
