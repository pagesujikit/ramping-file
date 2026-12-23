import type { PdfRequest, PdfResponse } from './pdf.worker';
import { setKey, setText, type Key } from './i18n';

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
    setKey(statusEl, 'status.notPdf');
    return;
  }
  file = next;
  setText(dropText, file.name);
  setKey(dropSub, 'drop.pdf.change');
  drop.classList.add('has-file');
  setText(titleEl, file.name);
  setText(infoEl, fmtKB(file.size));
  goBtn.disabled = false;
  setText(statusEl, '');
  downloadEl.hidden = true;
}

type Done = { key: Key; args?: Record<string, string | number> } | { text: string };

function finish(message: Done): void {
  busy = false;
  goBtn.disabled = false;
  if ('text' in message) setText(statusEl, message.text);
  else setKey(statusEl, message.key, message.args);
}

async function run(): Promise<void> {
  if (!file || busy) return;
  const kb = Number(kbInput.value);
  if (!Number.isFinite(kb) || kb <= 0) {
    setKey(statusEl, 'status.badTarget');
    return;
  }
  const source = file;
  busy = true;
  goBtn.disabled = true;
  downloadEl.hidden = true;
  setKey(statusEl, 'status.working');

  const worker = new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' });
  const stop = (message: Done) => {
    worker.terminate(); // frees Ghostscript's memory
    finish(message);
  };
  worker.onerror = () => stop({ key: 'status.crash' });
  worker.onmessage = ({ data: msg }: MessageEvent<PdfResponse>) => {
    if (msg.type === 'loading') {
      setKey(statusEl, 'status.loadingEngine');
    } else if (msg.type === 'progress') {
      setKey(statusEl, 'status.progress', { dpi: msg.dpi, size: fmtKB(msg.bytes) });
    } else if (msg.type === 'error') {
      stop({ text: msg.message });
    } else {
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(new Blob([msg.data as BlobPart], { type: 'application/pdf' }));
      downloadEl.href = lastUrl;
      downloadEl.download = `${source.name.replace(/\.pdf$/i, '')}-resized.pdf`;
      setKey(infoEl, 'info.pdfResult', { from: fmtKB(source.size), to: fmtKB(msg.data.length), kb });
      downloadEl.hidden = false;
      stop(msg.ok ? { key: 'status.done' } : { key: 'status.pdfTooSmall', args: { kb } });
    }
  };

  try {
    const request: PdfRequest = { data: new Uint8Array(await source.arrayBuffer()), targetBytes: Math.floor(kb * 1024) };
    worker.postMessage(request);
  } catch {
    stop({ key: 'status.readFail' });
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
