import { describe, expect, it } from 'vitest';
import { fitToSize, type Encoder } from './compress';

// Fake encoder: size = 1,000,000 * scale² * (0.1 + 0.9 * quality) bytes (lossy)
const lossyEncoder: Encoder = async (scale, quality) =>
  new Blob([new Uint8Array(Math.round(1_000_000 * scale * scale * (0.1 + 0.9 * quality)))]);
const pngEncoder: Encoder = async (scale) =>
  new Blob([new Uint8Array(Math.round(1_000_000 * scale * scale))]);

describe('fitToSize', () => {
  it('lossy: lands under and close to the target using quality only', async () => {
    const target = 500_000;
    const r = await fitToSize(lossyEncoder, target, { lossy: true });
    expect(r).not.toBeNull();
    expect(r!.blob.size).toBeLessThanOrEqual(target);
    expect(r!.blob.size).toBeGreaterThan(target * 0.97);
    expect(r!.scale).toBe(1);
  });

  it('lossy: shrinks dimensions when quality alone cannot reach the target', async () => {
    const target = 20_000; // below the 100,000 floor at scale 1
    const r = await fitToSize(lossyEncoder, target, { lossy: true });
    expect(r).not.toBeNull();
    expect(r!.scale).toBeLessThan(1);
    expect(r!.blob.size).toBeLessThanOrEqual(target);
  });

  it('keeps original quality when it already fits', async () => {
    const r = await fitToSize(lossyEncoder, 5_000_000, { lossy: true });
    expect(r!.scale).toBe(1);
    expect(r!.quality).toBe(1);
  });

  it('png: scales dimensions to fit', async () => {
    const target = 250_000;
    const r = await fitToSize(pngEncoder, target, { lossy: false });
    expect(r).not.toBeNull();
    expect(r!.blob.size).toBeLessThanOrEqual(target);
    expect(r!.blob.size).toBeGreaterThan(target * 0.97);
  });

  it('returns null when impossible', async () => {
    const r = await fitToSize(pngEncoder, 1, { lossy: false });
    expect(r).toBeNull();
  });
});
