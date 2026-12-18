import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { stat, copyFile, rm } from "node:fs/promises";

const run = promisify(execFile);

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

async function gs(input: string, output: string, level: Level): Promise<void> {
  const { dpi, jpegQuality } = level;
  const args = [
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
  await run("gs", args, { maxBuffer: 64 * 1024 * 1024 });
}

function qfactor(quality: number): string {
  // Rough inverse of JPEG quality: 100 -> 0.1, 15 -> ~2.4
  return (0.1 + ((100 - quality) / 85) * 2.3).toFixed(2);
}

export interface ResizeResult {
  ok: boolean;
  originalBytes: number;
  finalBytes: number;
  level?: Level;
}

/**
 * Shrink `input` until it is <= targetBytes. Writes to `output`.
 * If the target can't be reached, writes the smallest result achieved and returns ok=false.
 */
export async function resizePdf(
  input: string,
  output: string,
  targetBytes: number,
  onAttempt?: (level: Level, bytes: number) => void,
): Promise<ResizeResult> {
  const originalBytes = (await stat(input)).size;
  if (originalBytes <= targetBytes) {
    if (input !== output) await copyFile(input, output);
    return { ok: true, originalBytes, finalBytes: originalBytes };
  }

  const tmp = `${output}.tmp.pdf`;
  let best: { bytes: number; level: Level } | undefined;

  try {
    for (const level of LEVELS) {
      await gs(input, tmp, level);
      const bytes = (await stat(tmp)).size;
      onAttempt?.(level, bytes);

      if (!best || bytes < best.bytes) {
        best = { bytes, level };
        await copyFile(tmp, output);
      }
      if (bytes <= targetBytes) {
        return { ok: true, originalBytes, finalBytes: bytes, level };
      }
    }
  } finally {
    await rm(tmp, { force: true });
  }

  // Never leave a result larger than the original.
  if (best && best.bytes >= originalBytes) {
    await copyFile(input, output);
    return { ok: false, originalBytes, finalBytes: originalBytes };
  }
  return { ok: false, originalBytes, finalBytes: best!.bytes, level: best!.level };
}
