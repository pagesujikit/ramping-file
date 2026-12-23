import { fitToSize, type Encoder } from '@rampingfile/image-resize';
import { setKey, setText, type Key } from './i18n';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const fileInput = $<HTMLInputElement>('file');
const drop = $<HTMLLabelElement>('drop');
const dropText = $<HTMLSpanElement>('dropText');
const dropSub = $<HTMLSpanElement>('dropSub');
const thumbEl = $<HTMLElement>('thumb');
const previewTitle = $<HTMLElement>('previewTitle');
const kbInput = $<HTMLInputElement>('kb');
const formatSel = $<HTMLSelectElement>('format');
const goBtn = $<HTMLButtonElement>('go');
const statusEl = $<HTMLParagraphElement>('status');
const previewEl = $<HTMLImageElement>('preview');
const infoEl = $<HTMLElement>('info');
const downloadEl = $<HTMLAnchorElement>('download');

let bitmap: ImageBitmap | null = null;
let sourceName = 'image';
let sourceSize = 0;
let lastUrl: string | null = null;
let sourceUrl: string | null = null;

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };
const fmtKB = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

async function loadFile(file: File): Promise<void> {
  if (!file.type.startsWith('image/')) {
    setKey(statusEl, 'status.notImage');
    return;
  }
  bitmap?.close();
  bitmap = await createImageBitmap(file);
  sourceName = file.name.replace(/\.[^.]+$/, '');
  sourceSize = file.size;
  setText(dropText, file.name);
  setKey(dropSub, 'drop.image.change');
  drop.classList.add('has-file');
  if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  sourceUrl = URL.createObjectURL(file);
  showPreview(sourceUrl, file.name, 'info.source', { dims: `${bitmap.width}×${bitmap.height}`, size: fmtKB(file.size) });
  goBtn.disabled = false;
  setText(statusEl, '');
  downloadEl.hidden = true;
}

function showPreview(src: string, title: string, infoKey: Key, args: Record<string, string | number>): void {
  previewEl.src = src;
  previewEl.hidden = false;
  thumbEl.classList.add('filled');
  setText(previewTitle, title);
  setKey(infoEl, infoKey, args);
}

function makeEncoder(bmp: ImageBitmap, type: string): Encoder {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  return (scale, quality) =>
    new Promise<Blob>((resolve, reject) => {
      canvas.width = Math.max(1, Math.round(bmp.width * scale));
      canvas.height = Math.max(1, Math.round(bmp.height * scale));
      if (type === 'image/jpeg') {
        ctx.fillStyle = '#fff'; // JPEG has no alpha
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Encoding failed'))),
        type,
        quality,
      );
    });
}

async function run(): Promise<void> {
  if (!bitmap) return;
  const kb = Number(kbInput.value);
  if (!Number.isFinite(kb) || kb <= 0) {
    setKey(statusEl, 'status.badTarget');
    return;
  }
  const type = formatSel.value;
  goBtn.disabled = true;
  setKey(statusEl, 'status.resizing');
  // Let the UI paint before heavy work.
  await new Promise((r) => setTimeout(r, 0));

  try {
    const result = await fitToSize(makeEncoder(bitmap, type), kb * 1024, {
      lossy: type !== 'image/png',
    });
    if (!result) {
      setKey(statusEl, 'status.tooSmall', { kb });
      return;
    }
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(result.blob);
    downloadEl.href = lastUrl;
    downloadEl.download = `${sourceName}-${kb}kb.${EXT[type]}`;
    const w = Math.round(bitmap.width * result.scale);
    const h = Math.round(bitmap.height * result.scale);
    const png = type === 'image/png';
    showPreview(lastUrl, `${sourceName}-${kb}kb.${EXT[type]}`, png ? 'info.imageResult' : 'info.imageResultQ', {
      from: fmtKB(sourceSize),
      to: fmtKB(result.blob.size),
      kb,
      dims: `${w}×${h}`,
      q: Math.round(result.quality * 100),
    });
    downloadEl.hidden = false;
    setKey(statusEl, 'status.done');
  } catch (e) {
    if (e instanceof Error) setText(statusEl, e.message);
    else setKey(statusEl, 'status.generic');
  } finally {
    goBtn.disabled = false;
  }
}

fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (f) void loadFile(f);
});
drop.addEventListener('dragover', (e) => {
  e.preventDefault();
  drop.classList.add('over');
});
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  drop.classList.remove('over');
  const f = e.dataTransfer?.files[0];
  if (f) void loadFile(f);
});
goBtn.addEventListener('click', () => void run());
