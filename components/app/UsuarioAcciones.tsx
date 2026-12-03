"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSubmit } from "./forms-shared";

// Acciones sobre un usuario en las listas del panel: nueva contraseña y
// dar de baja / reactivar.
export function UsuarioAcciones({
  id,
  activo,
  esYo,
  nombre,
}: {
  id: string;
  activo: boolean;
  esYo?: boolean;
  nombre?: string;
}) {
  const router = useRouter();
  const { loading, error, ok, setOk, run } = useSubmit();
  const [abierto, setAbierto] = useState(false);
  const [pw, setPw] = useState("");
  const [link, setLink] = useState<string | null>(null);

  return (
    <div className="text-right">
      <div className="flex flex-wrap justify-end gap-1">
        {activo && (
          <button
            type="button"
            disabled={loading}
            className="btn btn-ghost px-2 py-1 text-xs disabled:opacity-60"
            onClick={() =>
              run(`/api/usuarios/${id}`, { method: "PATCH", body: { generarLink: true } }, (d) => setLink(d.url))
            }
          >
            Link de contraseña
          </button>
        )}
        <button type="button" className="btn btn-ghost px-2 py-1 text-xs" onClick={() => setAbierto((v) => !v)}>
          Nueva contraseña
        </button>
        {!esYo && (
          <button
            type="button"
            disabled={loading}
            className="btn btn-ghost px-2 py-1 text-xs disabled:opacity-60"
            onClick={() =>
              run(`/api/usuarios/${id}`, { method: "PATCH", body: { activo: !activo } }, () => router.refresh())
            }
          >
            {activo ? "Dar de baja" : "Reactivar"}
          </button>
        )}
      </div>
      {abierto && (
        <div className="mt-2 flex justify-end gap-1">
          <input
            className="input max-w-[160px] py-1 text-xs"
            placeholder="Mínimo 8"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <button
            type="button"
            disabled={loading || pw.length < 8}
            className="btn btn-primary px-2 py-1 text-xs disabled:opacity-60"
            onClick={() =>
              run(`/api/usuarios/${id}`, { method: "PATCH", body: { password: pw } }, () => {
                setOk(`Contraseña cambiada: ${pw}`);
                setPw("");
                setAbierto(false);
              })
            }
          >
            Guardar
          </button>
        </div>
      )}
      {link && (
        <div className="mt-2 rounded-lg bg-mist p-2 text-left text-xs">
          <p className="text-slatey">Link para que ponga su contraseña (sirve 1 hora, una sola vez):</p>
          <input className="input mt-1 py-1 font-mono text-xs" readOnly value={link} onFocus={(e) => e.target.select()} />
          <div className="mt-1 flex gap-1">
            <button
              type="button"
              className="btn btn-ghost px-2 py-1 text-xs"
              onClick={() => navigator.clipboard.writeText(link).then(() => setOk("Link copiado."), () => null)}
            >
              Copiar
            </button>
            <a
              className="btn btn-ghost px-2 py-1 text-xs"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://wa.me/?text=${encodeURIComponent(
                `Hola${nombre ? " " + nombre : ""}! Entrá a este link para poner tu contraseña de CMD Insight (sirve 1 hora): ${link}`,
              )}`}
            >
              WhatsApp
            </a>
          </div>
        </div>
      )}
      {error && <p className="mt-1 text-xs font-medium text-[#b91c1c]">{error}</p>}
      {ok && <p className="mt-1 text-xs font-medium text-teal-deep">{ok}</p>}
    </div>
  );
}
