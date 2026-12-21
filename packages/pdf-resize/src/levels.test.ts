import { describe, expect, it } from 'vitest';
import { gsArgs, LEVELS, shrinkToTarget } from './levels';

const sized = (sizes: number[]) => {
  let i = 0;
  return async () => new Uint8Array(sizes[i++] ?? sizes.at(-1)!);
};

describe('shrinkToTarget', () => {
  it('returns the original untouched when it already fits', async () => {
    const original = new Uint8Array(50);
    let calls = 0;
    const r = await shrinkToTarget(original, 100, async () => (calls++, new Uint8Array(1)));
    expect(r).toMatchObject({ ok: true, data: original });
    expect(calls).toBe(0);
  });

  it('stops at the first level that fits', async () => {
    const tried: number[] = [];
    const r = await shrinkToTarget(new Uint8Array(1000), 300, sized([600, 250, 100]), (level) =>
      tried.push(level.dpi),
    );
    expect(r.ok).toBe(true);
    expect(r.data.length).toBe(250);
    expect(tried).toEqual([LEVELS[0].dpi, LEVELS[1].dpi]);
  });

  it('keeps the smallest result when the target is unreachable', async () => {
    const r = await shrinkToTarget(new Uint8Array(1000), 10, sized([600, 400, 500]));
    expect(r.ok).toBe(false);
    expect(r.data.length).toBe(400);
  });

  it('never returns something larger than the original', async () => {
    const original = new Uint8Array(1000);
    const r = await shrinkToTarget(original, 10, sized([2000]));
    expect(r).toMatchObject({ ok: false, data: original });
  });
});

describe('gsArgs', () => {
  it('passes the level resolution and file names to Ghostscript', () => {
    const args = gsArgs('in.pdf', 'out.pdf', LEVELS[1]);
    expect(args).toContain('-dColorImageResolution=150');
    expect(args).toContain('-sOutputFile=out.pdf');
    expect(args.slice(-2)).toEqual(['-f', 'in.pdf']);
  });
});
