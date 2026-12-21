# RampingFile

Make a file fit the size you need, in KB. One website with two tools (images and PDFs). Files are processed in your browser and never uploaded.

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

## Deploy to Cloudflare

The site is static (about 15 MB of it is the Ghostscript WebAssembly file, under Cloudflare's 25 MiB per-file limit). No server code and no extra config beyond [wrangler.jsonc](wrangler.jsonc) at the repo root.

**Workers** (static assets):

```bash
pnpm deploy:workers
```

**Pages**:

```bash
pnpm deploy:pages
```

Or connect the repo in the Cloudflare dashboard, with the root directory at the repo root and build command `pnpm build`. For Workers, keep the default deploy command `npx wrangler deploy` (it reads the root wrangler.jsonc). For Pages, set the output directory to `apps/web/dist`.

## Layout

```
apps/web                website
packages/image-resize   image size search
packages/pdf-resize     PDF compression levels
```

## License

The website ships Ghostscript (AGPL-3.0). If you publish it, publish this source code under the same license, or get a commercial license from Artifex.


## END.