import type { PdfRequest, PdfResponse } from './pdf.worker';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const fileInput = $<HTMLInputElement>('pdfFile');
const drop = $<HTMLLabelElement>('pdfDrop');
const dropText = $<HTMLSpanElement>('pdfDropText');
const dropSub = $<HTMLSpanElement>('pdfDropSub');
const titleEl = $<HTMLElement>('pdfTitle');
const kbInput = $<HTMLInputElement>('pdfKb');
const goBtn = $<HTMLButtonElement>('pdfGo');
const statusEl = $<HTMLParagraphElement>('pdfStatus');
const infoEl = $<HTMLElement>('pdfInfo');
const downloadEl = $<HTMLAnchorElement>('pdfDownload');

let file: File | null = null;
let lastUrl: string | null = null;
let busy = false;

const fmtKB = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

function loadFile(next: File): void {
  if (busy) return;
  if (!next.name.toLowerCase().endsWith('.pdf')) {
    statusEl.textContent = 'Please choose a PDF file.';
    return;
  }
  file = next;
  dropText.textContent = file.name;
  dropSub.textContent = 'click to choose a different PDF';
  drop.classList.add('has-file');
  titleEl.textContent = file.name;
  infoEl.textContent = fmtKB(file.size);
  goBtn.disabled = false;
  statusEl.textContent = '';
  downloadEl.hidden = true;
}

function finish(message: string): void {
  busy = false;
  goBtn.disabled = false;
  statusEl.textContent = message;
}

async function run(): Promise<void> {
  if (!file || busy) return;
  const kb = Number(kbInput.value);
  if (!Number.isFinite(kb) || kb <= 0) {
    statusEl.textContent = 'Enter a target size greater than 0 KB.';
    return;
  }
  const source = file;
  busy = true;
  goBtn.disabled = true;
  downloadEl.hidden = true;
  statusEl.textContent = 'Working…';

  const worker = new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' });
  const stop = (message: string) => {
    worker.terminate(); // frees Ghostscript's memory
    finish(message);
  };
  worker.onerror = () => stop('The PDF engine crashed. The file may be too large for this device.');
  worker.onmessage = ({ data: msg }: MessageEvent<PdfResponse>) => {
    if (msg.type === 'loading') {
      statusEl.textContent = 'Loading the PDF engine (about 15 MB the first time)…';
    } else if (msg.type === 'progress') {
      statusEl.textContent = `Tried ${msg.dpi} dpi: ${fmtKB(msg.bytes)}. Working…`;
    } else if (msg.type === 'error') {
      stop(msg.message);
    } else {
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(new Blob([msg.data as BlobPart], { type: 'application/pdf' }));
      downloadEl.href = lastUrl;
      downloadEl.download = `${source.name.replace(/\.pdf$/i, '')}-resized.pdf`;
      infoEl.textContent = `${fmtKB(source.size)} → ${fmtKB(msg.data.length)} (target ${kb} KB)`;
      downloadEl.hidden = false;
      stop(msg.ok ? 'Done.' : `Could not get under ${kb} KB. This is the smallest result.`);
    }
  };

  try {
    const request: PdfRequest = { data: new Uint8Array(await source.arrayBuffer()), targetBytes: Math.floor(kb * 1024) };
    worker.postMessage(request);
  } catch {
    stop('Could not read the file.');
  }
}

fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (f) loadFile(f);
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
  if (f) loadFile(f);
});
goBtn.addEventListener('click', () => void run());
