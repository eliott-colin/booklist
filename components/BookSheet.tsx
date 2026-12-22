"use client";
import { useEffect, useState } from "react";
import { MONTHS, STATUSES, STATUS_LABEL, century, type Book, type BookPatch, type Status } from "@/lib/book";
import { coverColor } from "@/lib/color";
import { coverUrl, workDetails } from "@/lib/openlibrary";
import Cover from "./Cover";
import Sheet from "./Sheet";

type Props = { book: Book; onPatch: (change: BookPatch) => void; onRemove: () => void; onClose: () => void };

const MOVEMENTS = [
  "Classicisme", "Lumières", "Romantisme", "Réalisme", "Naturalisme", "Symbolisme", "Modernisme", "Surréalisme",
  "Existentialisme", "Absurde", "Nouveau roman", "Autofiction", "Postmodernisme", "Contemporain", "Science-fiction", "Essai",
];

export default function BookSheet({ book, onPatch, onRemove, onClose }: Props) {
  const [details, setDetails] = useState<{ description: string; covers: number[] } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!book.workKey) return;
    const controller = new AbortController();
    workDetails(book.workKey, controller.signal).then(setDetails).catch(() => {});
    return () => controller.abort();
  }, [book.workKey]);

  function setStatus(status: Status) {
    const now = new Date();
    onPatch({
      status,
      ...(status === "a_lire" || status === "en_cours" ? { rating: 0 } : {}),
      // Un livre qui quitte « À lire » rejoint la pile du mois en cours.
      ...(book.status === "a_lire" && status !== "a_lire" ? { year: now.getFullYear(), month: now.getMonth() + 1 } : {}),
    });
  }

  async function setCover(id: number) {
    setChoosing(false);
    onPatch({ coverId: id });
    const color = await coverColor(coverUrl(id, "M"));
    if (color) onPatch({ color });
  }

  const others = details?.covers.filter((id) => id !== book.coverId) ?? [];

  return (
    <Sheet label={book.title} onClose={onClose}>
      <div className="book">
        <div className="art">
          <Cover title={book.title} author={book.author} coverId={book.coverId} size="L" lazy={false} />
          {others.length > 0 && (
            <button className="quiet" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>Changer de couverture</button>
          )}
        </div>
        <div className="info">
          <Text className="title" label="Titre" value={book.title} required onSave={(title) => onPatch({ title })} />
          <Text className="author" label="Auteur" placeholder="Ajouter l’auteur" value={book.author} onSave={(author) => onPatch({ author })} />

          <div className="stars" role="group" aria-label="Note">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                className={n <= book.rating ? "on" : ""}
                aria-label={`${n} sur 5`}
                aria-pressed={n === book.rating}
                onClick={() =>
                  onPatch(n === book.rating ? { rating: 0 } : { rating: n, ...(book.status === "en_cours" ? { status: "lu" as const } : {}) })
                }
              >★</button>
            ))}
          </div>

          <div className="status" role="group" aria-label="Statut">
            {STATUSES.map((s) => (
              <button key={s} aria-pressed={book.status === s} onClick={() => setStatus(s)}>{STATUS_LABEL[s]}</button>
            ))}
          </div>
        </div>
      </div>

      {choosing && (
        <ul className="choices">
          {others.map((id) => (
            <li key={id}><button onClick={() => setCover(id)} aria-label="Choisir cette couverture"><img src={coverUrl(id, "M")} alt="" loading="lazy" /></button></li>
          ))}
        </ul>
      )}

      <div className="facts">
        {book.status !== "a_lire" && (
          <>
            <label>Mois
              <select value={book.month} onChange={(e) => onPatch({ month: Number(e.target.value) })}>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </label>
            <Num label="Année de lecture" value={book.year} min={1900} max={2200} onSave={(year) => { if (year) onPatch({ year }); }} />
          </>
        )}
        <Num label="Pages" value={book.pages} min={1} max={20000} onSave={(pages) => onPatch({ pages })} />
        <Num
          label={["Parution", century(book.firstYear)].filter(Boolean).join(", ")}
          value={book.firstYear} min={-3000} max={2200} onSave={(firstYear) => onPatch({ firstYear })}
        />
        <Text boxed label="Courant littéraire" list="movements" value={book.movement} onSave={(movement) => onPatch({ movement })} />
        <datalist id="movements">{MOVEMENTS.map((m) => <option key={m} value={m} />)}</datalist>
      </div>

      <Notes value={book.notes} onSave={(notes) => onPatch({ notes })} />

      {details?.description && (
        <details className="about"><summary>Résumé Open Library</summary><p>{details.description}</p></details>
      )}

      <div className="danger">
        {confirming ? (
          <>
            <span>Supprimer ce livre ?</span>
            <button onClick={onRemove}>Supprimer</button>
            <button onClick={() => setConfirming(false)}>Garder</button>
          </>
        ) : (
          <button onClick={() => setConfirming(true)}>Supprimer de la liste</button>
        )}
      </div>
    </Sheet>
  );
}

// Les champs enregistrent en perdant le focus, ou avec Entrée.
const blurOnEnter = (e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") e.currentTarget.blur(); };

type TextProps = {
  label: string; value: string; onSave: (value: string) => void;
  className?: string; placeholder?: string; list?: string; required?: boolean; boxed?: boolean;
};

function Text({ label, value, onSave, className, placeholder, list, required, boxed }: TextProps) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const input = (
    <input
      className={className} value={draft} placeholder={placeholder} list={list} aria-label={boxed ? undefined : label}
      maxLength={list ? 100 : 200} onChange={(e) => setDraft(e.target.value)} onKeyDown={blurOnEnter}
      onBlur={() => {
        const next = draft.trim();
        if (required && !next) setDraft(value);
        else if (next !== value) onSave(next);
      }}
    />
  );
  return boxed ? <label>{label}{input}</label> : input;
}

function Num({ label, value, min, max, onSave }: { label: string; value: number | null; min: number; max: number; onSave: (v: number | null) => void }) {
  const [draft, setDraft] = useState(value?.toString() ?? "");
  useEffect(() => setDraft(value?.toString() ?? ""), [value]);
  return (
    <label>{label}
      <input
        type="number" inputMode="numeric" min={min} max={max} value={draft}
        onChange={(e) => setDraft(e.target.value)} onKeyDown={blurOnEnter}
        onBlur={() => {
          const next = draft === "" ? null : Number(draft);
          if (next !== null && (!Number.isInteger(next) || next < min || next > max)) setDraft(value?.toString() ?? "");
          else if (next !== value) onSave(next);
        }}
      />
    </label>
  );
}

function Notes({ value, onSave }: { value: string; onSave: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <label className="notes">Notes
      <textarea
        rows={3} maxLength={5000} value={draft} placeholder="Une phrase à garder, une impression…"
        onChange={(e) => setDraft(e.target.value)} onBlur={() => { if (draft !== value) onSave(draft); }}
      />
    </label>
  );
}
