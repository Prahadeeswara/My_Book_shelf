import { useState, useEffect } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';

interface PdfLoaderResult {
  pdf: PDFDocumentProxy | null;
  isLoading: boolean;
  pageAspectRatio: number;
  originalPageHeight: number;
}

export function usePdfLoader(fileBlob: Blob): PdfLoaderResult {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pageAspectRatio, setPageAspectRatio] = useState(500 / 700);
  const [originalPageHeight, setOriginalPageHeight] = useState(700);

  useEffect(() => {
    const loadPdf = async () => {
      try {
        const data = await fileBlob.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({
          data,
          cMapUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/cmaps/`,
          cMapPacked: true,
          standardFontDataUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/standard_fonts/`,
        });
        const loadedPdf = await loadingTask.promise;
        setPdf(loadedPdf);

        const firstPage = await loadedPdf.getPage(1);
        const viewport = firstPage.getViewport({ scale: 1 });
        setPageAspectRatio(viewport.width / viewport.height);
        setOriginalPageHeight(viewport.height);

        setIsLoading(false);
      } catch (err) {
        console.error("PDF load error", err);
      }
    };
    loadPdf();
  }, [fileBlob]);

  return { pdf, isLoading, pageAspectRatio, originalPageHeight };
}
