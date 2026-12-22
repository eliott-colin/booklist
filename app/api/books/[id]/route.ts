import { bookPatch } from "@/lib/book";
import { isAuthed } from "@/lib/auth";
import { patchBook, removeBook } from "@/lib/store";

type Context = { params: Promise<{ id: string }> };
const denied = () => Response.json({ error: "Non connecté" }, { status: 401 });

export async function PATCH(request: Request, { params }: Context) {
  if (!(await isAuthed())) return denied();
  const parsed = bookPatch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Données invalides" }, { status: 400 });
  const book = await patchBook((await params).id, parsed.data);
  return book ? Response.json(book) : Response.json({ error: "Livre introuvable" }, { status: 404 });
}

export async function DELETE(_: Request, { params }: Context) {
  if (!(await isAuthed())) return denied();
  await removeBook((await params).id);
  return new Response(null, { status: 204 });
}
