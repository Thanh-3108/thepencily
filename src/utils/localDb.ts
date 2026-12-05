import * as pdfjsLib from 'pdfjs-dist';
import { PdfRegionRef, SATQuestion } from '../types/sat';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
}

const DB_NAME = 'bluebook_grind_local_v1';
const DB_VERSION = 1;
const STORE_PDFS = 'pdfs';
const STORE_KV = 'kv';
const QUESTIONS_KV_KEY = 'imported_questions_v1';

interface StoredPdfRecord {
  id: string;
  fileName: string;
  data: ArrayBuffer;
  pageCount: number;
  savedAt: string;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PDFS)) {
          db.createObjectStore(STORE_PDFS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

// In-memory PDF binary cache (so newly imported PDFs render immediately even if IDB is unavailable)
const memoryPdfBytes = new Map<string, Uint8Array>();
const openPdfDocPromises = new Map<string, Promise<pdfjsLib.PDFDocumentProxy | null>>();

export async function savePdfBlobToDb(
  pdfId: string,
  fileName: string,
  bytes: Uint8Array,
  pageCount: number
): Promise<void> {
  // Keep a safe copy in memory for instant zero-latency rendering during this session
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  memoryPdfBytes.set(pdfId, copy);

  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_PDFS, 'readwrite');
      const store = tx.objectStore(STORE_PDFS);
      const record: StoredPdfRecord = {
        id: pdfId,
        fileName,
        data: copy.buffer.slice(0),
        pageCount,
        savedAt: new Date().toISOString(),
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function loadPdfBytes(pdfId: string): Promise<Uint8Array | null> {
  const mem = memoryPdfBytes.get(pdfId);
  if (mem) return mem;

  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PDFS, 'readonly');
      const req = tx.objectStore(STORE_PDFS).get(pdfId);
      req.onsuccess = () => {
        const rec = req.result as StoredPdfRecord | undefined;
        if (rec && rec.data) {
          const arr = new Uint8Array(rec.data);
          memoryPdfBytes.set(pdfId, arr);
          resolve(arr);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getPdfDocument(pdfId: string): Promise<pdfjsLib.PDFDocumentProxy | null> {
  const existing = openPdfDocPromises.get(pdfId);
  if (existing) return existing;

  const p = (async () => {
    const bytes = await loadPdfBytes(pdfId);
    if (!bytes) return null;
    try {
      // Pass a fresh copy because pdf.js worker transfers the underlying ArrayBuffer
      const cloned = new Uint8Array(bytes.byteLength);
      cloned.set(bytes);
      const doc = await pdfjsLib.getDocument({ data: cloned }).promise;
      return doc;
    } catch {
      return null;
    }
  })();

  openPdfDocPromises.set(pdfId, p);
  const resolved = await p;
  if (!resolved) {
    openPdfDocPromises.delete(pdfId);
  }
  return resolved;
}

// LRU cache for cropped region PNG data URLs
const MAX_CROP_CACHE = 450;
const cropDataUrlCache = new Map<string, string>();

// Short-lived full-page rendered canvas cache (so prompt + A/B/C/D + rationale on the same page render the PDF page ONCE!)
const MAX_PAGE_CANVAS_CACHE = 8;
const pageCanvasCache = new Map<string, Promise<HTMLCanvasElement | null>>();

function regionCacheKey(r: PdfRegionRef, scale: number): string {
  return `${r.pdfId}:${r.pageNumber}:${r.x.toFixed(4)}:${r.y.toFixed(4)}:${r.w.toFixed(4)}:${r.h.toFixed(4)}:${scale}`;
}

async function getRenderedPageCanvas(
  pdfId: string,
  pageNumber: number,
  scale: number
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const key = `${pdfId}:${pageNumber}:${scale}`;
  const cached = pageCanvasCache.get(key);
  if (cached) {
    // Refresh LRU order
    pageCanvasCache.delete(key);
    pageCanvasCache.set(key, cached);
    return cached;
  }

  const renderPromise = (async () => {
    const doc = await getPdfDocument(pdfId);
    if (!doc || pageNumber < 1 || pageNumber > doc.numPages) return null;
    try {
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      return canvas;
    } catch {
      return null;
    }
  })();

  if (pageCanvasCache.size >= MAX_PAGE_CANVAS_CACHE) {
    const oldestKey = pageCanvasCache.keys().next().value;
    if (oldestKey) pageCanvasCache.delete(oldestKey);
  }
  pageCanvasCache.set(key, renderPromise);

  const canvas = await renderPromise;
  if (!canvas) {
    pageCanvasCache.delete(key);
  }
  return canvas;
}

/**
 * Renders a lossless high-DPI cropped PNG data URL for any PdfRegionRef stored in IndexedDB.
 * Automatically reuses the full-page canvas when multiple crops (prompt + choices + rationale)
 * come from the same page, and caches resulting crops in an LRU memory cache.
 */
export async function renderPdfRegionToDataUrl(
  region: PdfRegionRef,
  scale = 2.2
): Promise<string | null> {
  const key = regionCacheKey(region, scale);
  const hit = cropDataUrlCache.get(key);
  if (hit) {
    cropDataUrlCache.delete(key);
    cropDataUrlCache.set(key, hit);
    return hit;
  }

  const pageCanvas = await getRenderedPageCanvas(region.pdfId, region.pageNumber, scale);
  if (!pageCanvas) return null;

  const sx = Math.max(0, Math.floor(region.x * pageCanvas.width));
  const sy = Math.max(0, Math.floor(region.y * pageCanvas.height));
  const sw = Math.min(pageCanvas.width - sx, Math.max(12, Math.ceil(region.w * pageCanvas.width)));
  const sh = Math.min(pageCanvas.height - sy, Math.max(12, Math.ceil(region.h * pageCanvas.height)));

  if (sw < 8 || sh < 8) return null;

  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = sw;
  cropCanvas.height = sh;
  const ctx = cropCanvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(pageCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

  const dataUrl = cropCanvas.toDataURL('image/png');

  if (cropDataUrlCache.size >= MAX_CROP_CACHE) {
    const oldest = cropDataUrlCache.keys().next().value;
    if (oldest) cropDataUrlCache.delete(oldest);
  }
  cropDataUrlCache.set(key, dataUrl);
  return dataUrl;
}

async function renderCompactPdfRegionsDataUrl(
  regions: PdfRegionRef[],
  maxBytes: number,
  initialScale = 1.9
): Promise<string | null> {
  if (typeof document === 'undefined' || regions.length === 0) return null;

  for (const scale of [initialScale, 1.45, 1.1]) {
    const slices: Array<{ canvas: HTMLCanvasElement; sw: number; sh: number }> = [];
    for (const region of regions.slice(0, 2)) {
      const pageCanvas = await getRenderedPageCanvas(region.pdfId, region.pageNumber, scale);
      if (!pageCanvas) continue;
      const sx = Math.max(0, Math.floor(region.x * pageCanvas.width));
      const sy = Math.max(0, Math.floor(region.y * pageCanvas.height));
      const sw = Math.min(pageCanvas.width - sx, Math.max(12, Math.ceil(region.w * pageCanvas.width)));
      const sh = Math.min(pageCanvas.height - sy, Math.max(12, Math.ceil(region.h * pageCanvas.height)));
      if (sw < 8 || sh < 8) continue;

      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const ctx = c.getContext('2d');
      if (!ctx) continue;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sw, sh);
      ctx.drawImage(pageCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      slices.push({ canvas: c, sw, sh });
    }
    if (slices.length === 0) return null;

    let finalCanvas: HTMLCanvasElement;
    if (slices.length === 1) {
      finalCanvas = slices[0].canvas;
    } else {
      const gap = 8;
      const totalW = Math.max(...slices.map((s) => s.sw));
      const totalH = slices.reduce((sum, s) => sum + s.sh, 0) + gap * (slices.length - 1);
      finalCanvas = document.createElement('canvas');
      finalCanvas.width = totalW;
      finalCanvas.height = totalH;
      const ctx = finalCanvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, totalW, totalH);
      let yOff = 0;
      for (const s of slices) {
        ctx.drawImage(s.canvas, 0, yOff);
        yOff += s.sh + gap;
      }
    }

    const webp = finalCanvas.toDataURL('image/webp', 0.9);
    const chosen = webp.startsWith('data:image/webp')
      ? webp
      : finalCanvas.toDataURL('image/png');
    if (chosen.length <= maxBytes) {
      return chosen;
    }
    const jpeg = finalCanvas.toDataURL('image/jpeg', 0.86);
    if (jpeg.length <= maxBytes) {
      return jpeg;
    }
  }
  return null;
}

/**
 * Bakes local PDF visual regions (Math prompts, figures, and visual MCQ choices A-D)
 * into compact WebP/PNG data URLs so every visitor in the shared Public Firestore Bank
 * sees crisp Math formulas and coordinate-plane graphs without needing the Admin's PDF file.
 */
export async function bakePdfVisualsForCloud(
  questions: SATQuestion[],
  onProgress?: (current: number, total: number) => void
): Promise<SATQuestion[]> {
  const needsBakeIndices: number[] = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const needsMain = !q.imageUrl && Boolean(q.figureRegion || (q.promptRegions && q.promptRegions.length > 0));
    const needsChoices = q.choices.some((c) => !c.imageUrl && Boolean(c.imageRegion));
    if (needsMain || needsChoices) {
      needsBakeIndices.push(i);
    }
  }
  if (needsBakeIndices.length === 0) return questions;

  const out = [...questions];
  for (let n = 0; n < needsBakeIndices.length; n++) {
    const idx = needsBakeIndices[n];
    const q = out[idx];
    let imageUrl = q.imageUrl;
    let imageAlt = q.imageAlt;

    if (!imageUrl) {
      if (q.promptRegions && q.promptRegions.length > 0) {
        const baked = await renderCompactPdfRegionsDataUrl(q.promptRegions, 240_000, 1.9);
        if (baked) {
          imageUrl = baked;
          imageAlt = imageAlt || `Math prompt for Question ${q.externalId}`;
        }
      } else if (q.figureRegion) {
        const baked = await renderCompactPdfRegionsDataUrl([q.figureRegion], 240_000, 1.9);
        if (baked) {
          imageUrl = baked;
          imageAlt = imageAlt || `Figure for Question ${q.externalId}`;
        }
      }
    }

    let choices = q.choices;
    if (q.choices.some((c) => !c.imageUrl && Boolean(c.imageRegion))) {
      const nextChoices = [];
      for (const ch of q.choices) {
        if (!ch.imageUrl && ch.imageRegion) {
          const bakedChoice = await renderCompactPdfRegionsDataUrl([ch.imageRegion], 42_000, 1.85);
          nextChoices.push(bakedChoice ? { ...ch, imageUrl: bakedChoice } : ch);
        } else {
          nextChoices.push(ch);
        }
      }
      choices = nextChoices;
    }

    out[idx] = { ...q, imageUrl, imageAlt, choices };
    onProgress?.(n + 1, needsBakeIndices.length);
    if (n % 8 === 7) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  return out;
}

export const CLOUD_SAT_CACHE_KEY = 'cloud_sat_bank_v1';

export interface CloudSatBankCache {
  questions: SATQuestion[];
  docIds: string[];
  fixCounts: Record<string, number>;
  updatedAtById: Record<string, string>;
  syncedAt: string;
}

/**
 * Strips volatile runtime-only flags (`needsHydration`, `hasVisualAsset`) before persisting
 * full question payloads to Supabase or IndexedDB clean records.
 */
export function stripRuntimeQuestionMeta(q: SATQuestion): SATQuestion {
  if (q.needsHydration === undefined && q.hasVisualAsset === undefined) return q;
  const copy = { ...q };
  delete copy.needsHydration;
  delete copy.hasVisualAsset;
  return copy;
}

/**
 * Saves the full imported question bank (even 5,000+ questions) into IndexedDB
 * without hitting localStorage's ~5MB quota.
 */
export async function saveImportedQuestionsToDb(questions: SATQuestion[]): Promise<void> {
  const db = await openDb();
  if (!db) return;

  const importedOnly = questions.filter((q) => q.source === 'imported');
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put({
        key: QUESTIONS_KV_KEY,
        value: importedOnly,
        updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadImportedQuestionsFromDb(): Promise<SATQuestion[] | null> {
  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(QUESTIONS_KV_KEY);
      req.onsuccess = () => {
        const rec = req.result as { key: string; value?: SATQuestion[] } | undefined;
        if (rec && Array.isArray(rec.value)) {
          resolve(rec.value);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCloudSatBankCache(cache: CloudSatBankCache): Promise<void> {
  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put({
        key: CLOUD_SAT_CACHE_KEY,
        value: cache,
        updatedAt: cache.syncedAt,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadCloudSatBankCache(): Promise<CloudSatBankCache | null> {
  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(CLOUD_SAT_CACHE_KEY);
      req.onsuccess = () => {
        const rec = req.result as { key: string; value?: CloudSatBankCache } | undefined;
        if (rec?.value && Array.isArray(rec.value.questions)) {
          resolve(rec.value);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function patchCloudSatBankCache(params: {
  upsertQuestions?: SATQuestion[];
  deleteDocIds?: string[];
  fixCountsPatch?: Record<string, number>;
  updatedAtPatch?: Record<string, string>;
  sanitizeId: (rawId: string) => string;
}): Promise<void> {
  const existing = await loadCloudSatBankCache();
  if (!existing) return;

  const { upsertQuestions = [], deleteDocIds = [], fixCountsPatch, updatedAtPatch, sanitizeId } = params;
  const deleteSet = new Set(deleteDocIds.map(sanitizeId));
  const upsertByDocId = new Map<string, SATQuestion>();
  for (const q of upsertQuestions) {
    upsertByDocId.set(sanitizeId(q.id), q);
  }

  const nextDocIdSet = new Set(existing.docIds.filter((id) => !deleteSet.has(id)));
  const nextQuestions: SATQuestion[] = [];
  const seenDocIds = new Set<string>();

  for (const q of existing.questions) {
    const docId = sanitizeId(q.id);
    if (deleteSet.has(docId)) continue;
    const replacement = upsertByDocId.get(docId);
    if (replacement) {
      nextQuestions.push(replacement);
      nextDocIdSet.add(docId);
      seenDocIds.add(docId);
    } else {
      nextQuestions.push(q);
      seenDocIds.add(docId);
    }
  }

  for (const [docId, q] of upsertByDocId.entries()) {
    if (!seenDocIds.has(docId) && !deleteSet.has(docId)) {
      nextQuestions.unshift(q);
      nextDocIdSet.add(docId);
    }
  }

  const nextFixCounts = { ...existing.fixCounts, ...(fixCountsPatch || {}) };
  const nextUpdatedAtById = { ...existing.updatedAtById, ...(updatedAtPatch || {}) };
  for (const delId of deleteSet) {
    delete nextUpdatedAtById[delId];
  }

  await saveCloudSatBankCache({
    questions: nextQuestions,
    docIds: Array.from(nextDocIdSet),
    fixCounts: nextFixCounts,
    updatedAtById: nextUpdatedAtById,
    syncedAt: new Date().toISOString(),
  });
}
