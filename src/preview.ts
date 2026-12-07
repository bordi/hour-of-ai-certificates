import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { downscaleSteps, supersampleWidth } from './supersample';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export class Preview {
  private doc: PDFDocumentProxy | null = null;
  private task: RenderTask | null = null;
  private seq = 0;
  private showSeq = 0;
  page = 1;

  constructor(private canvas: HTMLCanvasElement) {}

  get pageCount(): number {
    return this.doc?.numPages ?? 0;
  }

  async show(bytes: Uint8Array): Promise<void> {
    const mine = ++this.showSeq;
    const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
    const doc = await loadingTask.promise;
    if (mine !== this.showSeq) {
      void loadingTask.destroy(); // a newer show() started; drop this stale load
      return;
    }
    const old = this.doc;
    this.doc = doc;
    void old?.loadingTask.destroy();
    this.page = 1;
    await this.render();
  }

  async go(delta: number): Promise<void> {
    const next = Math.min(Math.max(this.page + delta, 1), this.pageCount);
    if (next === this.page) return;
    this.page = next;
    await this.render();
  }

  private async render(): Promise<void> {
    if (!this.doc) return;
    const seq = ++this.seq;
    const page = await this.doc.getPage(this.page);
    if (seq !== this.seq) return; // a newer render started while we awaited
    this.task?.cancel(); // cancel right before reusing the canvas
    const cssWidth = this.canvas.clientWidth || 800;
    const pageWidth = page.getViewport({ scale: 1 }).width;
    const target = Math.round(cssWidth * window.devicePixelRatio);
    const shown = page.getViewport({ scale: target / pageWidth });
    // Drawn larger off screen, then shrunk onto the canvas (see supersample.ts).
    const viewport = page.getViewport({ scale: supersampleWidth(target) / pageWidth });
    const drawing = document.createElement('canvas');
    drawing.width = Math.round(viewport.width);
    drawing.height = Math.round(viewport.height);
    this.task = page.render({ canvas: drawing, canvasContext: drawing.getContext('2d')!, viewport });
    try {
      await this.task.promise;
    } catch (e) {
      if ((e as Error).name !== 'RenderingCancelledException') throw e;
      return;
    }
    if (seq !== this.seq) return;
    let source: HTMLCanvasElement = drawing;
    for (const width of downscaleSteps(drawing.width, target)) {
      const step = width === target ? this.canvas : document.createElement('canvas');
      step.width = width;
      step.height = width === target ? Math.round(shown.height) : Math.round((drawing.height * width) / drawing.width);
      const ctx = step.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, step.width, step.height);
      source = step;
    }
    // The frame takes the page's own proportions: a print file with bleed is not A4 (the CSS ratio is only a placeholder).
    this.canvas.style.aspectRatio = `${shown.width} / ${shown.height}`;
  }
}
