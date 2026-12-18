# RampingFile

Make a file fit the size you need, in KB. One website with two tools (images and PDFs), plus command-line versions. In the website, files are processed in your browser and never uploaded.

## Setup

Needs Node 22.18+ and pnpm.

```bash
pnpm install
pnpm dev        # website
pnpm test
pnpm typecheck
pnpm build      # website output in apps/web/dist
```

## Run the website

```bash
pnpm install    # first time only
pnpm dev        # start the dev server
```

Open the URL Vite prints, usually http://localhost:5173.

To serve a production build:

```bash
pnpm build
pnpm --filter @rampingfile/web preview
```

## Command line

```bash
pnpm image photo.jpg 500 webp     # format is optional; you get a picker without it
pnpm pdf report.pdf 1000          # needs Ghostscript: brew install ghostscript
```

Both resolve file paths from the RampingFile folder. To run from any folder, call the script directly: `node /path/to/RampingFile/packages/pdf-resize/src/cli.ts report.pdf 1000`.

## Layout

```
apps/web                website
packages/image-resize   image size search + command
packages/pdf-resize     PDF compression levels + command
```

## License

The website ships Ghostscript (AGPL-3.0). If you publish it, publish this source code under the same license, or get a commercial license from Artifex.
