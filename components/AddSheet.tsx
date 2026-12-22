"use client";
import { useEffect, useState } from "react";
import type { Book, BookInput } from "@/lib/book";
import { coverColor } from "@/lib/color";
import { coverUrl, searchBooks, type Found } from "@/lib/openlibrary";
import Cover from "./Cover";
import Sheet from "./Sheet";

type Props = { books: Book[]; onAdd: (input: BookInput) => Promise<void>; onClose: () => void };

export default function AddSheet({ books, onAdd, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Found[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [saving, setSaving] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const text = query.trim();

  useEffect(() => {
    if (text.length < 3) { setResults([]); setState("idle"); return; }
    setState("loading");
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchBooks(text, controller.signal)
        .then((found) => { setResults(found); setState("done"); })
        .catch(() => { if (!controller.signal.aborted) { setResults([]); setState("error"); } });
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [text]);

  async function pick(found: Found, key: string) {
    if (saving) return;
    setSaving(key);
    setSaveError(false);
    const now = new Date();
    try {
      await onAdd({
        title: found.title.slice(0, 300),
        author: found.author.slice(0, 200),
        coverId: found.coverId,
        workKey: found.workKey,
        pages: found.pages,
        firstYear: found.firstYear,
        color: found.coverId ? await coverColor(coverUrl(found.coverId, "M")) : null,
        status: "en_cours",
        rating: 0,
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        movement: "",
        notes: "",
      });
    } catch {
      setSaving(null);
      setSaveError(true);
    }
  }

  const owned = new Set(books.map((b) => b.workKey).filter(Boolean));

  return (
    <Sheet label="Ajouter un livre" onClose={onClose}>
      <div className="search">
        <label htmlFor="q">Ajouter un livre</label>
        <input
          id="q" type="search" autoFocus autoComplete="off" enterKeyHint="search"
          placeholder="Titre, auteur ou ISBN" value={query} onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <p className="hint" role="status">
        {state === "loading" && "Recherche en cours…"}
        {state === "done" && results.length === 0 && "Open Library ne connaît pas ce livre. Vous pouvez l’ajouter vous-même."}
        {state === "error" && "Open Library ne répond pas. Réessayez, ou ajoutez le livre vous-même."}
      </p>
      {saveError && <p className="error" role="alert">Le livre n’a pas été ajouté. Vérifiez la connexion, puis recommencez.</p>}
      <ul className="results" aria-busy={state === "loading"}>
        {results.map((r, i) => {
          const key = `${r.workKey}-${i}`;
          return (
            <li key={key}>
              <button onClick={() => pick(r, key)} disabled={saving !== null}>
                <Cover title={r.title} author={r.author} coverId={r.coverId} />
                <span>
                  <strong>{r.title}</strong>
                  <span>{r.author || "Auteur inconnu"}</span>
                  <small>
                    {[r.firstYear, r.pages && `${r.pages} pages`, r.workKey && owned.has(r.workKey) && "déjà dans la pile"].filter(Boolean).join(" · ")}
                  </small>
                </span>
                <em>{saving === key ? "Ajout…" : "Ajouter"}</em>
              </button>
            </li>
          );
        })}
      </ul>
      {(state === "done" || state === "error") && (
        <button
          className="manual"
          disabled={saving !== null}
          onClick={() => pick({ title: text, author: "", workKey: null, coverId: null, firstYear: null, pages: null }, "manual")}
        >
          Ajouter « {text} » sans Open Library
        </button>
      )}
    </Sheet>
  );
}
