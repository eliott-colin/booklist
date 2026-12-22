import { randomUUID } from "node:crypto";
import { bookInput, type Book } from "@/lib/book";
import { isAuthed } from "@/lib/auth";
import { addBook, listBooks } from "@/lib/store";

const denied = () => Response.json({ error: "Non connecté" }, { status: 401 });

export async function GET() {
  if (!(await isAuthed())) return denied();
  return Response.json(await listBooks(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isAuthed())) return denied();
  const parsed = bookInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Données invalides" }, { status: 400 });
  const book: Book = { ...parsed.data, id: randomUUID(), pos: Date.now() };
  await addBook(book);
  return Response.json(book, { status: 201 });
}
