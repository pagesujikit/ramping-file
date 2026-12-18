#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join } from 'node:path';
import { select } from '@inquirer/prompts';
import sharp from 'sharp';
import { fitToSize, type Encoder } from './compress.ts';

const [input, kbArg] = process.argv.slice(2);
const targetKb = Number(kbArg);
if (!input || !Number.isFinite(targetKb) || targetKb <= 0) {
  console.error('Usage: node src/cli.ts <image> <target-kb>');
  process.exit(1);
}

const EXTS = ['jpg', 'jpeg', 'webp', 'png'] as const;
type OutExt = (typeof EXTS)[number];
const toFormat = (e: OutExt) => (e === 'jpg' || e === 'jpeg' ? 'jpeg' : e);

const inputExt = extname(input).slice(1).toLowerCase();
const inputOut: OutExt = (EXTS as readonly string[]).includes(inputExt) ? (inputExt as OutExt) : 'jpg';

// Optional 3rd arg skips the picker: node src/cli.ts image.jpeg 500 webp
let outExt: OutExt = inputOut;
const extArg = process.argv[4]?.toLowerCase().replace(/^\./, '');
if (extArg && (EXTS as readonly string[]).includes(extArg)) {
  outExt = extArg as OutExt;
} else if (process.stdin.isTTY) {
  outExt = await select<OutExt>({
    message: `Which format do you want to export "${basename(input)}" as?`,
    choices: EXTS.map((e) => ({ name: e.toUpperCase(), value: e })),
    default: inputOut,
  });
}
const format = toFormat(outExt);
const inputFormat = toFormat(inputOut);
const ext = `.${outExt.toUpperCase()}`;
const buffer = await readFile(input);
const { width = 1, height = 1 } = await sharp(buffer).metadata();
const targetBytes = targetKb * 1024;

const encode: Encoder = async (scale, quality) => {
  let img = sharp(buffer).rotate();
  if (scale < 1) {
    img = img.resize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
  }
  if (format === 'jpeg') img = img.flatten({ background: '#fff' }).jpeg({ quality: Math.round(quality * 100) });
  else if (format === 'webp') img = img.webp({ quality: Math.round(quality * 100) });
  else img = img.png({ compressionLevel: 9 });
  return new Blob([new Uint8Array(await img.toBuffer())]);
};

if (format === inputFormat && buffer.length <= targetBytes) {
  console.log(`Already ${(buffer.length / 1024).toFixed(1)} KB, nothing to do.`);
  process.exit(0);
}

const result = await fitToSize(encode, targetBytes, { lossy: format !== 'png' });
if (!result) {
  console.error(`Could not fit under ${targetKb} KB.`);
  process.exit(1);
}

const out = join(dirname(input), `${basename(input, extname(input))}-${targetKb}kb${ext}`);
await writeFile(out, new Uint8Array(await result.blob.arrayBuffer()));
console.log(`${out}  ${(result.blob.size / 1024).toFixed(1)} KB (scale ${result.scale.toFixed(2)}, quality ${result.quality.toFixed(2)})`);
