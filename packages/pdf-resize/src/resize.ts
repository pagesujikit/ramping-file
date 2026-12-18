import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, rm } from "node:fs/promises";
import { gsArgs, shrinkToTarget, type Level } from "./levels.ts";

const run = promisify(execFile);

export interface ResizeResult {
  ok: boolean;
  originalBytes: number;
  finalBytes: number;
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
  const original = await readFile(input);
  const tmp = `${output}.tmp.pdf`;
  try {
    const { ok, data } = await shrinkToTarget(
      original,
      targetBytes,
      async (level) => {
        await run("gs", gsArgs(input, tmp, level), { maxBuffer: 64 * 1024 * 1024 });
        return readFile(tmp);
      },
      onAttempt,
    );
    await writeFile(output, data);
    return { ok, originalBytes: original.length, finalBytes: data.length };
  } finally {
    await rm(tmp, { force: true });
  }
}
