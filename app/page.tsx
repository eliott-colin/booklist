import Library from "@/components/Library";
import Login from "@/components/Login";
import { isAuthed } from "@/lib/auth";
import { listBooks, storeReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await isAuthed())) return <Login />;
  if (!storeReady) {
    return (
      <main className="login">
        <h1>Stockage non connecté</h1>
        <p>Ajoutez l’intégration Upstash Redis au projet Vercel, puis redéployez.</p>
      </main>
    );
  }
  return <Library initial={await listBooks()} />;
}
