import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { RestablecerForm } from "@/components/auth/ResetForms";
import { usuarioDeToken } from "@/lib/data/reset";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contraseña nueva",
  robots: { index: false },
};

export default async function RestablecerPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = searchParams.token ?? "";
  const u = await usuarioDeToken(token);

  if (!u) {
    return (
      <AuthCard
        title="Este link ya no sirve"
        subtitle="Venció (dura 1 hora) o ya se usó. Pedí uno nuevo."
        footer={<Link href="/acceder" className="font-semibold text-navy underline">Volver a acceder</Link>}
      >
        <Link href="/olvide-contrasena" className="btn btn-primary w-full">Pedir un link nuevo</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Poné tu contraseña nueva" subtitle={`Cuenta: ${u.email}`}>
      <RestablecerForm token={token} />
    </AuthCard>
  );
}
