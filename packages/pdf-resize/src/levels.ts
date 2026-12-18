// Shared by the command line (native Ghostscript) and the website (WebAssembly).
// Must not import anything from Node.
/** Compression levels, from gentlest to most aggressive. */
export interface Level {
  dpi: number;
  jpegQuality: number;
}

export const LEVELS: Level[] = [
  { dpi: 200, jpegQuality: 85 },
  { dpi: 150, jpegQuality: 75 },
  { dpi: 120, jpegQuality: 65 },
  { dpi: 96, jpegQuality: 55 },
  { dpi: 72, jpegQuality: 45 },
  { dpi: 60, jpegQuality: 35 },
  { dpi: 48, jpegQuality: 28 },
  { dpi: 36, jpegQuality: 20 },
  { dpi: 24, jpegQuality: 15 },
];

export function gsArgs(input: string, output: string, level: Level): string[] {
  const { dpi, jpegQuality } = level;
  return [
    "-sDEVICE=pdfwrite",
    "-dCompatibilityLevel=1.4",
    "-dNOPAUSE",
    "-dBATCH",
    "-dQUIET",
    "-dDetectDuplicateImages=true",
    "-dCompressFonts=true",
    "-dSubsetFonts=true",
    "-dDownsampleColorImages=true",
    "-dDownsampleGrayImages=true",
    "-dDownsampleMonoImages=true",
    "-dColorImageDownsampleType=/Bicubic",
    "-dGrayImageDownsampleType=/Bicubic",
    `-dColorImageResolution=${dpi}`,
    `-dGrayImageResolution=${dpi}`,
    `-dMonoImageResolution=${Math.max(dpi * 2, 150)}`,
    "-dAutoFilterColorImages=false",
    "-dAutoFilterGrayImages=false",
    "-dColorImageFilter=/DCTEncode",
    "-dGrayImageFilter=/DCTEncode",
    // QFactor: lower = better quality. Map quality (1-100) to roughly 0.1–2.4.
    `-sOutputFile=${output}`,
    "-c",
    `<< /ColorACSImageDict << /QFactor ${qfactor(jpegQuality)} /Blend 1 /HSamples [2 1 1 2] /VSamples [2 1 1 2] >> /GrayACSImageDict << /QFactor ${qfactor(jpegQuality)} /Blend 1 /HSamples [1 1 1 1] /VSamples [1 1 1 1] >> >> setdistillerparams`,
    "-f",
    input,
  ];
}

function qfactor(quality: number): string {
  // Rough inverse of JPEG quality: 100 -> 0.1, 15 -> ~2.4
  return (0.1 + ((100 - quality) / 85) * 2.3).toFixed(2);
}

export interface ShrinkResult {
  ok: boolean;
  data: Uint8Array;
}

/**
 * Tries each level until the output is <= targetBytes. If none fits, returns the
 * smallest output, or the original when nothing got smaller.
 */
export async function shrinkToTarget(
  original: Uint8Array,
  targetBytes: number,
  compress: (level: Level) => Promise<Uint8Array>,
  onAttempt?: (level: Level, bytes: number) => void,
): Promise<ShrinkResult> {
  if (original.length <= targetBytes) return { ok: true, data: original };

  let best = original;
  for (const level of LEVELS) {
    const data = await compress(level);
    onAttempt?.(level, data.length);
    if (data.length <= targetBytes) return { ok: true, data };
    if (data.length < best.length) best = data;
  }
  return { ok: false, data: best };
}
