import type { NextRequest } from "next/server";
import { requireApi, json, handler } from "@/lib/api";
import { resolveOrgId } from "@/lib/data/org";
import { generarInvitacion, desactivarInvitacion } from "@/lib/data/invitacion";

export const runtime = "nodejs";

// Activar / cambiar (accion "generar") o apagar (accion "desactivar") el link
// de invitación de la organización. Lo puede hacer el admin del club o CMD.
export const POST = handler(async (req: NextRequest) => {
  const s = await requireApi("ADMIN_ORG", "ADMIN_CMD");
  const b = await req.json().catch(() => ({}));
  const orgId = resolveOrgId(s, b.organizacionId);
  const org = b.accion === "desactivar" ? await desactivarInvitacion(orgId) : await generarInvitacion(orgId);
  return json({ ok: true, codigo: org.codigoInvitacion });
});
