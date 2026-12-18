# Image Converter (by KB)

An image converter where you set a **target file size in KB**. Enter `100` and the output is at most about 100 KB. Use it in the browser or from the command line. Built with TypeScript and Vite. Everything runs locally; no images are uploaded.

## Usage

```bash
pnpm install
pnpm dev
```

Open the URL Vite prints, then:

1. Drop in or choose an image.
2. Enter the target size in KB.
3. Pick a format (JPEG, WebP or PNG).
4. Click **Resize**, then **Download**.

## Command line

```bash
node src/cli.ts image.jpeg 500
```

Resizes `image.jpeg` to at most 500 KB and writes `image-500kb.JPEG` next to it. An interactive picker (arrow keys + Enter) asks which format to export: `JPG`, `JPEG`, `WEBP` or `PNG`, defaulting to the input's format. To skip the picker, pass the format as a third argument: `node src/cli.ts image.jpeg 500 webp` (`jpg`, `jpeg`, `webp`, `png`; upper or lower case; the output extension uses the capitals you picked, e.g. `.JPG`). Needs Node 22.18+ (runs TypeScript directly). `pnpm resize image.jpeg 500` does the same.

### Running from any folder

Always run it through `node`, or run the file directly (it has a `#!/usr/bin/env node` line and is executable). Running it with `sh`/`bash` fails with `import: command not found`.

```bash
node /path/to/image-converter/src/cli.ts photo.jpg 500
/path/to/image-converter/src/cli.ts photo.jpg 500
```

For a short command, add an alias to your shell config: `alias imgkb="node /path/to/image-converter/src/cli.ts"`, then `imgkb photo.jpg 500`.

## Scripts

| Command          | What it does                         |
| ---------------- | ------------------------------------ |
| `pnpm dev`       | Start the dev server                 |
| `pnpm build`     | Type-check and build to `dist/`      |
| `pnpm preview`   | Preview the production build         |
| `pnpm test`      | Run the unit tests (Vitest)          |
| `pnpm resize`    | Command-line resize (see above)      |

## How it works

File size depends on format, dimensions and quality together, so the app searches for a result that fits:

- **JPEG / WebP:** binary-searches the quality setting at full size to find the highest quality at or under the target. If even the lowest quality is too large, it shrinks the dimensions and tries again.
- **PNG:** PNG is lossless and has no quality setting, so only the dimensions are shrunk.

Notes:

- The target is a ceiling. The result is at or just under your number, not exactly on it.
- If the original already fits, it is returned at full quality and size.
- JPEG has no transparency, so transparent areas become white.
- Very small targets may be impossible. The app reports this instead of producing a file.

## Project structure

```
index.html            Page markup
src/main.ts           UI wiring and canvas encoding
src/cli.ts            Command-line entry (uses sharp)
src/compress.ts       Size-search logic (encoder-agnostic, unit tested)
src/compress.test.ts  Tests using a fake encoder
src/style.css         Styles
```
