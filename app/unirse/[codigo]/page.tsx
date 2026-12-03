import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuthCard } from "@/components/auth/AuthCard";
import UnirseForm from "@/components/auth/UnirseForm";
import { leerInvitacion } from "@/lib/data/invitacion";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Unite a tu club",
  description: "Creá tu cuenta de CMD Insight con el link que te mandó tu club.",
  robots: { index: false },
};

export default async function UnirsePage({ params }: { params: { codigo: string } }) {
  const session = await getSession();
  if (session) redirect("/app");

  const org = await leerInvitacion(params.codigo);

  if (!org) {
    return (
      <AuthCard
        title="Link no válido"
        subtitle="Este link de invitación no existe o el club lo cambió. Pedile el link nuevo al cuerpo técnico."
        footer={
          <>
            ¿Ya tenés cuenta?{" "}
            <Link href="/acceder" className="font-semibold text-navy underline">Acceder</Link>
          </>
        }
      >
        <Link href="/" className="btn btn-ghost w-full">Ir al inicio</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      wide
      title={`Unite a ${org.nombre}`}
      subtitle="Creá tu cuenta para cargar tus controles diarios. Tu club ve tu carga y tu riesgo de lesión."
      footer={
        <>
          ¿Ya tenés cuenta?{" "}
          <Link href="/acceder" className="font-semibold text-navy underline">Acceder</Link>
        </>
      }
    >
      <UnirseForm codigo={params.codigo} plantel={org.deportistas} />
    </AuthCard>
  );
}
