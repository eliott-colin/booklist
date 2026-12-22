"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Book } from "@/lib/book";
import { inkOn } from "@/lib/color";
import { bookColor, drawPoster, joinFr, nf, summarize } from "@/lib/wrapped";
import Cover from "./Cover";

type Slide = { id: string; tone: string; body: React.ReactNode };

export default function Wrapped({ books, year, onClose }: { books: Book[]; year: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const slides = useMemo(() => build(books, year), [books, year]);
  const last = slides.length - 1;
  const at = Math.min(index, last);
  const go = (step: number) => setIndex(Math.max(0, Math.min(last, at + step)));

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLButtonElement>(".next")?.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`wrapped ${slides[at].tone}`}
      aria-label={`Wrapped ${year}`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className="progress" aria-hidden="true">
        {slides.map((s, i) => <i key={s.id} className={i <= at ? "on" : ""} />)}
      </div>
      <button className="close" onClick={() => ref.current?.close()} aria-label="Fermer">
        <svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
      </button>
      <section key={slides[at].id} className="slide" aria-live="polite">{slides[at].body}</section>
      <nav className="steps" aria-label="Cartes">
        <button onClick={() => go(-1)} disabled={at === 0}>Précédent</button>
        <span>{at + 1} / {slides.length}</span>
        {at < last
          ? <button className="next" onClick={() => go(1)}>Suivant</button>
          : <button className="next" onClick={() => ref.current?.close()}>Terminer</button>}
      </nav>
    </dialog>
  );
}

function build(all: Book[], year: number): Slide[] {
  const s = summarize(all, year);
  const slides: Slide[] = [
    {
      id: "total", tone: "night",
      body: <><p>Votre année {year}, c’est</p><h2><b>{s.read.length}</b> {s.read.length > 1 ? "livres lus" : "livre lu"}</h2><Pile books={s.read} thin /></>,
    },
  ];
  if (s.pages > 0) {
    slides.push({
      id: "pages", tone: "mahogany",
      body: (
        <>
          <p>Vous avez tourné</p>
          <h2><b>{nf.format(s.pages)}</b> pages</h2>
          {s.centimeters > 0 && <p>Empilées, elles formeraient une pile d’environ {s.centimeters} cm.</p>}
          {s.longest && <figure><Cover {...s.longest} lazy={false} /><figcaption>Le plus long : {s.longest.title}, {nf.format(s.longest.pages!)} pages</figcaption></figure>}
          {s.unknownPages > 0 && <small>{s.unknownPages > 1 ? `${s.unknownPages} livres sans nombre de pages ne sont pas comptés.` : "Un livre sans nombre de pages n’est pas compté."}</small>}
        </>
      ),
    });
  }
  if (s.month.count > 1 && s.month.names.length <= 3) {
    slides.push({
      id: "month", tone: "teal",
      body: <><p>Rien ne vous arrêtait en</p><h2><b>{joinFr(s.month.names)}</b></h2><p>{s.month.count} livres terminés{s.month.names.length > 1 ? " chaque fois" : " en un mois"}.</p><Pile books={s.month.books} /></>,
    });
  }
  if (s.author.count > 1 && s.author.names.length <= 3) {
    slides.push({
      id: "author", tone: "paper",
      body: <><p>Votre valeur sûre</p><h2><b>{joinFr(s.author.names)}</b></h2><p>{s.author.count} livres{s.author.names.length > 1 ? " chacun" : ""}.</p><Wall books={s.author.books} /></>,
    });
  }
  if (s.best >= 4) {
    slides.push({
      id: "favorites", tone: "amber",
      body: <><p>Vos coups de cœur</p><h2><b>{s.favorites.length}</b> {s.favorites.length > 1 ? "livres" : "livre"} à {s.best} étoiles</h2><Wall books={s.favorites} /></>,
    });
  }
  if (s.oldest && s.newest && s.newest.firstYear! > s.oldest.firstYear!) {
    slides.push({
      id: "time", tone: "mahogany",
      body: (
        <>
          <p>Vous avez voyagé sur</p>
          <h2><b>{s.newest.firstYear! - s.oldest.firstYear!}</b> ans de littérature</h2>
          <div className="pair">
            {[s.oldest, s.newest].map((b) => <figure key={b.id}><Cover {...b} lazy={false} /><figcaption>{b.title}, {b.firstYear}</figcaption></figure>)}
          </div>
        </>
      ),
    });
  }
  if (s.stopped.length) {
    slides.push({
      id: "stopped", tone: "teal",
      body: <><p>Et sans aucun regret</p><h2><b>{s.stopped.length}</b> {s.stopped.length > 1 ? "livres refermés" : "livre refermé"} avant la fin</h2><Pile books={s.stopped} /></>,
    });
  }
  slides.push({ id: "poster", tone: "night", body: <Poster books={all} year={year} /> });
  return slides;
}

function Pile({ books, thin }: { books: Book[]; thin?: boolean }) {
  return (
    <ul className={thin ? "wpile thin" : "wpile"}>
      {books.toReversed().map((b, i) => (
        <li
          key={b.id}
          style={{
            background: bookColor(b), color: inkOn(bookColor(b)), flexGrow: 31 + (b.pages ?? 200) / 17,
            width: `${100 - ((i * 7) % 13)}%`, translate: `${((i * 5) % 9) - 4}px`,
            animationDelay: `${Math.min(900, (books.length - 1 - i) * (thin ? 20 : 70))}ms`,
          }}
        >
          {!thin && <span>{b.title}</span>}
        </li>
      ))}
    </ul>
  );
}

function Wall({ books }: { books: Book[] }) {
  return (
    <ul className={books.length > 6 ? "wall many" : "wall"}>
      {books.map((b) => <li key={b.id}><Cover {...b} lazy={false} /><span className="sr">{b.title}</span></li>)}
    </ul>
  );
}

function Poster({ books, year }: { books: Book[]; year: number }) {
  const [image, setImage] = useState<{ url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    drawPoster(summarize(books, year))
      .then(async (blob) => {
        if (gone) return;
        // data: plutôt que blob: pour respecter la CSP en place.
        const url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
        if (!gone) setImage({ url, file: new File([blob], `wrapped-${year}.png`, { type: "image/png" }) });
      })
      .catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [books, year]);

  const canShare = image && typeof navigator.canShare === "function" && navigator.canShare({ files: [image.file] });
  return (
    <>
      <p>Votre pile de {year}, à garder ou à partager</p>
      {failed && <p role="alert">L’image n’a pas pu être créée.</p>}
      {image && (
        <>
          <img className="poster" src={image.url} alt={`Affiche de la pile de livres lus en ${year}`} />
          <div className="actions">
            {canShare && <button className="primary" onClick={() => { navigator.share({ files: [image.file] }).catch(() => {}); }}>Partager</button>}
            <a className="primary" href={image.url} download={image.file.name}>Enregistrer l’image</a>
          </div>
        </>
      )}
    </>
  );
}
