"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSubmit, FormMsg } from "./forms-shared";

// Tarjeta con el link de invitación de la organización: copiar, mandar por
// WhatsApp, cambiarlo (el anterior deja de andar) o apagarlo.
export function InvitacionCard({
  codigo,
  orgId,
  orgNombre,
}: {
  codigo: string | null;
  orgId?: string; // solo cuando lo maneja el Admin CMD
  orgNombre: string;
}) {
  const router = useRouter();
  const { loading, error, ok, setOk, run } = useSubmit();
  const [origen, setOrigen] = useState("https://insight.cmdtech.uy");
  useEffect(() => setOrigen(window.location.origin), []);

  const link = codigo ? `${origen}/unirse/${codigo}` : null;
  const mensaje = link
    ? `Hola! ${orgNombre} usa CMD Insight para cuidar la carga y prevenir lesiones. ` +
      `Creá tu cuenta acá (tarda 1 minuto) y cargá tu control después de cada entrenamiento: ${link}`
    : "";

  const accion = (a: "generar" | "desactivar") =>
    run("/api/organizaciones/invitacion", { method: "POST", body: { accion: a, organizacionId: orgId } }, () => {
      setOk(a === "generar" ? "Link listo." : "Link desactivado.");
      router.refresh();
    });

  return (
    <div className="card p-5">
      <div className="font-display text-sm font-bold text-ink">Link de invitación para deportistas</div>
      <p className="mt-1 text-sm text-slatey">
        Mandalo al grupo de WhatsApp del plantel: cada deportista se crea su cuenta y elige su nombre
        de la lista. No hace falta cargar mails ni contraseñas.
      </p>

      {link ? (
        <>
          <input className="input mt-3 font-mono text-xs" readOnly value={link} onFocus={(e) => e.target.select()} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setOk("Link copiado.");
                } catch {
                  setOk("Seleccioná el link y copialo.");
                }
              }}
            >
              Copiar link
            </button>
            <a
              className="btn btn-ghost"
              href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Mandar por WhatsApp
            </a>
            <button type="button" disabled={loading} className="btn btn-ghost disabled:opacity-60" onClick={() => accion("generar")}>
              Cambiar link
            </button>
            <button type="button" disabled={loading} className="btn btn-ghost disabled:opacity-60" onClick={() => accion("desactivar")}>
              Desactivar
            </button>
          </div>
          <p className="mt-2 text-xs text-slatey">Si cambiás el link, el anterior deja de funcionar.</p>
        </>
      ) : (
        <button type="button" disabled={loading} className="btn btn-primary mt-3 disabled:opacity-60" onClick={() => accion("generar")}>
          {loading ? "Creando…" : "Crear link de invitación"}
        </button>
      )}
      <div className="mt-2">
        <FormMsg error={error} ok={ok} />
      </div>
    </div>
  );
}
