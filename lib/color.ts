// Teintes de toile de reliure, pour les livres sans couverture.
const CLOTHS = ["#6d2b20", "#23606f", "#8a6a2f", "#3f4f38", "#7b3b4a", "#38405c", "#a65c2e", "#5a4a3c"];

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const clothFor = (title: string) => CLOTHS[hash(title) % CLOTHS.length];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function inkOn(hex: string): string {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? "#1d120a" : "#f8edd8";
}

// Couleur dominante d'une couverture, avec une prime à la saturation.
export function coverColor(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => resolve(null), 6000);
    const done = (value: string | null) => { clearTimeout(timer); resolve(value); };
    image.crossOrigin = "anonymous";
    image.onerror = () => done(null);
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 32;
        canvas.height = 48;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0, 32, 48);
        const { data } = context.getImageData(0, 0, 32, 48);
        const bins = new Map<number, [number, number, number, number]>();
        for (let i = 0; i < data.length; i += 4) {
          const key = ((data[i] >> 5) << 6) | ((data[i + 1] >> 5) << 3) | (data[i + 2] >> 5);
          const bin = bins.get(key) ?? [0, 0, 0, 0];
          bin[0]++; bin[1] += data[i]; bin[2] += data[i + 1]; bin[3] += data[i + 2];
          bins.set(key, bin);
        }
        let best = "", top = -1;
        for (const [n, r, g, b] of bins.values()) {
          const c = [r / n, g / n, b / n];
          const score = n * (0.25 + (Math.max(...c) - Math.min(...c)) / 255);
          if (score > top) {
            top = score;
            best = "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
          }
        }
        done(best || null);
      } catch {
        done(null);
      }
    };
    image.src = url;
  });
}
