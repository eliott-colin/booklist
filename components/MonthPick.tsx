"use client";
import { useEffect, useState } from "react";
import { MONTHS, type Book, type BookInput } from "@/lib/book";
import { coverColor } from "@/lib/color";
import { coverUrl } from "@/lib/openlibrary";
import { ownedPick, pickFor } from "@/lib/picks";
import Cover from "./Cover";

export default function MonthPick({ books, onAdd }: { books: Book[]; onAdd: (input: BookInput) => Promise<unknown> }) {
  // La date vient de l'appareil : le serveur peut encore être au mois précédent.
  const [today, setToday] = useState<{ year: number; month: number } | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setToday({ year: now.getFullYear(), month: now.getMonth() + 1 });
    };
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);

  const pick = today && pickFor(today.year, today.month);
  if (!today || !pick) return null;
  const month = MONTHS[today.month - 1].toLowerCase();

  async function add() {
    if (!pick || !today) return;
    setState("saving");
    try {
      const { month: _, why: __, ...book } = pick;
      const color = pick.coverId ? await coverColor(coverUrl(pick.coverId, "M")) : null;
      await onAdd({ ...book, color, status: "a_lire", rating: 0, year: today.year, month: today.month, movement: "", notes: "" });
      setState("idle");
    } catch {
      setState("error");
    }
  }

  return (
    <aside className="pick" aria-label="Le livre du mois">
      <Cover title={pick.title} author={pick.author} coverId={pick.coverId} lazy={false} />
      <div>
        <p>Le livre {/^[ao]/.test(month) ? "d’" : "de "}{month}</p>
        <h2>{pick.title}</h2>
        <p>{pick.author}, {pick.pages} pages</p>
        <p className="why">{pick.why}</p>
        {ownedPick(books, pick)
          ? <p className="kept">Déjà dans votre liste</p>
          : <button className="secondary" onClick={add} disabled={state === "saving"}>{state === "saving" ? "Ajout…" : "Mettre dans « À lire »"}</button>}
        {state === "error" && <p role="alert">Le livre n’a pas été ajouté. Vérifiez la connexion, puis recommencez.</p>}
      </div>
    </aside>
  );
}
