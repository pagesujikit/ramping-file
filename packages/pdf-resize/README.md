# document-resizer

A small command-line tool that shrinks a PDF to a target size in KB.

It uses [Ghostscript](https://www.ghostscript.com/) to recompress the PDF, trying progressively more aggressive settings until the file fits under the size you asked for.

## Requirements

- **Node.js** 18 or newer
- **pnpm** (the project pins `pnpm@10.28.1`)
- **Ghostscript** (`gs` must be on your `PATH`)

Install Ghostscript:

```bash
brew install ghostscript          # macOS
sudo apt install ghostscript      # Debian / Ubuntu
sudo dnf install ghostscript      # RHEL / Fedora
apk add ghostscript               # Alpine
```

Check it with `gs --version` (9.5 or newer is recommended).

## Setup

```bash
pnpm install
pnpm build
```

## Usage

```bash
./document-resizer <file.pdf> <target-size-in-KB>
```

Example, shrinking a PDF to about 1 MB:

```bash
./document-resizer report.pdf 1000
```

You can also run the compiled file directly:

```bash
node dist/cli.js report.pdf 1000
```

The result is written next to the input file as `<name>-resized.pdf`. The original is never modified.

### Example output

```
  tried 200 dpi / q85 -> 4210.3 KB
  tried 150 dpi / q75 -> 2388.9 KB
  tried 120 dpi / q65 -> 940.2 KB
Done: 6120.5 KB -> 940.2 KB
Saved to report-resized.pdf
```

### Exit codes

| Code | Meaning |
| ---- | ------- |
| 0 | Success, the file is at or under the target size |
| 1 | Unreadable file, unsupported file type, or Ghostscript missing |
| 2 | Bad arguments (missing values, or a size that isn't a positive number) |
| 3 | The target couldn't be reached. The smallest result achieved is still saved |

## How it works

1. If the file is already at or under the target, it is copied as is.
2. Otherwise Ghostscript rewrites the PDF through a list of compression levels, from gentle to aggressive:

   | Level | DPI | JPEG quality |
   | ----- | --- | ------------ |
   | 1 | 200 | 85 |
   | 2 | 150 | 75 |
   | 3 | 120 | 65 |
   | 4 | 96 | 55 |
   | 5 | 72 | 45 |
   | 6 | 60 | 35 |
   | 7 | 48 | 28 |
   | 8 | 36 | 20 |
   | 9 | 24 | 15 |

3. At each level, images are downsampled and re-encoded as JPEG, duplicate images are merged, and fonts are subset and compressed.
4. It stops at the first level whose output fits the target.
5. If no level fits, it keeps the smallest result and exits with code 3. If even that is larger than the original, it saves a copy of the original instead.

## Limitations

- **PDF only.** `.docx`, `.xlsx` and other formats are rejected.
- **Image-driven.** Savings come mostly from images. A PDF that is mostly text or vector graphics may not shrink much.
- **Quality loss.** Lower levels visibly reduce image quality. Check the output before using it.
- **Large files.** Ghostscript can use a lot of CPU and memory. Be careful about running it on untrusted uploads.

## Scripts

| Command | Description |
| ------- | ----------- |
| `pnpm build` | Compile TypeScript to `dist/` |
| `pnpm typecheck` | Type-check without emitting files |

## Project layout

```
src/cli.ts       Argument parsing, checks, and output
src/resize.ts    Ghostscript calls and the compression-level loop
document-resizer Shell wrapper that runs dist/cli.js
```

## License

Ghostscript is licensed under the AGPL. Check its terms if you plan to use this in a commercial service.
