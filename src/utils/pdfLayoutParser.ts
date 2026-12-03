import {
  ParseResult,
  PdfRegionRef,
  QuestionFormat,
  SATChoice,
  SATQuestion,
} from '../types/sat';
import {
  extractSuiteMetadata,
  normalizeDifficulty,
  repairPdfKerning,
  resolveCorrectAnswer,
  splitPassageAndStem,
  unwrapParagraph,
} from './satBankParser';

export interface PdfBox {
  minX: number;
  minY: number; // PDF bottom-up Y
  maxX: number;
  maxY: number;
}

export interface PageLine {
  text: string;
  y: number; // PDF bottom-up baseline Y
  minX: number;
  maxX: number;
  height: number;
  /** True when consecutive text runs had a wide inline gap (typical of MathJax SVG/XObject equations) */
  hasMathGap?: boolean;
  /** True when text runs used MathJax/STIX/Symbol fonts, math Unicode glyphs, or super/subscript offsets */
  hasMathFont?: boolean;
  /** Exact right X edge of the leading "A." / "B." / "C." / "D." prefix when present */
  labelEndX?: number;
}

export interface ExtractedPageLayout {
  pageNumber: number;
  width: number;
  height: number;
  lines: PageLine[];
  vectorBoxes: PdfBox[];
  imageBoxes: PdfBox[];
}

type Matrix6 = [number, number, number, number, number, number];

function multiplyMatrix(m1: Matrix6, m2: Matrix6): Matrix6 {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function transformPoint(m: Matrix6, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

export interface PdfOpsConstants {
  save: number;
  restore: number;
  transform: number;
  constructPath: number;
  clip: number;
  eoClip: number;
  endPath: number;
  paintImageXObject: number;
  paintInlineImageXObject: number;
  paintImageMaskXObject: number;
}

const MATH_FONT_NAME_REGEX =
  /(?:math|mjx|cmmi|cmr|cmsy|cmex|stix|cambria\s*math|symbol|ka?tex|euclid)/i;

const MATH_UNICODE_REGEX = /[\u2200-\u22FF\u2113\u0391-\u03C9\u00B2\u00B3\u00B9\u2070-\u209F\uD835]/;

/**
 * Extracts structured reading-order text lines WITH exact bounding coordinates,
 * inline MathJax gap/font hints, plus all non-clipping vector path boxes and
 * embedded raster image boxes (including small inline MathJax raster images) from a PDF page.
 */
export function buildExtractedPageLayout(
  pageNumber: number,
  pageWidth: number,
  pageHeight: number,
  textItems: ReadonlyArray<{
    str?: string;
    transform?: number[];
    width?: number;
    height?: number;
    fontName?: string;
  }>,
  opList: { fnArray: number[]; argsArray: unknown[] } | null,
  OPS: PdfOpsConstants
): ExtractedPageLayout {
  // 1. Group text items into clean horizontal lines preserving X/Y geometry & math signals
  const lines: PageLine[] = [];
  let lastY: number | null = null;
  let lastEndX: number | null = null;
  let currentText = '';
  let currentY = 0;
  let currentMinX = Infinity;
  let currentMaxX = 0;
  let currentHeight = 10;
  let currentHasMathGap = false;
  let currentHasMathFont = false;
  let currentLabelEndX: number | undefined;
  let lineTokenCount = 0;

  const flushLine = () => {
    const trimmed = currentText.trim();
    if (trimmed) {
      lines.push({
        text: trimmed,
        y: currentY,
        minX: Number.isFinite(currentMinX) ? currentMinX : 0,
        maxX: currentMaxX,
        height: currentHeight,
        ...(currentHasMathGap ? { hasMathGap: true } : {}),
        ...(currentHasMathFont ? { hasMathFont: true } : {}),
        ...(currentLabelEndX !== undefined ? { labelEndX: currentLabelEndX } : {}),
      });
    }
    currentText = '';
    currentMinX = Infinity;
    currentMaxX = 0;
    currentHeight = 10;
    currentHasMathGap = false;
    currentHasMathFont = false;
    currentLabelEndX = undefined;
    lineTokenCount = 0;
  };

  for (const item of textItems) {
    if (typeof item.str !== 'string' || item.str === '') continue;
    const str = item.str;
    const tr = item.transform;
    const x = tr ? tr[4] : 0;
    const rawY = tr ? tr[5] : 0;
    const y = Math.round(rawY);
    const fontSize = tr ? Math.abs(tr[0]) || Math.abs(tr[3]) || 10 : 10;
    const itemHeight =
      typeof item.height === 'number' && item.height > 1 ? item.height : fontSize;
    const itemWidth = typeof item.width === 'number' ? item.width : 0;
    const isMathToken =
      (typeof item.fontName === 'string' && MATH_FONT_NAME_REGEX.test(item.fontName)) ||
      MATH_UNICODE_REGEX.test(str);

    if (lastY !== null && Math.abs(y - lastY) > 4.5) {
      flushLine();
      currentText = str === ' ' ? '' : str;
      currentY = y;
      if (str !== ' ') {
        currentMinX = x;
        currentMaxX = x + itemWidth;
        currentHeight = itemHeight;
        if (isMathToken) currentHasMathFont = true;
        lineTokenCount = 1;
        if (/^[A-D][.)]$/.test(str.trim())) {
          currentLabelEndX = x + itemWidth;
        }
      }
      lastEndX = x + itemWidth;
    } else {
      if (!currentText) {
        currentY = y;
        currentHeight = itemHeight;
      } else if (str.trim() && Math.abs(y - currentY) >= 1.5 && Math.abs(y - currentY) <= 4.5) {
        // Superscript / subscript vertical baseline shift within same line
        currentHasMathFont = true;
      }

      if (str === ' ') {
        if (currentText && !currentText.endsWith(' ')) {
          currentText += ' ';
        }
        if (itemWidth > 0) {
          lastEndX = x + itemWidth;
        }
      } else {
        const gap = lastEndX !== null ? x - lastEndX : 0;
        const needSpace =
          Boolean(currentText) &&
          !currentText.endsWith(' ') &&
          !str.startsWith(' ') &&
          gap > fontSize * 0.08;

        // Wide inline gap between two prose chunks signals an embedded MathJax SVG/XObject formula
        if (currentText.trim().length > 0 && gap > Math.max(fontSize * 1.45, 13)) {
          currentHasMathGap = true;
        }
        if (isMathToken) {
          currentHasMathFont = true;
        }

        const prevTrimmed = currentText.trim();
        currentText += (needSpace ? ' ' : '') + str;
        lineTokenCount++;

        if (lineTokenCount === 1 && /^[A-D][.)]$/.test(str.trim())) {
          currentLabelEndX = x + itemWidth;
        } else if (
          lineTokenCount === 2 &&
          /^[A-D]$/.test(prevTrimmed) &&
          /^[.)]$/.test(str.trim())
        ) {
          currentLabelEndX = x + itemWidth;
        }

        currentMinX = Math.min(currentMinX, x);
        currentMaxX = Math.max(currentMaxX, x + itemWidth);
        currentHeight = Math.max(currentHeight, itemHeight);
        lastEndX = x + itemWidth;
      }
    }
    lastY = y;
  }
  flushLine();

  // 2. Extract vector path boxes & embedded raster image boxes from operator list
  const vectorBoxes: PdfBox[] = [];
  const imageBoxes: PdfBox[] = [];

  if (opList) {
    let ctm: Matrix6 = [1, 0, 0, 1, 0, 0];
    const stack: Matrix6[] = [];

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i] as unknown[] | undefined;

      if (fn === OPS.save) {
        stack.push([...ctm] as Matrix6);
      } else if (fn === OPS.restore) {
        const prev = stack.pop();
        if (prev) ctm = prev;
      } else if (fn === OPS.transform && Array.isArray(args) && args.length >= 6) {
        ctm = multiplyMatrix(ctm, [
          Number(args[0]),
          Number(args[1]),
          Number(args[2]),
          Number(args[3]),
          Number(args[4]),
          Number(args[5]),
        ]);
      } else if (fn === OPS.constructPath && Array.isArray(args) && args.length >= 3) {
        const paintOp = Number(args[0]);
        if (paintOp === OPS.clip || paintOp === OPS.eoClip || paintOp === OPS.endPath) {
          continue;
        }
        const mm = args[2] as ArrayLike<number> | null | undefined;
        if (!mm || mm.length < 4) continue;
        const c1 = transformPoint(ctm, mm[0], mm[1]);
        const c2 = transformPoint(ctm, mm[2], mm[1]);
        const c3 = transformPoint(ctm, mm[0], mm[3]);
        const c4 = transformPoint(ctm, mm[2], mm[3]);
        const minX = Math.max(0, Math.min(c1[0], c2[0], c3[0], c4[0]));
        const maxX = Math.min(pageWidth, Math.max(c1[0], c2[0], c3[0], c4[0]));
        const minY = Math.max(0, Math.min(c1[1], c2[1], c3[1], c4[1]));
        const maxY = Math.min(pageHeight, Math.max(c1[1], c2[1], c3[1], c4[1]));
        const w = maxX - minX;
        const h = maxY - minY;
        // Skip full-page white background fills / page border clips
        if (w > pageWidth * 0.92 && h > pageHeight * 0.9) continue;
        if (w <= 0.1 && h <= 0.1) continue;
        vectorBoxes.push({ minX, minY, maxX, maxY });
      } else if (
        fn === OPS.paintImageXObject ||
        fn === OPS.paintInlineImageXObject ||
        fn === OPS.paintImageMaskXObject
      ) {
        const c1 = transformPoint(ctm, 0, 0);
        const c2 = transformPoint(ctm, 1, 0);
        const c3 = transformPoint(ctm, 0, 1);
        const c4 = transformPoint(ctm, 1, 1);
        const minX = Math.max(0, Math.min(c1[0], c2[0], c3[0], c4[0]));
        const maxX = Math.min(pageWidth, Math.max(c1[0], c2[0], c3[0], c4[0]));
        const minY = Math.max(0, Math.min(c1[1], c2[1], c3[1], c4[1]));
        const maxY = Math.min(pageHeight, Math.max(c1[1], c2[1], c3[1], c4[1]));
        const w = maxX - minX;
        const h = maxY - minY;
        // Keep even small inline MathJax raster images (e.g., "-2", "l", "1/4"), skipping only 1-3pt dots and full-page backdrops
        if (w >= 4 && h >= 4 && !(w > pageWidth * 0.96 && h > pageHeight * 0.92)) {
          imageBoxes.push({ minX, minY, maxX, maxY });
        }
      }
    }
  }

  return {
    pageNumber,
    width: pageWidth,
    height: pageHeight,
    lines,
    vectorBoxes,
    imageBoxes,
  };
}

/**
 * Distinguishes meaningful vector graphics/tables/math glyphs from thin horizontal text underlines
 * (e.g., RW "underlined sentence" strokes have h <= 1.8pt and wide width).
 * Note: short horizontal strokes (w <= 36pt) inside Math can be minus signs or fraction bars!
 */
function isGraphicVectorBox(b: PdfBox, allowShortMathBars = false): boolean {
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  if (h <= 1.8 && w > (allowShortMathBars ? 36 : 8)) return false;
  return true;
}

function isStandaloneFigureImage(b: PdfBox): boolean {
  return b.maxX - b.minX >= 32 && b.maxY - b.minY >= 28;
}

function unionBoxes(boxes: PdfBox[]): PdfBox | null {
  if (boxes.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  return { minX, minY, maxX, maxY };
}

function toPdfRegionRef(
  pdfId: string,
  pageWidth: number,
  pageHeight: number,
  pageNumber: number,
  box: PdfBox,
  padX = 8,
  padY = 6
): PdfRegionRef | null {
  const x1 = Math.max(0, box.minX - padX);
  const x2 = Math.min(pageWidth, box.maxX + padX);
  const pdfTop = Math.min(pageHeight, box.maxY + padY);
  const pdfBot = Math.max(0, box.minY - padY);

  const w = x2 - x1;
  const h = pdfTop - pdfBot;
  if (w < 8 || h < 8) return null;

  const yTop = pageHeight - pdfTop;
  return {
    pdfId,
    pageNumber,
    x: Number((x1 / pageWidth).toFixed(4)),
    y: Number((yTop / pageHeight).toFixed(4)),
    w: Number((w / pageWidth).toFixed(4)),
    h: Number((h / pageHeight).toFixed(4)),
  };
}

interface QuestionPageSlice {
  pageNumber: number;
  width: number;
  height: number;
  /** Top boundary of this question on this page (PDF bottom-up Y) */
  topY: number;
  /** Bottom boundary of this question on this page (PDF bottom-up Y) */
  botY: number;
  lines: PageLine[];
  vectorBoxes: PdfBox[];
  imageBoxes: PdfBox[];
}

interface FlatLineRef {
  sliceIdx: number;
  lineIdx: number;
  line: PageLine;
}

function linesToParagraphText(lines: PageLine[]): string {
  if (lines.length === 0) return '';
  const parts: string[] = [];
  let prevY: number | null = null;
  for (const ln of lines) {
    if (prevY !== null && prevY - ln.y > 18) {
      parts.push('');
    }
    parts.push(ln.text);
    prevY = ln.y;
  }
  return repairPdfKerning(parts.join('\n')).trim();
}

function isLikelyLeftAlignedProse(line: PageLine, leftMarginX: number): boolean {
  const width = line.maxX - line.minX;
  const nearLeft = line.minX <= leftMarginX + 18;
  if (nearLeft && width >= 200) return true;
  if (
    nearLeft &&
    /^(?:Which choice|Based on the text|According to the text|What is|What system|At what|In the |The student wants|As used in|Which of the following|If |How many|A |An |The |Line |For )/i.test(
      line.text
    ) &&
    line.text.length >= 24
  ) {
    return true;
  }
  return false;
}

function makeQuestionId(externalId: string, index: number): string {
  const clean = externalId.replace(/[^a-zA-Z0-9_-]/g, '');
  return clean ? `q-${clean}` : `q-pdf-${Date.now()}-${index}`;
}

function detectQuestionLeftMargin(flatLines: FlatLineRef[]): number {
  const anchorXs: number[] = [];
  for (const ref of flatLines) {
    const txt = ref.line.text.trim();
    if (
      /^(?:Question\s+ID|Question$|Answer$|Correct\s+Answers?\s*:|Rationale|Explanation|ID\s*:)/i.test(
        txt
      )
    ) {
      anchorXs.push(ref.line.minX);
    }
  }
  if (anchorXs.length > 0) {
    return Math.min(...anchorXs);
  }
  const allXs = flatLines.map((r) => r.line.minX).filter((x) => Number.isFinite(x) && x >= 0);
  return allXs.length > 0 ? Math.min(...allXs) : 30;
}

/**
 * Detects whether a Math prompt line appears to have missing inline formula symbols
 * (e.g., "Line is defined by ." or "If the line contains the points and , what is the value of k?").
 */
function hasBrokenInlineMathText(text: string): boolean {
  return (
    /\b(?:equation|expression|function|formula|inequality|points?|line|lines|value\s+of|defined\s+by|given\s+by|represented\s+by|equals?|equal\s+to)\s+(?:is|are|in|and|or|,|\.|where|\?)/i.test(
      text
    ) ||
    /(?:^|\s)[,.;]\s*[,.;]/.test(text) ||
    /\(\s*,\s*\)/.test(text) ||
    /\b(?:and|or)\s*,/.test(text)
  );
}

/**
 * Converts a buffered multi-page QuestionSlice[] into a complete SATQuestion
 * with lossless PdfRegionRef crops for vector graphs, charts, tables, inline math prompts,
 * vector/image MCQ choices, and vector rationales.
 */
export function buildQuestionFromSlices(
  pdfId: string,
  slices: QuestionPageSlice[],
  index: number,
  nowIso: string
): {
  question: SATQuestion | null;
  warning?: string;
  mappedVisual: boolean;
  missingKeyAndRationale?: boolean;
} {
  const flatLines: FlatLineRef[] = [];
  for (let s = 0; s < slices.length; s++) {
    for (let l = 0; l < slices[s].lines.length; l++) {
      flatLines.push({ sliceIdx: s, lineIdx: l, line: slices[s].lines[l] });
    }
  }
  if (flatLines.length === 0) {
    return { question: null, mappedVisual: false };
  }

  const leftMarginX = detectQuestionLeftMargin(flatLines);
  const fullBlockText = repairPdfKerning(
    slices.map((s) => linesToParagraphText(s.lines)).join('\n\n')
  );
  const meta = extractSuiteMetadata(fullBlockText, index);
  const { externalId, assessment, section, domain, skill } = meta;
  const isMath = section === 'Math';

  // Locate structural milestones in flatLines
  let questionHeaderIdx = -1;
  let correctAnswerIdx = -1;
  let answerHeaderIdx = -1;
  let rationaleHeaderIdx = -1;

  const secondIdRegex = new RegExp(`^ID\\s*:\\s*${externalId}\\b(?!\\s*Answer)`, 'i');

  for (let i = 0; i < flatLines.length; i++) {
    const txt = flatLines[i].line.text.trim();
    if (questionHeaderIdx === -1 && i > 0 && i < 24) {
      if (/^Question$/i.test(txt) || secondIdRegex.test(txt)) {
        questionHeaderIdx = i;
      }
    }
    if (
      correctAnswerIdx === -1 &&
      i > 0 &&
      /^(?:ID\s*:\s*[A-Za-z0-9_-]+\s+Answer\b|Correct\s+Answers?\s*:|Answer\s+Key\s*:|Acceptable\s+Answers?\s*:|Correct\s+Answer\s+(?:[A-D]|[+-]?\d|[+-]?\.\d)\b)/i.test(
        txt
      )
    ) {
      correctAnswerIdx = i;
    }
  }

  // Always locate Rationale/Explanation even if "Correct Answer:" line is absent (common in Math SPR exports!)
  const rationaleSearchStart =
    correctAnswerIdx !== -1
      ? correctAnswerIdx
      : questionHeaderIdx !== -1
        ? questionHeaderIdx + 1
        : 1;
  for (let i = rationaleSearchStart; i < flatLines.length; i++) {
    const txt = flatLines[i].line.text.trim();
    if (/^(?:Rationale|Explanation)(?:\s*:|\s*$)/i.test(txt)) {
      rationaleHeaderIdx = i;
      break;
    }
  }

  const searchChoicesEnd =
    correctAnswerIdx !== -1
      ? correctAnswerIdx
      : rationaleHeaderIdx !== -1
        ? rationaleHeaderIdx
        : flatLines.length;
  const searchPromptStart = questionHeaderIdx !== -1 ? questionHeaderIdx + 1 : 1;

  for (let i = searchPromptStart; i < searchChoicesEnd; i++) {
    const txt = flatLines[i].line.text.trim();
    if (/^Answer$/i.test(txt)) {
      answerHeaderIdx = i;
      break;
    }
  }

  // Locate A., B., C., D. choice anchors between answerHeader (or promptStart) and searchChoicesEnd
  interface ChoiceAnchor {
    label: 'A' | 'B' | 'C' | 'D';
    flatIdx: number;
    sliceIdx: number;
    line: PageLine;
    inlineText: string;
  }
  const choiceAnchors: ChoiceAnchor[] = [];
  const choiceScanStart = answerHeaderIdx !== -1 ? answerHeaderIdx + 1 : searchPromptStart;
  const expectedOrder: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  const maxChoiceAnchorX = leftMarginX + 34;

  for (let i = choiceScanStart; i < searchChoicesEnd; i++) {
    const ref = flatLines[i];
    const m = /^([A-D])[.)](?:\s+(.*))?$/.exec(ref.line.text.trim());
    if (!m) continue;
    const lbl = m[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
    // Must appear near left margin (dynamically anchored to page margin!) so inline "A." inside prose doesn't trigger
    if (ref.line.minX > maxChoiceAnchorX) continue;
    if (choiceAnchors.length === 0 && lbl !== 'A') continue;
    if (choiceAnchors.some((c) => c.label === lbl)) continue;
    if (lbl !== expectedOrder[choiceAnchors.length]) continue;
    choiceAnchors.push({
      label: lbl,
      flatIdx: i,
      sliceIdx: ref.sliceIdx,
      line: ref.line,
      inlineText: (m[2] || '').trim(),
    });
  }

  const isMCQ = choiceAnchors.length >= 2;
  const promptEndFlatIdx =
    answerHeaderIdx !== -1
      ? answerHeaderIdx
      : isMCQ
        ? choiceAnchors[0].flatIdx
        : correctAnswerIdx !== -1
          ? correctAnswerIdx
          : rationaleHeaderIdx !== -1
            ? rationaleHeaderIdx
            : flatLines.length;

  // Determine exact vertical prompt slice bounds on each page the prompt touches
  const promptStartRef = questionHeaderIdx !== -1 ? flatLines[questionHeaderIdx] : null;
  const promptEndRef = promptEndFlatIdx < flatLines.length ? flatLines[promptEndFlatIdx] : null;
  const promptStartSlice = promptStartRef ? promptStartRef.sliceIdx : 0;
  const promptEndSlice = promptEndRef ? promptEndRef.sliceIdx : slices.length - 1;

  let figureRegion: PdfRegionRef | undefined;
  const promptRegions: PdfRegionRef[] = [];
  const excludedPromptLines = new Set<PageLine>();
  let mappedVisual = false;

  // Analyze prompt slices for inline vector/image math OR standalone figures/charts/tables
  let hasInlineMathInPrompt = false;
  const promptSliceMeta: Array<{
    sliceIdx: number;
    topY: number;
    botY: number;
    lines: PageLine[];
    graphicBoxes: PdfBox[];
    imageBoxes: PdfBox[];
  }> = [];

  for (let s = promptStartSlice; s <= promptEndSlice; s++) {
    const slice = slices[s];
    const topY =
      promptStartRef && promptStartRef.sliceIdx === s
        ? promptStartRef.line.y - 3
        : slice.topY;
    const botY =
      promptEndRef && promptEndRef.sliceIdx === s
        ? promptEndRef.line.y + Math.max(10, promptEndRef.line.height) + 3
        : slice.botY;

    if (topY <= botY + 4) continue;

    const pLines = slice.lines.filter((ln) => {
      if (promptStartRef && promptStartRef.sliceIdx === s && ln.y >= promptStartRef.line.y - 2) {
        return false;
      }
      if (promptEndRef && promptEndRef.sliceIdx === s && ln.y <= promptEndRef.line.y + 3) {
        return false;
      }
      if (!promptStartRef && s === 0 && ln.y > slice.height - 135) {
        return false;
      }
      return ln.y <= topY + 2 && ln.y >= botY - 2;
    });

    const graphicBoxes = slice.vectorBoxes.filter(
      (b) => isGraphicVectorBox(b, isMath) && b.maxY <= topY + 2 && b.minY >= botY - 2
    );
    const imageBoxes = slice.imageBoxes.filter(
      (b) => b.maxY <= topY + 2 && b.minY >= botY - 2
    );

    if (isMath) {
      const leftPromptLines = pLines.filter(
        (l) => l.minX <= leftMarginX + 24 && l.text.length >= 4
      );

      // Signal 1: Inline MathJax vector paths or small inline MathJax raster images overlapping prompt prose
      let overlappingGlyphs = 0;
      let smallEquationGlyphs = 0;
      const smallMathBoxes = [
        ...graphicBoxes,
        ...imageBoxes.filter((b) => !isStandaloneFigureImage(b) || (b.maxY - b.minY <= 42 && b.maxX - b.minX <= 220)),
      ];

      for (const b of smallMathBoxes) {
        const bh = b.maxY - b.minY;
        const bw = b.maxX - b.minX;
        if (bh > 42 || bw > 220) continue; // Tall graph/diagram/table border, not an inline equation glyph
        smallEquationGlyphs++;
        const midY = (b.minY + b.maxY) / 2;
        if (leftPromptLines.some((l) => midY >= l.y - 8 && midY <= l.y + l.height + 10)) {
          overlappingGlyphs++;
        }
      }

      const gUnion = unionBoxes(smallMathBoxes);
      const totalGraphicHeight = gUnion ? gUnion.maxY - gUnion.minY : 0;

      // Signal 2: Wide inline text gaps (where MathJax SVG/XObject sat), math fonts, or broken inline equation prose
      const hasMathLineHint = leftPromptLines.some(
        (l) => l.hasMathGap || l.hasMathFont || hasBrokenInlineMathText(l.text)
      );

      // Signal 3: Small inline raster images inside the prompt (e.g., MathJax PNG glyphs)
      const hasInlineRasterMath = imageBoxes.some(
        (b) => b.maxY - b.minY <= 44 && b.maxX - b.minX <= 220
      );

      if (
        overlappingGlyphs >= 1 ||
        hasMathLineHint ||
        hasInlineRasterMath ||
        (smallEquationGlyphs >= 3 && totalGraphicHeight < 48)
      ) {
        hasInlineMathInPrompt = true;
      }
    }

    promptSliceMeta.push({
      sliceIdx: s,
      topY,
      botY,
      lines: pLines,
      graphicBoxes,
      imageBoxes,
    });
  }

  if (hasInlineMathInPrompt) {
    // Capture crisp full prompt region(s) so all inline MathJax formulas, fractions & diagrams render at retina quality
    for (const pm of promptSliceMeta) {
      const slice = slices[pm.sliceIdx];
      const allBoxes: PdfBox[] = [
        ...pm.graphicBoxes,
        ...pm.imageBoxes,
        ...pm.lines.map((l) => ({
          minX: l.minX,
          minY: l.y - 4,
          maxX: l.maxX,
          maxY: l.y + Math.max(12, l.height + 3),
        })),
      ];
      const u = unionBoxes(allBoxes);
      if (u) {
        // Ensure full right-edge width when inline math sits at the end of a line (like Screenshot 2 "...slope of line n?")
        const expandedBox: PdfBox = {
          minX: Math.min(u.minX, leftMarginX),
          minY: u.minY,
          maxX: Math.max(u.maxX, Math.min(slice.width - 14, u.maxX + 24)),
          maxY: u.maxY,
        };
        const reg = toPdfRegionRef(
          pdfId,
          slice.width,
          slice.height,
          slice.pageNumber,
          expandedBox,
          10,
          9
        );
        if (reg) {
          promptRegions.push(reg);
          mappedVisual = true;
        }
      }
    }
  } else {
    // Check for standalone visual figure / chart / graph / data table / raster image
    for (const pm of promptSliceMeta) {
      const slice = slices[pm.sliceIdx];
      const largeImages = pm.imageBoxes.filter(isStandaloneFigureImage);
      const visualBoxes = [...largeImages, ...pm.graphicBoxes];
      if (visualBoxes.length === 0) continue;
      const baseUnion = unionBoxes(visualBoxes);
      if (!baseUnion) continue;
      const bw = baseUnion.maxX - baseUnion.minX;
      const bh = baseUnion.maxY - baseUnion.minY;
      const isSignificant =
        largeImages.length > 0 || (pm.graphicBoxes.length >= 4 && bw >= 42 && bh >= 24);
      if (!isSignificant) continue;

      let figMinX = baseUnion.minX;
      let figMaxX = baseUnion.maxX;
      let figMinY = baseUnion.minY;
      let figMaxY = baseUnion.maxY;

      // Absorb non-prose text lines (axis ticks, bar labels, table cells) overlapping the visual band
      const absorbed: PageLine[] = [];
      for (const ln of pm.lines) {
        if (
          ln.y >= figMinY - 14 &&
          ln.y <= figMaxY + 14 &&
          !isLikelyLeftAlignedProse(ln, leftMarginX)
        ) {
          absorbed.push(ln);
        }
      }

      // Absorb centered chart/table titles sitting directly above the visual band (up to Question header)
      const aboveLines = pm.lines
        .filter((ln) => ln.y > figMaxY + 14 && ln.y < pm.topY)
        .sort((a, b) => a.y - b.y);
      let ceilingY = figMaxY;
      for (const ln of aboveLines) {
        if (isLikelyLeftAlignedProse(ln, leftMarginX)) break;
        if (ln.y - ceilingY <= 44) {
          absorbed.push(ln);
          ceilingY = Math.max(ceilingY, ln.y + ln.height);
        } else {
          break;
        }
      }

      // Absorb centered legend / note lines directly below the visual band (stopping before prose)
      const belowLines = pm.lines
        .filter((ln) => ln.y < figMinY - 14 && ln.y > pm.botY)
        .sort((a, b) => b.y - a.y);
      let floorY = figMinY;
      for (const ln of belowLines) {
        if (isLikelyLeftAlignedProse(ln, leftMarginX)) break;
        if (
          floorY - ln.y <= 30 &&
          (ln.minX > leftMarginX + 12 || /^(?:Note|Source):/i.test(ln.text))
        ) {
          absorbed.push(ln);
          floorY = Math.min(floorY, ln.y);
        } else {
          break;
        }
      }

      for (const ln of absorbed) {
        excludedPromptLines.add(ln);
        figMinX = Math.min(figMinX, ln.minX);
        figMaxX = Math.max(figMaxX, ln.maxX);
        figMinY = Math.min(figMinY, ln.y - 3);
        figMaxY = Math.max(figMaxY, ln.y + Math.max(11, ln.height + 2));
      }

      const reg = toPdfRegionRef(
        pdfId,
        slice.width,
        slice.height,
        slice.pageNumber,
        { minX: figMinX, minY: figMinY, maxX: figMaxX, maxY: figMaxY },
        10,
        8
      );
      if (reg && !figureRegion) {
        figureRegion = reg;
        mappedVisual = true;
      }
    }
  }

  // Assemble clean prompt text (excluding absorbed chart/table axis-tick text!)
  const promptTextLines: PageLine[] = [];
  for (const pm of promptSliceMeta) {
    for (const ln of pm.lines) {
      if (!excludedPromptLines.has(ln)) {
        promptTextLines.push(ln);
      }
    }
  }
  const promptBody = linesToParagraphText(promptTextLines)
    .replace(/(?:^|\n)\s*Answer\s*$/i, '')
    .trim();

  const { passage, stem: rawStem } = splitPassageAndStem(promptBody, section);
  const stem =
    rawStem ||
    (promptRegions.length > 0
      ? `Math Question ${externalId} (see rendered formula prompt)`
      : figureRegion
        ? `Question ${externalId} (see figure)`
        : '');

  // Build MCQ choices with accurate prefix offset & tall-fraction vertical bands
  const choices: SATChoice[] = [];
  if (isMCQ) {
    for (let cIdx = 0; cIdx < choiceAnchors.length; cIdx++) {
      const anchor = choiceAnchors[cIdx];
      const nextAnchor = cIdx + 1 < choiceAnchors.length ? choiceAnchors[cIdx + 1] : null;
      const endFlat = nextAnchor ? nextAnchor.flatIdx : searchChoicesEnd;

      // Collect text lines belonging to this choice
      const choiceTextParts: string[] = [];
      if (anchor.inlineText) choiceTextParts.push(anchor.inlineText);
      const choiceExtraLines: PageLine[] = [];
      for (let f = anchor.flatIdx + 1; f < endFlat; f++) {
        choiceTextParts.push(flatLines[f].line.text.trim());
        if (flatLines[f].sliceIdx === anchor.sliceIdx) {
          choiceExtraLines.push(flatLines[f].line);
        }
      }
      const cleanChoiceText = repairPdfKerning(choiceTextParts.join(' ').replace(/\s+/g, ' ').trim());

      // Compute vertical band on anchor's slice for visual vector/image check
      const slice = slices[anchor.sliceIdx];
      const prevAnchorOnPage =
        cIdx > 0 && choiceAnchors[cIdx - 1].sliceIdx === anchor.sliceIdx
          ? choiceAnchors[cIdx - 1]
          : null;
      const nextAnchorOnPage =
        nextAnchor && nextAnchor.sliceIdx === anchor.sliceIdx ? nextAnchor : null;

      // Upper bound of this choice's band (generous for tall stacked fractions like (1/8, 0))
      let bandTopY = anchor.line.y + 20;
      if (prevAnchorOnPage) {
        const gap = prevAnchorOnPage.line.y - anchor.line.y;
        bandTopY = anchor.line.y + Math.min(26, Math.max(12, gap * 0.48));
      } else if (answerHeaderIdx !== -1 && flatLines[answerHeaderIdx].sliceIdx === anchor.sliceIdx) {
        bandTopY = Math.min(bandTopY, flatLines[answerHeaderIdx].line.y - 3);
      }

      // Lower bound of this choice's band
      let bandBotY = slice.botY;
      if (nextAnchorOnPage) {
        const gap = anchor.line.y - nextAnchorOnPage.line.y;
        bandBotY = nextAnchorOnPage.line.y + Math.min(24, Math.max(10, gap * 0.46));
      } else if (
        correctAnswerIdx !== -1 &&
        flatLines[correctAnswerIdx].sliceIdx === anchor.sliceIdx
      ) {
        bandBotY = flatLines[correctAnswerIdx].line.y + 14;
      } else if (
        rationaleHeaderIdx !== -1 &&
        flatLines[rationaleHeaderIdx].sliceIdx === anchor.sliceIdx
      ) {
        bandBotY = flatLines[rationaleHeaderIdx].line.y + 14;
      }

      // Compute the exact right X of the "A." / "B." / "C." / "D." prefix (NEVER use full line maxX when inlineText exists!)
      const labelRightX =
        anchor.inlineText === ''
          ? Math.max(anchor.line.minX + 12, anchor.line.maxX + 1.5)
          : anchor.line.labelEndX !== undefined
            ? anchor.line.labelEndX + 2
            : anchor.line.minX + Math.max(13, anchor.line.height * 1.35);

      const cGraphics = slice.vectorBoxes.filter((b) => {
        if (!isGraphicVectorBox(b, isMath)) return false;
        const midY = (b.minY + b.maxY) / 2;
        return midY <= bandTopY && midY >= bandBotY && b.maxX > labelRightX;
      });
      const cImages = slice.imageBoxes.filter((b) => {
        const midY = (b.minY + b.maxY) / 2;
        return midY <= bandTopY && midY >= bandBotY && b.maxX > labelRightX;
      });

      const looksLikeBrokenMathChoice =
        isMath &&
        (cleanChoiceText === '' ||
          /^[\s(),./+\-=]+$/.test(cleanChoiceText) ||
          Boolean(anchor.line.hasMathGap) ||
          Boolean(anchor.line.hasMathFont) ||
          choiceExtraLines.some((l) => l.hasMathGap || l.hasMathFont));

      let choiceRegion: PdfRegionRef | undefined;
      const needsVisualChoice =
        cImages.length > 0 ||
        (isMath ? cGraphics.length >= 1 : cGraphics.length >= 2) ||
        looksLikeBrokenMathChoice;

      if (needsVisualChoice) {
        const cropBoxes: PdfBox[] = [...cGraphics, ...cImages];
        if (anchor.inlineText && anchor.line.maxX > labelRightX) {
          cropBoxes.push({
            minX: labelRightX,
            minY: anchor.line.y - 4,
            maxX: anchor.line.maxX,
            maxY: anchor.line.y + Math.max(12, anchor.line.height + 3),
          });
        }
        for (const el of choiceExtraLines) {
          cropBoxes.push({
            minX: Math.max(labelRightX, el.minX),
            minY: el.y - 4,
            maxX: el.maxX,
            maxY: el.y + Math.max(12, el.height + 3),
          });
        }
        let u = unionBoxes(cropBoxes);
        if (!u) {
          // Fallback strip when MathJax Form XObjects sit slightly outside vector ops
          u = {
            minX: labelRightX,
            minY: Math.max(bandBotY, anchor.line.y - 16),
            maxX: Math.min(slice.width - 18, labelRightX + 260),
            maxY: Math.min(bandTopY, anchor.line.y + 18),
          };
        } else {
          u.minX = Math.max(labelRightX - 1, Math.min(u.minX, labelRightX + 6));
          // Keep generous vertical room around baseline for tall fractions / minus signs
          u.minY = Math.max(bandBotY, Math.min(u.minY, anchor.line.y - 5));
          u.maxY = Math.min(bandTopY, Math.max(u.maxY, anchor.line.y + Math.max(12, anchor.line.height + 3)));
        }
        const reg = toPdfRegionRef(pdfId, slice.width, slice.height, slice.pageNumber, u, 6, 5);
        if (reg) {
          choiceRegion = reg;
          mappedVisual = true;
        }
      }

      choices.push({
        label: anchor.label,
        text: cleanChoiceText || (choiceRegion ? '' : `Option ${anchor.label}`),
        imageRegion: choiceRegion,
      });
    }
  }

  // Extract Answer block & Rationale text (working even when "Correct Answer:" line is omitted!)
  const answerBlockStartIdx =
    correctAnswerIdx !== -1
      ? correctAnswerIdx
      : rationaleHeaderIdx !== -1
        ? answerHeaderIdx !== -1 && !isMCQ && answerHeaderIdx < rationaleHeaderIdx
          ? answerHeaderIdx
          : rationaleHeaderIdx
        : -1;
  const answerBlockLines =
    answerBlockStartIdx !== -1 ? flatLines.slice(answerBlockStartIdx).map((r) => r.line) : [];
  const answerBlockText = linesToParagraphText(answerBlockLines);

  const trailingDiffMatch = /Question\s+Difficulty\s*:\s*(Easy|Medium|Hard)/i.exec(answerBlockText);
  const finalDifficulty = trailingDiffMatch
    ? normalizeDifficulty(trailingDiffMatch[1])
    : meta.difficulty;

  let inlineRationaleStart = '';
  if (rationaleHeaderIdx !== -1) {
    const headerTxt = flatLines[rationaleHeaderIdx].line.text.trim();
    const inlineMatch = /^(?:Rationale|Explanation)\s*:\s*(.+)$/i.exec(headerTxt);
    if (inlineMatch) inlineRationaleStart = inlineMatch[1].trim();
  }

  const rationaleLinesList =
    rationaleHeaderIdx !== -1
      ? flatLines.slice(rationaleHeaderIdx + 1)
      : correctAnswerIdx !== -1
        ? flatLines.slice(correctAnswerIdx + 1)
        : [];
  const rawRationaleBody = linesToParagraphText(rationaleLinesList.map((r) => r.line))
    .replace(/Question\s+Difficulty\s*:[^\n]*$/i, '')
    .trim();
  const rawRationale = [inlineRationaleStart, rawRationaleBody].filter(Boolean).join(' ').trim();

  const rationale = rawRationale
    ? rawRationale
        .split(/\n{2,}/)
        .map((p) => unwrapParagraph(p))
        .filter(Boolean)
        .join('\n\n')
    : 'No rationale provided in imported file.';

  // Resolve Correct Answer from explicit line, next-line value, OR Rationale fallback
  const format: QuestionFormat = isMCQ ? 'mcq' : 'spr';
  const resolvedAnswer = resolveCorrectAnswer(answerBlockText, rationale, format);
  let correctAnswer = resolvedAnswer.correctAnswer;

  // Capture crisp rationaleRegions whenever Rationale contains Math equations / fractions / graphics
  const rationaleRegions: PdfRegionRef[] = [];
  if (rationaleHeaderIdx !== -1) {
    const ratStartRef = flatLines[rationaleHeaderIdx];
    let totalRatGraphics = 0;
    let hasRatMathHint = false;
    const ratSliceData: Array<{
      sliceIdx: number;
      boxes: PdfBox[];
    }> = [];

    for (let s = ratStartRef.sliceIdx; s < slices.length; s++) {
      const slice = slices[s];
      const topY = s === ratStartRef.sliceIdx ? ratStartRef.line.y - 3 : slice.topY;
      const botY = slice.botY;
      if (topY <= botY + 4) continue;

      const rGraphics = slice.vectorBoxes.filter(
        (b) => isGraphicVectorBox(b, isMath) && b.maxY <= topY + 2 && b.minY >= botY - 2
      );
      const rImages = slice.imageBoxes.filter(
        (b) => b.maxY <= topY + 2 && b.minY >= botY - 2
      );
      const rLines = slice.lines.filter(
        (ln) =>
          (s !== ratStartRef.sliceIdx || ln.y < ratStartRef.line.y - 2) &&
          ln.y <= topY + 2 &&
          ln.y >= botY - 2
      );

      if (isMath && rLines.some((l) => l.hasMathGap || l.hasMathFont)) {
        hasRatMathHint = true;
      }

      totalRatGraphics += rGraphics.length + rImages.length * 5;
      if (rLines.length > 0 || rGraphics.length > 0 || rImages.length > 0) {
        ratSliceData.push({
          sliceIdx: s,
          boxes: [
            ...rGraphics,
            ...rImages,
            ...rLines.map((l) => ({
              minX: l.minX,
              minY: l.y - 4,
              maxX: l.maxX,
              maxY: l.y + Math.max(12, l.height + 3),
            })),
          ],
        });
      }
    }

    const shouldCropRationale = isMath
      ? totalRatGraphics >= 2 || hasRatMathHint
      : totalRatGraphics >= 10;

    if (shouldCropRationale) {
      for (const rs of ratSliceData) {
        const slice = slices[rs.sliceIdx];
        const u = unionBoxes(rs.boxes);
        if (!u) continue;
        const reg = toPdfRegionRef(pdfId, slice.width, slice.height, slice.pageNumber, u, 8, 7);
        if (reg) {
          rationaleRegions.push(reg);
          mappedVisual = true;
        }
      }
    }
  }

  if (!stem && promptRegions.length === 0) {
    return {
      question: null,
      warning: `Skipped block ${index + 1} (${externalId}): could not locate question stem.`,
      mappedVisual: false,
    };
  }

  // If answer key STILL couldn't be read as plain text, capture a visual crop of the Correct Answer line so Admin can read it instantly
  let answerRegion: PdfRegionRef | undefined;
  let warning: string | undefined;
  let missingKeyAndRationale = false;

  if (!correctAnswer) {
    if (!rawRationale) {
      missingKeyAndRationale = true;
    }
    if (correctAnswerIdx !== -1) {
      const caRef = flatLines[correctAnswerIdx];
      const caSlice = slices[caRef.sliceIdx];
      const nextBoundaryY =
        rationaleHeaderIdx !== -1 && flatLines[rationaleHeaderIdx].sliceIdx === caRef.sliceIdx
          ? flatLines[rationaleHeaderIdx].line.y + 12
          : Math.max(caSlice.botY, caRef.line.y - 26);
      const caBox: PdfBox = {
        minX: Math.max(0, caRef.line.minX - 4),
        minY: Math.min(caRef.line.y - 8, Math.max(nextBoundaryY, caRef.line.y - 24)),
        maxX: Math.min(caSlice.width - 14, Math.max(caRef.line.maxX + 180, caSlice.width * 0.72)),
        maxY: caRef.line.y + Math.max(14, caRef.line.height + 4),
      };
      answerRegion =
        toPdfRegionRef(pdfId, caSlice.width, caSlice.height, caSlice.pageNumber, caBox, 6, 4) ||
        undefined;
    }
    warning = `Question ${externalId} had no parseable "Correct Answer:" value; defaulted to "${format === 'mcq' ? 'A' : '0'}" — set key below before publishing.`;
    correctAnswer = format === 'mcq' ? 'A' : '0';
  }

  const imageAlt =
    promptRegions.length > 0
      ? `Math prompt for Question ${externalId}`
      : figureRegion
        ? `Figure for Question ${externalId}`
        : undefined;

  return {
    question: {
      id: makeQuestionId(externalId, index),
      externalId,
      assessment,
      section,
      domain,
      skill,
      difficulty: finalDifficulty,
      format,
      passage: promptRegions.length > 0 ? undefined : passage || undefined,
      figureRegion,
      promptRegions: promptRegions.length > 0 ? promptRegions : undefined,
      rationaleRegions: rationaleRegions.length > 0 ? rationaleRegions : undefined,
      answerRegion,
      imageAlt,
      stem,
      choices: isMCQ ? choices.sort((a, b) => a.label.localeCompare(b.label)) : [],
      correctAnswer,
      rationale,
      source: 'imported',
      importedAt: nowIso,
    },
    warning,
    mappedVisual,
    missingKeyAndRationale,
  };
}

const QUESTION_ID_LINE_REGEX = /^Question\s+ID\s*[:#]?\s*([A-Za-z0-9_-]{4,16})\b/i;

/**
 * Streaming PDF question builder: feed ExtractedPageLayout pages sequentially so peak RAM stays tiny
 * even on 2,500+ page SAT Educator Suite PDFs.
 */
export class PdfQuestionStreamBuilder {
  private readonly pdfId: string;
  private readonly nowIso = new Date().toISOString();
  private activeSlices: QuestionPageSlice[] = [];
  public readonly questions: SATQuestion[] = [];
  public readonly warnings: string[] = [];
  public mappedVisualCount = 0;
  public totalTextChars = 0;
  private missingKeyAndRationaleCount = 0;

  constructor(pdfId: string) {
    this.pdfId = pdfId;
  }

  private flushActive(): void {
    if (this.activeSlices.length === 0) return;
    const res = buildQuestionFromSlices(
      this.pdfId,
      this.activeSlices,
      this.questions.length,
      this.nowIso
    );
    if (res.warning) this.warnings.push(res.warning);
    if (res.missingKeyAndRationale) this.missingKeyAndRationaleCount++;
    if (res.question) {
      this.questions.push(res.question);
      if (res.mappedVisual) this.mappedVisualCount++;
    }
    this.activeSlices = [];
  }

  public pushPage(page: ExtractedPageLayout): void {
    for (const ln of page.lines) {
      this.totalTextChars += ln.text.length;
    }

    const headerIndices: number[] = [];
    for (let i = 0; i < page.lines.length; i++) {
      if (QUESTION_ID_LINE_REGEX.test(page.lines[i].text.trim())) {
        headerIndices.push(i);
      }
    }

    if (headerIndices.length === 0) {
      if (this.activeSlices.length > 0) {
        this.activeSlices.push({
          pageNumber: page.pageNumber,
          width: page.width,
          height: page.height,
          topY: page.height,
          botY: 0,
          lines: page.lines,
          vectorBoxes: page.vectorBoxes,
          imageBoxes: page.imageBoxes,
        });
      }
      return;
    }

    const firstHeaderIdx = headerIndices[0];
    if (firstHeaderIdx > 0 && this.activeSlices.length > 0) {
      const splitY = page.lines[firstHeaderIdx].y + 14;
      this.activeSlices.push({
        pageNumber: page.pageNumber,
        width: page.width,
        height: page.height,
        topY: page.height,
        botY: splitY,
        lines: page.lines.slice(0, firstHeaderIdx),
        vectorBoxes: page.vectorBoxes.filter((b) => b.minY >= splitY - 2),
        imageBoxes: page.imageBoxes.filter((b) => b.minY >= splitY - 2),
      });
    }

    for (let h = 0; h < headerIndices.length; h++) {
      this.flushActive();
      const startIdx = headerIndices[h];
      const endIdx = h + 1 < headerIndices.length ? headerIndices[h + 1] : page.lines.length;
      const topY = h === 0 && firstHeaderIdx === 0 ? page.height : page.lines[startIdx].y + 18;
      const botY =
        h + 1 < headerIndices.length ? page.lines[headerIndices[h + 1]].y + 14 : 0;

      this.activeSlices = [
        {
          pageNumber: page.pageNumber,
          width: page.width,
          height: page.height,
          topY,
          botY,
          lines: page.lines.slice(startIdx, endIdx),
          vectorBoxes: page.vectorBoxes.filter((b) => b.maxY <= topY + 2 && b.minY >= botY - 2),
          imageBoxes: page.imageBoxes.filter((b) => b.maxY <= topY + 2 && b.minY >= botY - 2),
        },
      ];
    }
  }

  public finalize(): ParseResult {
    this.flushActive();
    const warnings = [...this.warnings];
    if (
      this.questions.length >= 2 &&
      this.missingKeyAndRationaleCount / this.questions.length >= 0.5
    ) {
      warnings.unshift(
        'This PDF appears to have been exported without answer keys or rationales (Questions Only). In College Board SAT Suite Question Bank, check "Include Correct Answers and Explanations" before exporting so all answer keys import automatically.'
      );
    }
    return {
      questions: this.questions,
      formatDetected: this.questions.length > 0 ? 'local-pdf' : 'unknown',
      warnings,
      mappedVisualCount: this.mappedVisualCount,
    };
  }
}
