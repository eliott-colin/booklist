// Appels faits depuis le navigateur : Open Library autorise CORS et la limite de débit
// s'applique ainsi à l'utilisateur, pas aux adresses partagées de Vercel.
const API = "https://openlibrary.org";

export type Found = {
  workKey: string | null;
  title: string;
  author: string;
  coverId: number | null;
  firstYear: number | null;
  pages: number | null;
};

type Doc = {
  key: string;
  title: string;
  author_name?: string[];
  author_alternative_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  number_of_pages_median?: number;
  editions?: { docs?: { title?: string; cover_i?: number; language?: string[] }[] };
};

export const coverUrl = (id: number, size: "S" | "M" | "L") =>
  `https://covers.openlibrary.org/b/id/${id}-${size}.jpg`;

const isLatin = (s: string) => /^[\p{Script=Latin}\p{P}\p{Zs}\p{M}]+$/u.test(s);

function authorOf(doc: Doc): string {
  const name = doc.author_name?.[0]?.trim() ?? "";
  if (!name || isLatin(name)) return name;
  return doc.author_alternative_name?.find((n) => isLatin(n) && n.trim().includes(" ")) ?? name;
}

// « L'occupation Annie Ernaux » ne renvoie rien, « occupation Annie Ernaux » trouve le livre.
export const cleanQuery = (q: string) =>
  q.replace(/(^|\s)(?:qu|[cdjlmnst])['’]/giu, "$1").replace(/[:"()[\]{}^~*?\\/!+-]/g, " ").replace(/\s+/g, " ").trim();

export async function searchBooks(input: string, signal: AbortSignal): Promise<Found[]> {
  const digits = input.replace(/[\s-]/g, "");
  const q = /^(\d{9}[\dXx]|\d{13})$/.test(digits) ? `isbn:${digits}` : cleanQuery(input);
  if (!q) return [];
  const params = new URLSearchParams({
    q,
    lang: "fr",
    limit: "12",
    fields:
      "key,title,author_name,author_alternative_name,cover_i,first_publish_year,number_of_pages_median,editions,editions.title,editions.cover_i,editions.language",
  });
  const response = await fetch(`${API}/search.json?${params}`, { signal });
  if (!response.ok) throw new Error(`Open Library ${response.status}`);
  const { docs } = (await response.json()) as { docs: Doc[] };
  return docs.map((doc) => {
    const edition = doc.editions?.docs?.[0];
    const french = edition?.language?.includes("fre") ? edition : undefined;
    return {
      workKey: doc.key.match(/OL\d+[WM]$/)?.[0] ?? null,
      title: (french?.title ?? doc.title).trim(),
      author: authorOf(doc),
      coverId: [french?.cover_i, doc.cover_i, edition?.cover_i].find((id) => id && id > 0) ?? null,
      firstYear: doc.first_publish_year ?? null,
      pages: doc.number_of_pages_median || null,
    };
  });
}

export async function workDetails(key: string, signal: AbortSignal) {
  const isWork = key.endsWith("W");
  const get = async (url: string) => {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Open Library ${response.status}`);
    return response.json();
  };
  const [work, editions] = await Promise.all([
    get(`${API}/${isWork ? "works" : "books"}/${key}.json`),
    isWork ? get(`${API}/works/${key}/editions.json?limit=60`) : { entries: [] },
  ]);
  const raw = typeof work.description === "string" ? work.description : work.description?.value;
  type Edition = { covers?: number[]; languages?: { key: string }[] };
  const rank = (e: Edition) => (e.languages?.some((l) => l.key === "/languages/fre") ? 0 : 1);
  const covers = (editions.entries as Edition[])
    .sort((a, b) => rank(a) - rank(b))
    .flatMap((e) => e.covers?.slice(0, 1) ?? [])
    .concat((work.covers as number[] | undefined) ?? [])
    .filter((id) => id > 0);
  return {
    description: typeof raw === "string" ? raw.split(/\r?\n-{3,}|\(\[source/i)[0].trim() : "",
    covers: [...new Set(covers)].slice(0, 18),
  };
}
