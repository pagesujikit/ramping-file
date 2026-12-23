import { fitToSize, type Encoder } from '@rampingfile/image-resize';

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
    statusEl.textContent = 'Please choose an image file.';
    return;
  }
  bitmap?.close();
  bitmap = await createImageBitmap(file);
  sourceName = file.name.replace(/\.[^.]+$/, '');
  sourceSize = file.size;
  dropText.textContent = file.name;
  dropSub.textContent = 'click to choose a different image';
  drop.classList.add('has-file');
  if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  sourceUrl = URL.createObjectURL(file);
  showPreview(sourceUrl, file.name, `${bitmap.width}×${bitmap.height} · ${fmtKB(file.size)}`);
  goBtn.disabled = false;
  statusEl.textContent = '';
  downloadEl.hidden = true;
}

function showPreview(src: string, title: string, info: string): void {
  previewEl.src = src;
  previewEl.hidden = false;
  thumbEl.classList.add('filled');
  previewTitle.textContent = title;
  infoEl.textContent = info;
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
    statusEl.textContent = 'Enter a target size greater than 0 KB.';
    return;
  }
  const type = formatSel.value;
  goBtn.disabled = true;
  statusEl.textContent = 'Resizing…';
  // Let the UI paint before heavy work.
  await new Promise((r) => setTimeout(r, 0));

  try {
    const result = await fitToSize(makeEncoder(bitmap, type), kb * 1024, {
      lossy: type !== 'image/png',
    });
    if (!result) {
      statusEl.textContent = `Could not get under ${kb} KB. Try a larger target.`;
      return;
    }
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(result.blob);
    downloadEl.href = lastUrl;
    downloadEl.download = `${sourceName}-${kb}kb.${EXT[type]}`;
    const w = Math.round(bitmap.width * result.scale);
    const h = Math.round(bitmap.height * result.scale);
    const info =
      `${fmtKB(sourceSize)} → ${fmtKB(result.blob.size)} (target ${kb} KB) · ${w}×${h}` +
      (type === 'image/png' ? '' : ` · quality ${Math.round(result.quality * 100)}%`);
    showPreview(lastUrl, `${sourceName}-${kb}kb.${EXT[type]}`, info);
    downloadEl.hidden = false;
    statusEl.textContent = 'Done.';
  } catch (e) {
    statusEl.textContent = e instanceof Error ? e.message : 'Something went wrong.';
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
