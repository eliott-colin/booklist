"use client";
import { useState } from "react";
import { clothFor, inkOn } from "@/lib/color";
import { coverUrl } from "@/lib/openlibrary";

type Props = { title: string; author: string; coverId: number | null; size?: "M" | "L"; lazy?: boolean };

// Couverture Open Library, ou reliure dessinée quand il n'y en a pas.
export default function Cover({ title, author, coverId, size = "M", lazy = true }: Props) {
  const [failed, setFailed] = useState<number | null>(null);
  if (coverId && failed !== coverId) {
    return (
      <img className="cover" src={coverUrl(coverId, size)} alt="" loading={lazy ? "lazy" : "eager"} onError={() => setFailed(coverId)} />
    );
  }
  const cloth = clothFor(title);
  return (
    <span className="cover cloth" style={{ background: cloth, color: inkOn(cloth) }} aria-hidden="true">
      <b>{title}</b>
      <i>{author}</i>
    </span>
  );
}
