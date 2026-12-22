"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { logout } from "@/app/actions";
import { MONTHS, STATUSES, STATUS_LABEL, type Book, type BookInput, type BookPatch, type Status } from "@/lib/book";
import { clothFor, hash, inkOn } from "@/lib/color";
import AddSheet from "./AddSheet";
import BookSheet from "./BookSheet";
import Cover from "./Cover";
import MonthPick from "./MonthPick";
import Wrapped from "./Wrapped";

async function call<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401) location.reload();
  if (!response.ok) throw new Error(String(response.status));
  return response.status === 204 ? (undefined as T) : response.json();
}

const number = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const FILTER_LABEL: Record<Status, string> = { lu: "Lus", en_cours: "En cours", a_lire: "À lire", interrompu: "Interrompus" };

export default function Library({ initial }: { initial: Book[] }) {
  const [books, setBooks] = useState(initial);
  const [view, setView] = useState<"piles" | "covers">("piles");
  const [filter, setFilter] = useState<Status | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(0);
  const version = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const years = useMemo(
    () => [...new Set(books.filter((b) => b.status !== "a_lire").map((b) => b.year))].sort((a, b) => b - a),
    [books],
  );
  const [chosenYear, setYear] = useState<number | null>(null);
  const year = chosenYear && years.includes(chosenYear) ? chosenYear : (years[0] ?? null);

  const refresh = useCallback(async () => {
    if (pending.current) return;
    const started = version.current;
    try {
      const fresh = await call<Book[]>("/api/books");
      // Une modification faite pendant le chargement l'emporte sur la réponse.
      if (!pending.current && started === version.current) setBooks(fresh);
    } catch { /* La liste affichée reste valable ; nouvel essai au prochain retour sur l'app. */ }
  }, []);

  // Retrouver sur le téléphone ce qui vient d'être changé sur l'ordinateur, et inversement.
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("focus", onShow);
    };
  }, [refresh]);

  // Les écritures partent dans l'ordre, une par une.
  function write<T>(job: () => Promise<T>): Promise<T> {
    pending.current++;
    version.current++;
    const run = queue.current.then(job);
    queue.current = run.catch(() => {});
    return run
      .then((value) => { setError(null); return value; })
      .finally(() => { pending.current--; });
  }

  function failed(message: string) {
    setError(message);
    void refresh();
  }

  function patch(id: string, change: BookPatch) {
    setBooks((all) => all.map((b) => (b.id === id ? { ...b, ...change } : b)));
    write(() => call<Book>(`/api/books/${id}`, "PATCH", change)).catch(() =>
      failed("La modification n’a pas été enregistrée. Vérifiez la connexion, puis recommencez."),
    );
  }

  async function save(input: BookInput) {
    const book = await write(() => call<Book>("/api/books", "POST", input));
    setBooks((all) => [...all, book]);
    return book;
  }

  async function add(input: BookInput) {
    const book = await save(input);
    setFilter("all");
    setYear(null);
    setAdding(false);
    setOpenId(book.id);
  }

  function remove(id: string) {
    setOpenId(null);
    setBooks((all) => all.filter((b) => b.id !== id));
    write(() => call<void>(`/api/books/${id}`, "DELETE")).catch(() => failed("Le livre n’a pas été supprimé. Recommencez."));
  }

  const inYear = books.filter((b) => b.status === "a_lire" || b.year === year);
  const read = inYear.filter((b) => b.status === "lu");
  const rated = read.filter((b) => b.rating > 0);
  const average = rated.length ? rated.reduce((n, b) => n + b.rating, 0) / rated.length : 0;
  const pages = read.reduce((n, b) => n + (b.pages ?? 0), 0);
  const shown = inYear.filter((b) => filter === "all" || b.status === filter);

  // Le mois en cours d'abord ; le livre le plus récent se trouve en haut de sa pile.
  const piles = [
    { label: "À lire", books: shown.filter((b) => b.status === "a_lire") },
    ...MONTHS.map((label, i) => ({ label, books: shown.filter((b) => b.status !== "a_lire" && b.month === i + 1) })).reverse(),
  ]
    .filter((p) => p.books.length)
    .map((p) => ({ ...p, books: p.books.toSorted((a, b) => b.pos - a.pos) }));
  const open = books.find((b) => b.id === openId);

  return (
    <>
      <header className="top">
        <div>
          <h1>
            {read.length} {read.length > 1 ? "livres lus" : "livre lu"}
            {years.length > 1 ? (
              <> en{" "}
                <select aria-label="Année" value={year ?? ""} onChange={(e) => setYear(Number(e.target.value))}>
                  {years.map((y) => <option key={y}>{y}</option>)}
                </select>
              </>
            ) : year ? ` en ${year}` : ""}
          </h1>
          <p>
            {average > 0 && <>{number.format(average)} étoiles en moyenne, </>}
            {number.format(pages)} pages tournées
          </p>
        </div>
        <div className="cta">
          {year !== null && read.length > 0 && <button className="secondary" onClick={() => setWrapped(true)}>Wrapped {year}</button>}
          <button className="primary add" onClick={() => setAdding(true)}>Ajouter un livre</button>
        </div>
      </header>

      <MonthPick books={books} onAdd={save} />

      <nav className="tools" aria-label="Affichage">
        <div className="filters">
          {(["all", ...STATUSES] as const).map((s) => (
            <button key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {s === "all" ? "Tous" : FILTER_LABEL[s]}
            </button>
          ))}
        </div>
        <div className="views">
          <button aria-pressed={view === "piles"} onClick={() => setView("piles")}>Piles</button>
          <button aria-pressed={view === "covers"} onClick={() => setView("covers")}>Couvertures</button>
        </div>
      </nav>

      {error && <p className="error" role="alert">{error}</p>}

      <main>
        {piles.length === 0 && <p className="empty">Aucun livre ici pour le moment.</p>}
        {view === "piles" ? (
          <div className="shelves">
            {piles.map((pile) => (
              <section className="pile" key={pile.label} aria-label={pile.label}>
                <ul>{pile.books.map((b) => <Spine key={b.id} book={b} onOpen={() => setOpenId(b.id)} />)}</ul>
                <h2>{pile.label}<span>{pile.books.length}</span></h2>
              </section>
            ))}
          </div>
        ) : (
          <ul className="covers">
            {piles.flatMap((pile) => pile.books).map((b) => (
              <li key={b.id}>
                <button onClick={() => setOpenId(b.id)} aria-label={describe(b)}>
                  <Cover title={b.title} author={b.author} coverId={b.coverId} />
                  <span className="caption">
                    <span>{b.rating ? "★".repeat(b.rating) : STATUS_LABEL[b.status]}</span>
                    {b.status !== "a_lire" && <span>{MONTHS[b.month - 1]}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer><form action={logout}><button>Se déconnecter</button></form></footer>

      {wrapped && year !== null && <Wrapped books={books} year={year} onClose={() => setWrapped(false)} />}
      {adding && <AddSheet books={books} onAdd={add} onClose={() => setAdding(false)} />}
      {open && (
        <BookSheet
          key={open.id}
          book={open}
          onPatch={(change) => patch(open.id, change)}
          onRemove={() => remove(open.id)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}

const describe = (b: Book) =>
  [b.title, b.author, b.rating ? `${b.rating} étoiles sur 5` : STATUS_LABEL[b.status]].filter(Boolean).join(", ");

function Spine({ book, onOpen }: { book: Book; onOpen: () => void }) {
  const h = hash(book.id + book.title);
  const color = book.color ?? clothFor(book.title);
  const style = {
    "--cloth": color,
    "--ink": inkOn(color),
    // L'épaisseur suit le nombre de pages.
    "--thick": `${Math.round(Math.min(62, 31 + (book.pages ?? 200) / 17))}px`,
    "--wide": `${100 - (h % 13)}%`,
    "--shift": `${((h >>> 5) % 9) - 4}px`,
  } as React.CSSProperties;
  return (
    <li>
      <button className={`spine face-${book.title.length > 15 ? "1 long" : (h >>> 9) % 3} ${book.status}`} style={style} onClick={onOpen} aria-label={describe(book)}>
        <span className="name">{book.title}</span>
        <span className="by">{book.author.split(" ").at(-1)}</span>
      </button>
    </li>
  );
}
