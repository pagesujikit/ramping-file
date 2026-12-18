/** Encodes the image at a given scale (0..1) and quality (0..1). */
export type Encoder = (scale: number, quality: number) => Promise<Blob>;

export interface FitResult {
  blob: Blob;
  scale: number;
  quality: number;
}

export interface FitOptions {
  /** true for JPEG/WebP (quality knob works); false for PNG (scale only). */
  lossy: boolean;
}

const MIN_QUALITY = 0.05;
const MAX_QUALITY = 1;
const MIN_SCALE = 0.02;
const QUALITY_STEPS = 8;

/**
 * Finds the largest-looking encoding whose size is <= targetBytes.
 * Lossy: binary-search quality at full size; if even the lowest quality is
 * too big, shrink dimensions and retry. PNG: binary-search scale only.
 * Returns null if nothing fits.
 */
export async function fitToSize(
  encode: Encoder,
  targetBytes: number,
  { lossy }: FitOptions,
): Promise<FitResult | null> {
  return lossy ? fitLossy(encode, targetBytes) : fitByScale(encode, targetBytes, 1);
}

async function fitLossy(encode: Encoder, target: number): Promise<FitResult | null> {
  let scale = 1;
  while (scale >= MIN_SCALE) {
    const top = await encode(scale, MAX_QUALITY);
    if (top.size <= target) return { blob: top, scale, quality: MAX_QUALITY };

    const floor = await encode(scale, MIN_QUALITY);
    if (floor.size <= target) {
      let lo = MIN_QUALITY;
      let hi = MAX_QUALITY;
      let best: FitResult = { blob: floor, scale, quality: lo };
      for (let i = 0; i < QUALITY_STEPS; i++) {
        const mid = (lo + hi) / 2;
        const blob = await encode(scale, mid);
        if (blob.size <= target) {
          best = { blob, scale, quality: mid };
          lo = mid;
        } else {
          hi = mid;
        }
      }
      return best;
    }

    // Size scales roughly with pixel count, i.e. scale². Aim a bit under.
    const ratio = Math.sqrt(target / floor.size) * 0.95;
    scale *= Math.min(ratio, 0.9);
  }
  return null;
}

async function fitByScale(encode: Encoder, target: number, quality: number): Promise<FitResult | null> {
  const full = await encode(1, quality);
  if (full.size <= target) return { blob: full, scale: 1, quality };

  let lo = MIN_SCALE;
  let hi = 1;
  let best: FitResult | null = null;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    const blob = await encode(mid, quality);
    if (blob.size <= target) {
      best = { blob, scale: mid, quality };
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return best;
}
