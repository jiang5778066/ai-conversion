export type PdfPreviewPage = {
  pageNumber: number;
  width: number;
  height: number;
};

export type PdfPreviewDocument = {
  pageCount: number;
  pages: PdfPreviewPage[];
  renderPage: (pageNumber: number, canvas: HTMLCanvasElement) => Promise<void>;
};

const PREVIEW_SCALE = 1.25;
const activeCanvasRenders = new WeakMap<HTMLCanvasElement, ActiveCanvasRender>();

type PdfRenderTask = {
  promise: Promise<unknown>;
  cancel: () => void;
};

type ActiveCanvasRender = {
  cancel: () => void;
  promise: Promise<void>;
  task: PdfRenderTask | null;
  cancelled: boolean;
};

function isRenderCancelledError(error: unknown): boolean {
  return error instanceof Error && error.name === "RenderingCancelledException";
}

export async function loadPdfPreviewDocument(file: File): Promise<PdfPreviewDocument> {
  const pdfjs = await import("pdfjs-dist/webpack.mjs");
  const data = new Uint8Array(await file.arrayBuffer());
  const document = await pdfjs.getDocument({ data }).promise;
  const pages: PdfPreviewPage[] = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const viewport = page.getViewport({ scale: PREVIEW_SCALE });

    pages.push({
      pageNumber,
      width: Math.ceil(viewport.width),
      height: Math.ceil(viewport.height)
    });
  }

  return {
    pageCount: document.numPages,
    pages,
    async renderPage(pageNumber, canvas) {
      const activeRenderTask = activeCanvasRenders.get(canvas);

      if (activeRenderTask) {
        activeRenderTask.cancel();

        try {
          await activeRenderTask.promise;
        } catch (error) {
          if (!isRenderCancelledError(error)) {
            throw error;
          }
        }
      }

      const nextRender: ActiveCanvasRender = {
        cancelled: false,
        task: null,
        cancel() {
          nextRender.cancelled = true;
          nextRender.task?.cancel();
        },
        promise: Promise.resolve()
      };

      nextRender.promise = (async () => {
        const page = await document.getPage(pageNumber);
        const viewport = page.getViewport({ scale: PREVIEW_SCALE });
        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Your browser could not create a canvas for PDF preview.");
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);

        const renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport
        }) as PdfRenderTask;

        nextRender.task = renderTask;

        if (nextRender.cancelled) {
          renderTask.cancel();
        }

        try {
          await renderTask.promise;
        } catch (error) {
          if (!isRenderCancelledError(error)) {
            throw error;
          }
        }
      })().finally(() => {
        if (activeCanvasRenders.get(canvas) === nextRender) {
          activeCanvasRenders.delete(canvas);
        }
      });

      activeCanvasRenders.set(canvas, nextRender);
      await nextRender.promise;
    }
  };
}
