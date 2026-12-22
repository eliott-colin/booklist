"use client";
import { useActionState } from "react";
import { login } from "@/app/actions";

export default function Login() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="login">
      <h1>Ma pile de livres</h1>
      <form action={action}>
        <label htmlFor="password">Mot de passe</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={pending}>{pending ? "Ouverture…" : "Entrer"}</button>
      </form>
    </main>
  );
}
