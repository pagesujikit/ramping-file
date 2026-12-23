export type Lang = 'id' | 'en';

const STORAGE_KEY = 'rampingfile.lang';

const dict = {
  id: {
    'meta.title': 'RampingFile – Ubah ukuran file sesuai kebutuhan',
    'tagline': 'Buat file pas dengan ukuran yang kamu butuhkan.',
    'tabs.label': 'Pilih alat',
    'tab.image': 'Gambar',
    'tab.pdf': 'PDF',
    'lang.label': 'Bahasa',

    'drop.image.title': 'Klik atau jatuhkan gambar di sini',
    'drop.image.sub': 'atau pilih dari perangkatmu',
    'drop.image.meta': 'Mendukung JPG, PNG, WEBP • Maks 50MB',
    'drop.image.change': 'klik untuk memilih gambar lain',
    'drop.pdf.title': 'Klik atau jatuhkan PDF di sini',
    'drop.pdf.sub': 'atau pilih dari perangkatmu',
    'drop.pdf.meta': 'Diproses di perangkatmu • Tidak pernah diunggah',
    'drop.pdf.change': 'klik untuk memilih PDF lain',

    'field.target': 'Ukuran target (KB)',
    'field.format': 'Format',
    'hint.size': '{kb} berarti sekitar {kb} KB ukuran target',
    'hint.empty': 'Masukkan ukuran target dalam KB',

    'btn.resize.image': 'Ubah Ukuran Gambar',
    'btn.resize.pdf': 'Ubah Ukuran PDF',
    'btn.download': 'Unduh',

    'preview.image.title': 'Menunggu unggahan gambar...',
    'preview.image.sub': 'pratinjau akan muncul di sini',
    'preview.pdf.title': 'Menunggu unggahan PDF...',
    'preview.pdf.sub': 'detail file akan muncul di sini',

    'footer': 'Kompresi PDF memakai <a href="https://github.com/okathira/ghostpdl-wasm">Ghostscript WebAssembly</a> (AGPL-3.0).',

    'status.notImage': 'Pilih file gambar.',
    'status.notPdf': 'Pilih file PDF.',
    'status.badTarget': 'Masukkan ukuran target lebih dari 0 KB.',
    'status.resizing': 'Memproses…',
    'status.working': 'Memproses…',
    'status.done': 'Selesai.',
    'status.tooSmall': 'Tidak bisa mencapai di bawah {kb} KB. Coba target yang lebih besar.',
    'status.pdfTooSmall': 'Tidak bisa mencapai di bawah {kb} KB. Ini hasil terkecil.',
    'status.generic': 'Terjadi kesalahan.',
    'status.loadingEngine': 'Memuat mesin PDF (sekitar 15 MB saat pertama kali)…',
    'status.progress': 'Dicoba {dpi} dpi: {size}. Memproses…',
    'status.crash': 'Mesin PDF berhenti. File mungkin terlalu besar untuk perangkat ini.',
    'status.readFail': 'Tidak bisa membaca file.',

    'info.source': '{dims} · {size}',
    'info.imageResult': '{from} → {to} (target {kb} KB) · {dims}',
    'info.imageResultQ': '{from} → {to} (target {kb} KB) · {dims} · kualitas {q}%',
    'info.pdfResult': '{from} → {to} (target {kb} KB)',
  },
  en: {
    'meta.title': 'RampingFile – Resize files to the size you need',
    'tagline': 'Make a file fit the size you need.',
    'tabs.label': 'Choose a tool',
    'tab.image': 'Image',
    'tab.pdf': 'PDF',
    'lang.label': 'Language',

    'drop.image.title': 'Click or drop an image here',
    'drop.image.sub': 'or browse from your device',
    'drop.image.meta': 'Supports JPG, PNG, WEBP • Max 50MB',
    'drop.image.change': 'click to choose a different image',
    'drop.pdf.title': 'Click or drop a PDF here',
    'drop.pdf.sub': 'or browse from your device',
    'drop.pdf.meta': 'Processed on this device • Never uploaded',
    'drop.pdf.change': 'click to choose a different PDF',

    'field.target': 'Target size (KB)',
    'field.format': 'Format',
    'hint.size': '{kb} means about {kb} KB target size',
    'hint.empty': 'Enter a target size in KB',

    'btn.resize.image': 'Resize Image',
    'btn.resize.pdf': 'Resize PDF',
    'btn.download': 'Download',

    'preview.image.title': 'Waiting for image upload...',
    'preview.image.sub': 'preview will appear here',
    'preview.pdf.title': 'Waiting for PDF upload...',
    'preview.pdf.sub': 'file details will appear here',

    'footer': 'PDF compression uses <a href="https://github.com/okathira/ghostpdl-wasm">Ghostscript WebAssembly</a> (AGPL-3.0).',

    'status.notImage': 'Please choose an image file.',
    'status.notPdf': 'Please choose a PDF file.',
    'status.badTarget': 'Enter a target size greater than 0 KB.',
    'status.resizing': 'Resizing…',
    'status.working': 'Working…',
    'status.done': 'Done.',
    'status.tooSmall': 'Could not get under {kb} KB. Try a larger target.',
    'status.pdfTooSmall': 'Could not get under {kb} KB. This is the smallest result.',
    'status.generic': 'Something went wrong.',
    'status.loadingEngine': 'Loading the PDF engine (about 15 MB the first time)…',
    'status.progress': 'Tried {dpi} dpi: {size}. Working…',
    'status.crash': 'The PDF engine crashed. The file may be too large for this device.',
    'status.readFail': 'Could not read the file.',

    'info.source': '{dims} · {size}',
    'info.imageResult': '{from} → {to} (target {kb} KB) · {dims}',
    'info.imageResultQ': '{from} → {to} (target {kb} KB) · {dims} · quality {q}%',
    'info.pdfResult': '{from} → {to} (target {kb} KB)',
  },
} as const;

export type Key = keyof (typeof dict)['en'];
export type Args = Record<string, string | number>;

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  return 'id'; // primary language
}

let lang: Lang = detect();

export const getLang = (): Lang => lang;

export function t(key: Key, args: Args = {}): string {
  return dict[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(args[name] ?? ''));
}

/** Render `key` into `el` and remember it, so the text follows later language switches. */
export function setKey(el: HTMLElement, key: Key, args: Args = {}): void {
  el.dataset.i18n = key;
  if (Object.keys(args).length) el.dataset.i18nArgs = JSON.stringify(args);
  else delete el.dataset.i18nArgs;
  render(el);
}

/** Show literal (untranslated) text, e.g. a file name. */
export function setText(el: HTMLElement, text: string): void {
  delete el.dataset.i18n;
  delete el.dataset.i18nArgs;
  el.textContent = text;
}

function render(el: HTMLElement): void {
  const key = el.dataset.i18n as Key | undefined;
  if (!key) return;
  const args: Args = el.dataset.i18nArgs ? JSON.parse(el.dataset.i18nArgs) : {};
  const value = t(key, args);
  if (key === 'footer') el.innerHTML = value; // trusted, static strings
  else el.textContent = value;
}

export function applyLang(): void {
  document.documentElement.lang = lang;
  document.title = t('meta.title');
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) render(el);
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-label]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nLabel as Key));
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>('.lang button')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  }
}

export function setLang(next: Lang): void {
  lang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
  applyLang();
  document.dispatchEvent(new CustomEvent('langchange'));
}
