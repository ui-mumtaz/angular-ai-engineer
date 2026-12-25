import type { Media } from '../ai/contract.js';

export type DocumentProblem = 'empty' | 'too_big' | 'not_a_pdf' | 'broken' | 'protected' | 'too_many_pages';
export class DocumentError extends Error { constructor(readonly code: DocumentProblem) { super(code); } }

export const LIMITS = { bytes: 10 * 1024 * 1024, pages: 20 };
/** Fewer letters than this on a page, and we don't believe that the text is complete. */
const ENOUGH = 40;

export interface Page {
  number: number;
  /** What the file itself says. A scan has nothing here. */
  text: string;
  /** Large pictures on this page. The text layer knows nothing about them. */
  pictures: number;
  /** `text`: free and exact. `read`: a model has to look at the page. */
  how: 'text' | 'read';
}
export interface OpenDocument {
  pages: Page[];
  /** One page as a picture, for the model and for the person who wants to compare. */
  draw(page: number, longSide?: number): Promise<Media>;
  close(): Promise<void>;
}

export const howToRead = (text: string, pictures: number): Page['how'] => (text.replace(/\s/g, '').length < ENOUGH || pictures > 0 ? 'read' : 'text');

export async function openPdf(data: Uint8Array): Promise<OpenDocument> {
  if (!data.length) throw new DocumentError('empty');
  if (data.length > LIMITS.bytes) throw new DocumentError('too_big');
  if (!Buffer.from(data.subarray(0, 1024)).toString('latin1').includes('%PDF-')) throw new DocumentError('not_a_pdf');
  const { getDocument, OPS } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(data), verbosity: 0 }); // a copy: the library takes the bytes away from us
  try {
    const pdf = await task.promise;
    if (pdf.numPages > LIMITS.pages) throw new DocumentError('too_many_pages');
    const pages: Page[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const text = (await page.getTextContent()).items.map((i) => ('str' in i ? i.str + (i.hasEOL ? '\n' : '') : '')).join('').trim();
      const ops = await page.getOperatorList();
      // Each picture comes with its width and height. A small logo doesn't matter.
      const pictures = ops.fnArray.filter((f, i) => f === OPS.paintImageXObject && ops.argsArray[i][1] * ops.argsArray[i][2] > 200 * 200).length;
      pages.push({ number, text, pictures, how: howToRead(text, pictures) });
    }
    return {
      pages,
      async draw(n, longSide = 1600) {
        const { createCanvas } = await import('@napi-rs/canvas');
        const page = await pdf.getPage(n), one = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: longSide / Math.max(one.width, one.height) });
        const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
        await page.render({ canvas: canvas as unknown as HTMLCanvasElement, viewport }).promise;
        return { type: 'image/png', data: await canvas.encode('png') };
      },
      close: () => task.destroy(),
    };
  } catch (err) {
    await task.destroy();
    if (err instanceof DocumentError) throw err;
    throw new DocumentError((err as Error)?.name === 'PasswordException' ? 'protected' : 'broken');
  }
}
