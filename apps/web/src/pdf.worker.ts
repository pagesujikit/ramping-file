// Runs Ghostscript off the main thread so the page stays responsive.
import loadGs from '@okathira/ghostpdl-wasm';
import wasmUrl from '@okathira/ghostpdl-wasm/gs.wasm?url';
import { gsArgs, shrinkToTarget, type Level } from '@rampingfile/pdf-resize';

export interface PdfRequest {
  data: Uint8Array;
  targetBytes: number;
}

export type PdfResponse =
  | { type: 'loading' }
  | { type: 'progress'; dpi: number; bytes: number }
  | { type: 'done'; ok: boolean; data: Uint8Array }
  | { type: 'error'; message: string };

const post = (msg: PdfResponse) => self.postMessage(msg);

async function loadWasm(): Promise<ArrayBuffer> {
  const res = await fetch(wasmUrl);
  if (!res.ok) throw new Error('Could not download the PDF engine. Check your connection.');
  return res.arrayBuffer();
}

self.onmessage = async (event: MessageEvent<PdfRequest>) => {
  const { data, targetBytes } = event.data;
  let wasmBinary: ArrayBuffer | undefined;

  // A fresh Ghostscript instance per level: it is not safe to run main() twice.
  const compress = async (level: Level): Promise<Uint8Array> => {
    if (!wasmBinary) {
      post({ type: 'loading' });
      wasmBinary = await loadWasm();
    }
    let log = '';
    const capture = (line: string) => (log += `${line}\n`);
    const gs = await loadGs({ wasmBinary, print: capture, printErr: capture });
    gs.FS.writeFile('in.pdf', data);
    const code = gs.callMain(gsArgs('in.pdf', 'out.pdf', level));
    if (code !== 0) {
      console.error(log);
      throw new Error('This PDF could not be processed. It may be damaged or password-protected.');
    }
    return gs.FS.readFile('out.pdf') as Uint8Array;
  };

  try {
    const result = await shrinkToTarget(data, targetBytes, compress, (level, bytes) =>
      post({ type: 'progress', dpi: level.dpi, bytes }),
    );
    post({ type: 'done', ...result });
  } catch (e) {
    post({ type: 'error', message: e instanceof Error ? e.message : 'Something went wrong.' });
  }
};
