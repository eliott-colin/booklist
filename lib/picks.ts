import type { Book } from "./book";

export type MonthlyPick = {
  month: string; // AAAA-MM
  title: string; author: string; why: string;
  coverId: number | null; workKey: string; pages: number; firstYear: number;
};

// Sélection faite à la main d'après les notes de 2026. Pour continuer, ajouter des lignes.
const PICKS: MonthlyPick[] = [
  { month: "2026-12", title: "Hamaguri", author: "Aki Shimazaki", why: "La suite de « Tsubaki », la même histoire vue par quelqu’un d’autre.", coverId: 3129161, workKey: "OL5980505W", pages: 111, firstYear: 2000 },
  { month: "2027-01", title: "Le Joueur d’échecs", author: "Stefan Zweig", why: "Bref et obsessionnel, comme « Lettre d’une inconnue ».", coverId: 11009993, workKey: "OL28429W", pages: 88, firstYear: 1943 },
  { month: "2027-02", title: "La Décision", author: "Karine Tuil", why: "Une juge antiterroriste face à un choix impossible. Ses romans vous réussissent.", coverId: 15591802, workKey: "OL28595225W", pages: 304, firstYear: 2022 },
  { month: "2027-03", title: "La Place", author: "Annie Ernaux", why: "Le livre du père, après « Une femme », celui de la mère.", coverId: 10378291, workKey: "OL102394W", pages: 113, firstYear: 1983 },
  { month: "2027-04", title: "Léviathan", author: "Paul Auster", why: "Une amitié, une disparition, une enquête, dans l’esprit de « Moon Palace ».", coverId: 991525, workKey: "OL1682158W", pages: 309, firstYear: 1992 },
  { month: "2027-05", title: "L’Enfant perdue", author: "Elena Ferrante", why: "Le dernier tome de « L’Amie prodigieuse », pour savoir comment tout finit.", coverId: 11299495, workKey: "OL17264238W", pages: 544, firstYear: 2014 },
  { month: "2027-06", title: "L’Adversaire", author: "Emmanuel Carrère", why: "Une affaire réelle, courte et glaçante, pour qui aime les romans de Karine Tuil.", coverId: 968775, workKey: "OL2735611W", pages: 221, firstYear: 2000 },
  { month: "2027-07", title: "Chanson douce", author: "Leïla Slimani", why: "Encore plus tendu que « Dans le jardin de l’ogre ».", coverId: 13099687, workKey: "OL20051787W", pages: 228, firstYear: 2016 },
  { month: "2027-08", title: "Stupeur et tremblements", author: "Amélie Nothomb", why: "Après « Mercure », son récit le plus drôle, dans une entreprise japonaise.", coverId: 975611, workKey: "OL1724584W", pages: 144, firstYear: 1999 },
  { month: "2027-09", title: "Candide", author: "Voltaire", why: "Le même esprit que « Zadig », en plus féroce.", coverId: null, workKey: "OL100672W", pages: 152, firstYear: 1759 },
  { month: "2027-10", title: "L’Enfant de sable", author: "Tahar Ben Jelloun", why: "Une identité cachée toute une vie, par l’auteur de « L’Insomniaque ».", coverId: 963377, workKey: "OL456668W", pages: 208, firstYear: 1985 },
  { month: "2027-11", title: "Charlotte", author: "David Foenkinos", why: "Un autre visage de l’auteur de « Je suis drôle », grave et bouleversant.", coverId: 10438180, workKey: "OL20000291W", pages: 220, firstYear: 2014 },
  { month: "2027-12", title: "L’Étranger", author: "Albert Camus", why: "Un classique court et sec, loin des longs romans que vous refermez.", coverId: 15152916, workKey: "OL1230613W", pages: 143, firstYear: 1942 },
];

export const pickFor = (year: number, month: number) =>
  PICKS.find((p) => p.month === `${year}-${String(month).padStart(2, "0")}`);

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\d]+/gu, " ").trim().toLowerCase();

export const ownedPick = (books: Book[], pick: MonthlyPick) =>
  books.some((b) => b.workKey === pick.workKey || plain(b.title) === plain(pick.title));
