import { signature } from "./data";

export interface SignatureSet {
  white: string;
  gold: string;
  ink: string;
}

let cached: SignatureSet | null = null;

async function waitForCaveat(maxMs = 2500): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await Promise.race([
      document.fonts.load('700 72px "Caveat"'),
      new Promise<void>((resolve) => setTimeout(resolve, maxMs)),
    ]);
  } catch {
    // fallback gracefully if font loading rejects
  }
}

function renderSigDataUrl(text: string, color: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = 150;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(28, 102);
  ctx.rotate(-0.035);
  ctx.font = '700 84px "Caveat", cursive, serif';
  ctx.fillStyle = color;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, 0, 0);

  // Subtle handwritten flourish underline
  const metrics = ctx.measureText(text);
  const w = Math.min(metrics.width, 490);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.moveTo(4, 14);
  ctx.quadraticCurveTo(w * 0.48, 4, w * 0.96, 12);
  ctx.stroke();
  ctx.restore();

  return canvas.toDataURL("image/png");
}

export async function generateSignatures(): Promise<SignatureSet> {
  if (cached) return cached;
  await waitForCaveat(2500);
  const label = signature.text || "Signature";
  cached = {
    white: renderSigDataUrl(label, "#ffffff"),
    gold: renderSigDataUrl(label, "#e9d6aa"),
    ink: renderSigDataUrl(label, "#1d2547"),
  };
  return cached;
}

export function getSignatures(): SignatureSet {
  if (!cached) {
    const label = signature.text || "Signature";
    cached = {
      white: renderSigDataUrl(label, "#ffffff"),
      gold: renderSigDataUrl(label, "#e9d6aa"),
      ink: renderSigDataUrl(label, "#1d2547"),
    };
  }
  return cached;
}
