import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const books = [
  [92, 22, "#efa94a", 42], [104, 28, "#7d2f22", 34], [96, 18, "#f0e2c6", 46], [108, 25, "#2b7a8c", 36],
] as const;

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", background: "#1a100a", display: "flex", flexDirection: "column", justifyContent: "center" }}>
      {books.map(([w, h, color, x]) => (
        <div key={color} style={{ width: w, height: h, marginLeft: x, marginBottom: 3, borderRadius: 3, background: color }} />
      ))}
    </div>,
    size,
  );
}
