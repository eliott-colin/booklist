import { MONTHS, type Book } from "./book";
import { clothFor, inkOn } from "./color";

export const bookColor = (b: Book) => b.color ?? clothFor(b.title);
export const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export const joinFr = (items: string[]) => new Intl.ListFormat("fr", { type: "conjunction" }).format(items);

function leaders<K>(books: Book[], keyOf: (b: Book) => K): { keys: K[]; count: number } {
  const counts = new Map<K, number>();
  for (const b of books) counts.set(keyOf(b), (counts.get(keyOf(b)) ?? 0) + 1);
  const count = Math.max(0, ...counts.values());
  return { keys: [...counts].filter(([, n]) => n === count).map(([k]) => k), count };
}

export function summarize(all: Book[], year: number) {
  const inYear = all
    .filter((b) => b.year === year && b.status !== "a_lire")
    .sort((a, b) => a.month - b.month || a.pos - b.pos);
  const read = inYear.filter((b) => b.status === "lu");
  const rated = read.filter((b) => b.rating > 0);
  const pages = read.reduce((n, b) => n + (b.pages ?? 0), 0);
  const months = leaders(read, (b) => b.month);
  const authors = leaders(read.filter((b) => b.author), (b) => b.author);
  const dated = read.filter((b) => b.firstYear !== null).sort((a, b) => a.firstYear! - b.firstYear!);
  const best = Math.max(0, ...rated.map((b) => b.rating));
  return {
    year,
    read,
    pages,
    unknownPages: read.filter((b) => !b.pages).length,
    // Deux pages par feuille, environ 0,1 mm par feuille.
    centimeters: Math.round((pages / 2) * 0.01),
    longest: read.filter((b) => b.pages).sort((a, b) => b.pages! - a.pages!)[0],
    average: rated.length ? rated.reduce((n, b) => n + b.rating, 0) / rated.length : 0,
    month: { names: months.keys.map((m) => MONTHS[m - 1].toLowerCase()), count: months.count, books: read.filter((b) => months.keys.includes(b.month)) },
    author: { names: authors.keys, count: authors.count, books: read.filter((b) => authors.keys.includes(b.author)) },
    best,
    favorites: rated.filter((b) => b.rating === best),
    oldest: dated[0],
    newest: dated.at(-1),
    stopped: inYear.filter((b) => b.status === "interrompu"),
  };
}
export type Summary = ReturnType<typeof summarize>;

// Image verticale de la pile de l'année, dessinée dans le navigateur.
export async function drawPoster(s: Summary): Promise<Blob> {
  await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  const serif = `${css.getPropertyValue("--font-serif") || "Georgia"}, serif`;
  const sans = `${css.getPropertyValue("--font-sans") || "Arial"}, sans-serif`;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#1a100a";
  c.fillRect(0, 0, 1080, 1920);
  const lamp = c.createRadialGradient(780, -80, 0, 780, -80, 1000);
  lamp.addColorStop(0, "rgba(239,169,74,.5)");
  lamp.addColorStop(1, "rgba(239,169,74,0)");
  c.fillStyle = lamp;
  c.fillRect(0, 0, 1080, 1920);

  c.fillStyle = "#f3e7cf";
  c.font = `600 104px ${serif}`;
  c.fillText(`${s.read.length} ${s.read.length > 1 ? "livres lus" : "livre lu"}`, 90, 210);
  c.fillStyle = "#efa94a";
  c.fillText(`en ${s.year}`, 90, 325);
  c.fillStyle = "#c9b290";
  c.font = `500 40px ${sans}`;
  const lines = [
    s.pages > 0 && `${nf.format(s.pages)} pages`,
    s.average > 0 && `${nf.format(s.average)} étoiles en moyenne`,
    s.author.count > 1 && s.author.names.length === 1 && `${s.author.names[0]}, ${s.author.count} fois`,
  ].filter((l): l is string => Boolean(l));
  lines.forEach((l, i) => c.fillText(l, 90, 405 + i * 56, 900));

  const floor = 1780;
  const room = floor - 590;
  const raw = s.read.map((b) => 31 + (b.pages ?? 200) / 17);
  const scale = Math.min(2, room / raw.reduce((a, b) => a + b, 0));
  let y = floor;
  c.textBaseline = "middle";
  s.read.forEach((b, i) => {
    const h = raw[i] * scale;
    const w = 780 - ((i * 37) % 90);
    const x = 150 + ((i * 53) % 60) - 30;
    y -= h;
    c.fillStyle = bookColor(b);
    c.fillRect(x, y, w, h - 1.5);
    const shade = c.createLinearGradient(0, y, 0, y + h);
    shade.addColorStop(0, "rgba(255,255,255,.18)");
    shade.addColorStop(0.3, "rgba(255,255,255,0)");
    shade.addColorStop(1, "rgba(0,0,0,.32)");
    c.fillStyle = shade;
    c.fillRect(x, y, w, h - 1.5);
    c.fillStyle = inkOn(bookColor(b));
    c.font = `600 ${Math.min(34, h * 0.66)}px ${serif}`;
    c.fillText(b.title, x + 26, y + h / 2, w - 52);
  });
  const shelf = c.createLinearGradient(0, floor, 0, floor + 46);
  shelf.addColorStop(0, "#8d5036");
  shelf.addColorStop(1, "#351a10");
  c.fillStyle = shelf;
  c.fillRect(0, floor, 1080, 46);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Image impossible"))), "image/png"),
  );
}
