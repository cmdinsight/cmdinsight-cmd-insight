"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Paso 1: pedir el link por email. */
export function OlvideForm() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [loading, setLoading] = useState(false);

  if (enviado) {
    return (
      <div className="space-y-3 text-sm text-slatey">
        <p>
          Si <b className="text-ink">{email}</b> tiene una cuenta, te mandamos un mail con un link para
          poner una contraseña nueva (sirve por 1 hora). Revisá también el correo no deseado.
        </p>
        <p>
          ¿No te llega? Pedile al administrador de tu club (o a CMD) que te mande el link por WhatsApp.
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        await fetch("/api/auth/olvide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }).catch(() => null);
        setEnviado(true);
        setLoading(false);
      }}
    >
      <div>
        <label className="label" htmlFor="email">Email de tu cuenta</label>
        <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <button type="submit" disabled={loading} className="btn btn-primary w-full disabled:opacity-60">
        {loading ? "Enviando…" : "Mandame el link"}
      </button>
    </form>
  );
}

/** Paso 2: con el link, poner la contraseña nueva. */
export function RestablecerForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [repetir, setRepetir] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (password !== repetir) {
          setError("Las dos contraseñas no coinciden.");
          return;
        }
        setError(null);
        setLoading(true);
        try {
          const res = await fetch("/api/auth/restablecer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, password }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data.error || "No se pudo cambiar la contraseña.");
            setLoading(false);
            return;
          }
          router.push("/app");
          router.refresh();
        } catch {
          setError("Error de conexión.");
          setLoading(false);
        }
      }}
    >
      <div>
        <label className="label" htmlFor="password">Contraseña nueva</label>
        <input id="password" type="password" autoComplete="new-password" minLength={8} className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <p className="mt-1 text-xs text-slatey">Mínimo 8 caracteres.</p>
      </div>
      <div>
        <label className="label" htmlFor="repetir">Repetila</label>
        <input id="repetir" type="password" autoComplete="new-password" minLength={8} className="input" value={repetir} onChange={(e) => setRepetir(e.target.value)} required />
      </div>
      {error && <p className="text-sm font-medium text-[#b91c1c]">{error}</p>}
      <button type="submit" disabled={loading} className="btn btn-primary w-full disabled:opacity-60">
        {loading ? "Guardando…" : "Guardar y entrar"}
      </button>
    </form>
  );
}
