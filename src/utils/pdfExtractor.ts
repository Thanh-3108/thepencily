import * as pdfjsLib from 'pdfjs-dist';
import { ParseResult, SATQuestion } from '../types/sat';
import { savePdfBlobToDb } from './localDb';
import {
  buildExtractedPageLayout,
  PdfQuestionStreamBuilder,
} from './pdfLayoutParser';
import { parseSATBankInput } from './satBankParser';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
}

/**
 * Omnipotent 100% local in-browser PDF parser:
 * - Persists the source PDF binary locally in IndexedDB (handles 2,500+ pages without 5MB localStorage limits)
 * - Streams every page extracting reading-order text AND exact vector path / raster image bounding geometry
 * - Automatically maps standalone vector/raster charts, graphs, tables, and diagrams to lossless `figureRegion` crops
 *   (and strips axis-tick clutter from Reading & Writing passages)
 * - Automatically maps inline MathJax vector equations in Math prompts, MCQ choices (A-D), and Rationales
 *   to lossless on-demand retina `promptRegions`, `choice.imageRegion`, and `rationaleRegions`
 * - Automatically falls back to visual page cards for scanned image-only PDFs with no embedded text layer
 */
export async function parsePDFQuestionBankLocally(
  file: File,
  onProgress?: (status: string, current?: number, total?: number) => void
): Promise<ParseResult> {
  onProgress?.(`Loading "${file.name}" into local PDF engine...`);

  const buffer = await file.arrayBuffer();
  const rawBytes = new Uint8Array(buffer);

  // Pass a cloned buffer to pdfjs because the worker transfers ownership of the ArrayBuffer
  const loadingTask = pdfjsLib.getDocument({ data: rawBytes.slice(0) });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;

  const pdfId = `pdf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  onProgress?.(`Indexing ${totalPages} page${totalPages === 1 ? '' : 's'} locally...`, 0, totalPages);

  // Save PDF binary to IndexedDB in parallel while we start scanning
  const savePromise = savePdfBlobToDb(pdfId, file.name, rawBytes, totalPages);

  const builder = new PdfQuestionStreamBuilder(pdfId);
  const fallbackPageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    if (pageNum === 1 || pageNum === totalPages || pageNum % 10 === 0) {
      onProgress?.(
        `Parsing page ${pageNum} of ${totalPages} · ${builder.questions.length} Qs · ${builder.mappedVisualCount} figures & math regions mapped`,
        pageNum,
        totalPages
      );
    }
    if (pageNum % 15 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }

    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });

    let textContent: { items: ReadonlyArray<{ str?: string; transform?: number[]; width?: number; height?: number }> };
    let opList: { fnArray: number[]; argsArray: unknown[] } | null = null;

    try {
      const [tc, ops] = await Promise.all([
        page.getTextContent(),
        page.getOperatorList().catch(() => null),
      ]);
      textContent = tc as unknown as typeof textContent;
      opList = ops as unknown as typeof opList;
    } catch {
      const tc = await page.getTextContent();
      textContent = tc as unknown as typeof textContent;
    }

    const layout = buildExtractedPageLayout(
      pageNum,
      viewport.width,
      viewport.height,
      textContent.items,
      opList,
      pdfjsLib.OPS
    );

    builder.pushPage(layout);
    if (builder.questions.length === 0 && fallbackPageTexts.length < 300) {
      fallbackPageTexts.push(layout.lines.map((l) => l.text).join('\n'));
    }

    // Release page resources promptly so 2,000+ page PDFs stay fast and low-memory
    page.cleanup();
  }

  await savePromise;

  const result = builder.finalize();
  if (result.questions.length > 0) {
    return result;
  }

  // Fallback 1: PDF has selectable text, but doesn't use "Question ID" headers (try text/CSV/JSON parser)
  if (builder.totalTextChars >= 80) {
    const fallbackText = fallbackPageTexts.join('\n\n');
    const textResult = parseSATBankInput(fallbackText, file.name);
    if (textResult.questions.length > 0) {
      return textResult;
    }
  }

  // Fallback 2: Scanned image-only PDF (zero/minimal text layer) -> create lossless visual page cards
  if (totalPages > 0) {
    const maxScannedCards = Math.min(totalPages, 80);
    const nowIso = new Date().toISOString();
    const isLikelyMath = /math|algebra|geometry|panda|calc/i.test(file.name);
    const scannedQuestions: SATQuestion[] = [];

    for (let p = 1; p <= maxScannedCards; p++) {
      const extId = `PG${String(p).padStart(3, '0')}`;
      scannedQuestions.push({
        id: `q-${pdfId}-p${p}`,
        externalId: extId,
        assessment: 'SAT',
        section: isLikelyMath ? 'Math' : 'Reading and Writing',
        domain: isLikelyMath ? 'Algebra' : 'Information and Ideas',
        skill: 'Visual Page Practice',
        difficulty: 'Medium',
        format: 'mcq',
        figureRegion: {
          pdfId,
          pageNumber: p,
          x: 0.02,
          y: 0.02,
          w: 0.96,
          h: 0.96,
        },
        imageAlt: `${file.name} — Page ${p}`,
        stem: `Solve the question shown on Page ${p} of ${file.name}.`,
        choices: [
          { label: 'A', text: 'Choice A' },
          { label: 'B', text: 'Choice B' },
          { label: 'C', text: 'Choice C' },
          { label: 'D', text: 'Choice D' },
        ],
        correctAnswer: 'A',
        rationale:
          'Imported from a scanned image-only PDF page. You can update the answer key in the preview or Question Bank Inspector.',
        source: 'imported',
        importedAt: nowIso,
      });
    }

    return {
      questions: scannedQuestions,
      formatDetected: 'visual-cards',
      mappedVisualCount: scannedQuestions.length,
      warnings: [
        `"${file.name}" is a scanned image-only PDF (no selectable text layer). Created ${scannedQuestions.length} visual page cards${
          totalPages > maxScannedCards ? ` (first ${maxScannedCards} of ${totalPages} pages)` : ''
        } rendered directly from the PDF—set each answer key below or in the Inspector.`,
      ],
    };
  }

  return {
    questions: [],
    formatDetected: 'unknown',
    warnings: [],
    error: `Could not extract any questions or pages from "${file.name}".`,
  };
}

/**
 * Compresses an uploaded or clipboard-pasted image File/Blob into a crisp PNG/JPEG data URL
 * sized safely for fast rendering & IndexedDB persistence (max 1200px wide).
 */
export async function fileToCompressedDataUrl(file: File | Blob): Promise<string> {
  if (file.type === 'image/svg+xml') {
    const svgText = await file.text();
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxDim = 1200;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const pngUrl = canvas.toDataURL('image/png');
        if (pngUrl.length > 320_000) {
          resolve(canvas.toDataURL('image/jpeg', 0.88));
        } else {
          resolve(pngUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
