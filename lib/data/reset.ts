import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api";
import { enviarEmail, escapeHtml } from "@/lib/email";

// "Olvidé mi contraseña": link de un solo uso que vence en 1 hora.
// Lo puede pedir la persona (le llega por mail) o generarlo un administrador
// para mandárselo por WhatsApp (sirve aunque el mail no esté configurado).

export const RESET_HORAS = 1;

/** Genera un link nuevo para el usuario (el anterior deja de servir). */
export async function crearLinkReset(usuarioId: string, baseUrl: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await prisma.usuario.update({
    where: { id: usuarioId },
    data: { resetToken: token, resetHasta: new Date(Date.now() + RESET_HORAS * 3_600_000) },
  });
  return `${baseUrl.replace(/\/$/, "")}/restablecer?token=${token}`;
}

/** Pedido público: si el email existe y está activo, le manda el link. No revela si existe. */
export async function pedirReset(emailRaw: unknown, baseUrl: string): Promise<void> {
  const email = String(emailRaw ?? "").toLowerCase().trim();
  if (!email) return;
  const u = await prisma.usuario.findUnique({ where: { email } });
  if (!u || !u.activo) return;

  const url = await crearLinkReset(u.id, baseUrl);
  await enviarEmail({
    to: u.email,
    subject: "Poné una contraseña nueva · CMD Insight",
    html: `
      <div style="font-family:system-ui,Arial,sans-serif;font-size:15px;color:#1f2937;line-height:1.5">
        <p>Hola ${escapeHtml(u.nombre)},</p>
        <p>Pediste poner una contraseña nueva en CMD Insight. Tocá el botón (sirve por ${RESET_HORAS} hora):</p>
        <p><a href="${url}" style="display:inline-block;background:#0f2c4e;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Poner contraseña nueva</a></p>
        <p style="font-size:13px;color:#6b7280">O pegá este enlace en el navegador:<br>${url}</p>
        <p style="font-size:13px;color:#6b7280">Si no lo pediste vos, ignorá este mensaje: tu contraseña no cambia.</p>
      </div>`,
    text: `Hola ${u.nombre}, para poner una contraseña nueva en CMD Insight entrá acá (sirve por ${RESET_HORAS} hora): ${url}`,
  });
}

/** Usuario dueño de un token todavía válido (o null). */
export async function usuarioDeToken(token: string) {
  if (!token) return null;
  const u = await prisma.usuario.findUnique({ where: { resetToken: token } });
  if (!u || !u.activo || !u.resetHasta || u.resetHasta < new Date()) return null;
  return u;
}

/** Cambia la contraseña con el token y lo invalida. Devuelve el usuario (para abrir sesión). */
export async function restablecer(tokenRaw: unknown, passwordRaw: unknown) {
  const token = String(tokenRaw ?? "");
  const password = String(passwordRaw ?? "");
  if (password.length < 8) throw new ApiError(400, "La contraseña necesita al menos 8 caracteres.");
  const u = await usuarioDeToken(token);
  if (!u) throw new ApiError(400, "El link venció o ya se usó. Pedí uno nuevo.");
  return prisma.usuario.update({
    where: { id: u.id },
    data: {
      passwordHash: await bcrypt.hash(password, 10),
      resetToken: null,
      resetHasta: null,
      // Si pudo abrir el link que le llegó, el email es suyo.
      emailVerificadoEn: u.emailVerificadoEn ?? new Date(),
    },
  });
}
