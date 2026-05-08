import * as pdfjsLib from 'pdfjs-dist';

// Cloud Run / Vite environment worker path
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export async function getPdfMetadata(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ 
    data: arrayBuffer,
    cMapUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/standard_fonts/`,
  });
  const pdf = await loadingTask.promise;
  
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 0.5 });
  
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.height = viewport.height;
  canvas.width = viewport.width;

  if (context) {
    await page.render({ canvasContext: context, viewport }).promise;
  }

  const thumbnail = canvas.toDataURL('image/jpeg', 0.8);

  // Cleanup: release the canvas memory and pdf.js page
  canvas.width = 0;
  canvas.height = 0;
  page.cleanup();

  return {
    title: file.name.replace(/\.[^/.]+$/, ""),
    totalPages: pdf.numPages,
    thumbnail
  };
}

// Max DPI multiplier to prevent excessive canvas memory on high-DPI screens
const MAX_DPR = 2;

export function renderPageLayers(pdf: pdfjsLib.PDFDocumentProxy, pageNumber: number, canvas: HTMLCanvasElement, textLayerDiv: HTMLDivElement, scale = 1.5) {
  let renderTask: ReturnType<pdfjsLib.PDFPageProxy['render']> | null = null;
  let isCancelled = false;
  let pageRef: pdfjsLib.PDFPageProxy | null = null;

  const promise = (async () => {
    const page = await pdf.getPage(pageNumber);
    pageRef = page;
    if (isCancelled) throw { name: 'RenderingCancelledException' };
    
    // Cap DPI to prevent excessive memory usage (e.g. 3x/4x displays)
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const viewport = page.getViewport({ scale });
    const renderViewport = page.getViewport({ scale: scale * dpr });
    
    // Canvas rendering
    const context = canvas.getContext('2d');
    canvas.height = renderViewport.height;
    canvas.width = renderViewport.width;

    if (context) {
      renderTask = page.render({ 
        canvasContext: context, 
        viewport: renderViewport 
      });
      await renderTask.promise;
    }

    if (isCancelled) return viewport;

    // Text layer rendering
    const textContent = await page.getTextContent();
    textLayerDiv.innerHTML = '';
    textLayerDiv.style.width = `${viewport.width}px`;
    textLayerDiv.style.height = `${viewport.height}px`;
    
    const textLayer = new pdfjsLib.TextLayer({
      textContentSource: textContent,
      container: textLayerDiv,
      viewport: viewport,
    } as any);
    
    await textLayer.render();

    return viewport;
  })();

  return {
    promise,
    cancel: () => {
      isCancelled = true;
      try { renderTask?.cancel(); } catch {}
      // Release pdf.js page internal resources
      if (pageRef) {
        pageRef.cleanup();
        pageRef = null;
      }
    }
  };
}

/** Clear a canvas to release its GPU/RAM backing store */
export function clearCanvas(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  // Setting dimensions to 0 releases the backing bitmap memory
  canvas.width = 0;
  canvas.height = 0;
}

