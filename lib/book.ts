import { z } from "zod";

export const STATUSES = ["lu", "en_cours", "a_lire", "interrompu"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  lu: "Lu",
  en_cours: "En cours",
  a_lire: "À lire",
  interrompu: "Interrompu",
};

export const MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const fields = {
  title: z.string().trim().min(1).max(300),
  author: z.string().trim().max(200),
  status: z.enum(STATUSES),
  rating: z.number().int().min(0).max(5),
  year: z.number().int().min(1900).max(2200),
  month: z.number().int().min(1).max(12),
  pages: z.number().int().min(1).max(20000).nullable(),
  firstYear: z.number().int().min(-3000).max(2200).nullable(),
  movement: z.string().trim().max(100),
  notes: z.string().max(5000),
  coverId: z.number().int().positive().nullable(),
  workKey: z.string().regex(/^OL\d+[WM]$/).nullable(),
  color: z.string().regex(/^#[0-9a-f]{6}$/).nullable(),
};

export const bookInput = z.strictObject(fields);
export const bookPatch = z.strictObject(fields).partial();
export type BookInput = z.infer<typeof bookInput>;
export type BookPatch = z.infer<typeof bookPatch>;
export type Book = BookInput & { id: string; pos: number };

export function century(year: number | null): string | null {
  if (!year || year < 1) return null;
  let n = Math.ceil(year / 100);
  const value = n;
  let roman = "";
  for (const [v, s] of [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]] as const) {
    while (n >= v) { roman += s; n -= v; }
  }
  return `${roman}${value === 1 ? "er" : "e"} siècle`;
}
