import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/AuthCard";
import { OlvideForm } from "@/components/auth/ResetForms";

export const metadata: Metadata = {
  title: "Olvidé mi contraseña",
  robots: { index: false },
};

export default function OlvidePage() {
  return (
    <AuthCard
      title="¿Olvidaste tu contraseña?"
      subtitle="Escribí tu email y te mandamos un link para poner una nueva."
      footer={
        <Link href="/acceder" className="font-semibold text-navy underline">Volver a acceder</Link>
      }
    >
      <OlvideForm />
    </AuthCard>
  );
}
