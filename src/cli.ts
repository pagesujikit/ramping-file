#!/usr/bin/env node
import { access, constants } from "node:fs/promises";
import { execFile } from "node:child_process";
import { parse, join } from "node:path";
import { resizePdf } from "./resize.js";

const kb = (b: number) => `${(b / 1024).toFixed(1)} KB`;

function usage(): never {
  console.error("Usage: document-resizer <file.pdf> <target-size-in-KB>\nExample: document-resizer file.pdf 1000");
  process.exit(2);
}

function hasGhostscript(): Promise<boolean> {
  return new Promise((resolve) => execFile("gs", ["--version"], (err) => resolve(!err)));
}

async function main() {
  const [file, sizeArg, ...extra] = process.argv.slice(2);
  if (!file || !sizeArg || extra.length) usage();

  const targetKb = Number(sizeArg);
  if (!Number.isFinite(targetKb) || targetKb <= 0) {
    console.error(`Invalid size "${sizeArg}": expected a positive number of KB.`);
    process.exit(2);
  }

  try {
    await access(file, constants.R_OK);
  } catch {
    console.error(`Cannot read file: ${file}`);
    process.exit(1);
  }

  const { dir, name, ext } = parse(file);
  if (ext.toLowerCase() !== ".pdf") {
    console.error("Only .pdf files are supported.");
    process.exit(1);
  }

  if (!(await hasGhostscript())) {
    console.error("Ghostscript (gs) is required. Install it with: brew install ghostscript");
    process.exit(1);
  }

  const output = join(dir, `${name}-resized${ext}`);
  const targetBytes = Math.floor(targetKb * 1024);

  const result = await resizePdf(file, output, targetBytes, (level, bytes) =>
    console.log(`  tried ${level.dpi} dpi / q${level.jpegQuality} -> ${kb(bytes)}`),
  );

  if (result.ok) {
    console.log(`Done: ${kb(result.originalBytes)} -> ${kb(result.finalBytes)}\nSaved to ${output}`);
  } else {
    console.error(
      `Could not reach ${kb(targetBytes)}. Smallest achieved: ${kb(result.finalBytes)}\nSaved to ${output}`,
    );
    process.exit(3);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
