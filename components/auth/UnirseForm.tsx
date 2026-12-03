"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const NUEVO = "__nuevo__";

export default function UnirseForm({
  codigo,
  plantel,
}: {
  codigo: string;
  plantel: { id: string; nombre: string; dorsal: number | null }[];
}) {
  const router = useRouter();
  // Si el club ya cargó el plantel, el jugador elige su nombre; si no, lo escribe.
  const [eleccion, setEleccion] = useState(plantel.length > 0 ? "" : NUEVO);
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eleccion) {
      setError("Elegí tu nombre de la lista (o \"No estoy en la lista\").");
      return;
    }
    if (!acepta) {
      setError("Tenés que aceptar los Términos y la Política de Privacidad.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/unirse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo,
          deportistaId: eleccion === NUEVO ? null : eleccion,
          nombre: eleccion === NUEVO ? nombre : null,
          email,
          password,
          acepta,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "No se pudo crear la cuenta.");
        setLoading(false);
        return;
      }
      router.push("/app/mi");
      router.refresh();
    } catch {
      setError("Error de conexión.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {plantel.length > 0 && (
        <div>
          <label className="label" htmlFor="eleccion">¿Quién sos?</label>
          <select id="eleccion" className="input" value={eleccion} onChange={(e) => setEleccion(e.target.value)} required>
            <option value="">— Elegí tu nombre —</option>
            {plantel.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
                {d.dorsal != null ? ` (#${d.dorsal})` : ""}
              </option>
            ))}
            <option value={NUEVO}>No estoy en la lista</option>
          </select>
        </div>
      )}
      {eleccion === NUEVO && (
        <div>
          <label className="label" htmlFor="nombre">Nombre y apellido</label>
          <input id="nombre" className="input" autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <p className="mt-1 text-xs text-slatey">Lo vas a usar para entrar.</p>
      </div>
      <div>
        <label className="label" htmlFor="password">Contraseña</label>
        <input id="password" type="password" autoComplete="new-password" className="input" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
        <p className="mt-1 text-xs text-slatey">Mínimo 8 caracteres.</p>
      </div>

      {/* honeypot: oculto para personas, tentador para bots */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      <label className="flex items-start gap-2 text-sm text-slatey">
        <input type="checkbox" className="mt-0.5" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
        <span>
          Acepto los{" "}
          <Link href="/terminos" target="_blank" className="font-semibold text-navy underline">Términos</Link>{" "}
          y la{" "}
          <Link href="/privacidad" target="_blank" className="font-semibold text-navy underline">Política de Privacidad</Link>.
        </span>
      </label>

      {error && <p className="text-sm font-medium text-[#b91c1c]">{error}</p>}

      <button type="submit" disabled={loading} className="btn btn-primary w-full disabled:opacity-60">
        {loading ? "Creando tu cuenta…" : "Crear mi cuenta"}
      </button>
    </form>
  );
}
