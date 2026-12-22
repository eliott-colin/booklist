import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Redis } from "@upstash/redis";
import seed from "@/data/seed.json";
import type { Book, BookPatch } from "./book";

const KEY = "booklist:books";
const SEEDED = "booklist:seeded";

export const hasRedis = Boolean(
  (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
    (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN),
);
// Le système de fichiers de Vercel n'est pas persistant : le fichier local n'y est jamais utilisé.
export const storeReady = hasRedis || !process.env.VERCEL;

let client: Redis | undefined;
export const redis = () => (client ??= Redis.fromEnv());

const FILE = path.join(process.cwd(), ".data", "books.json");

async function readFile(): Promise<Record<string, Book>> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return Object.fromEntries((seed as Book[]).map((b) => [b.id, b]));
  }
}

// Les écritures locales passent l'une après l'autre pour ne pas s'écraser.
let queue: Promise<unknown> = Promise.resolve();
function mutateFile<T>(change: (all: Record<string, Book>) => T): Promise<T> {
  const run = queue.then(async () => {
    const all = await readFile();
    const result = change(all);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(`${FILE}.tmp`, JSON.stringify(all, null, 1));
    await fs.rename(`${FILE}.tmp`, FILE);
    return result;
  });
  queue = run.catch(() => {});
  return run;
}

async function ensureSeeded() {
  if (await redis().exists(SEEDED)) return;
  const tx = redis().multi();
  for (const book of seed as Book[]) tx.hsetnx(KEY, book.id, book);
  tx.set(SEEDED, 1);
  await tx.exec();
}

export async function listBooks(): Promise<Book[]> {
  if (!hasRedis) return Object.values(await readFile());
  await ensureSeeded();
  return Object.values((await redis().hgetall<Record<string, Book>>(KEY)) ?? {});
}

export async function addBook(book: Book): Promise<void> {
  if (hasRedis) await redis().hset(KEY, { [book.id]: book });
  else await mutateFile((all) => { all[book.id] = book; });
}

export async function patchBook(id: string, patch: BookPatch): Promise<Book | null> {
  if (!hasRedis) {
    return mutateFile((all) => (Object.hasOwn(all, id) ? (all[id] = { ...all[id], ...patch }) : null));
  }
  const current = await redis().hget<Book>(KEY, id);
  if (!current) return null;
  const next = { ...current, ...patch };
  await redis().hset(KEY, { [id]: next });
  return next;
}

export async function removeBook(id: string): Promise<void> {
  if (hasRedis) await redis().hdel(KEY, id);
  else await mutateFile((all) => { delete all[id]; });
}
