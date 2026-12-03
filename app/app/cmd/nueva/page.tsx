import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { OrgForm } from "@/components/app/OrgForm";

export const dynamic = "force-dynamic";

export default async function NuevaOrgPage() {
  await requireRole("ADMIN_CMD");
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/app/cmd" className="text-sm text-slatey hover:underline">← Resumen</Link>
      <h1 className="mt-3 font-display text-2xl font-extrabold text-ink">Nuevo cliente</h1>
      <p className="mt-1 text-sm text-slatey">
        Club, gimnasio o deportista individual. Se crea con su primer usuario administrador, que ya puede entrar con ese email y contraseña.
      </p>
      <div className="mt-6">
        <OrgForm />
      </div>
    </div>
  );
}
