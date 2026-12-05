import type {
  PdfRegionRef,
  SATDifficulty,
  SATDomain,
  SATQuestion,
  SATSection,
} from '../types/sat';

export const SAT_PAGE_SIZE = 1000;
export const SAT_MAX_ROWS_CAP = 20000;

/**
 * Lightweight PostgREST JSONB projection that excludes giant base64 `imageUrl`
 * and `choices` blobs during initial bank indexing (~85-95% smaller over the wire).
 */
export const SAT_LEAN_INDEX_SELECT = `
  id,
  fix_count,
  updated_at,
  external_id,
  section,
  domain,
  difficulty,
  source,
  q_id:payload->>id,
  q_externalId:payload->>externalId,
  q_assessment:payload->>assessment,
  q_section:payload->>section,
  q_domain:payload->>domain,
  q_skill:payload->>skill,
  q_difficulty:payload->>difficulty,
  q_format:payload->>format,
  q_stem:payload->>stem,
  q_passage:payload->>passage,
  q_correctAnswer:payload->>correctAnswer,
  q_rationale:payload->>rationale,
  q_source:payload->>source,
  q_importedAt:payload->>importedAt,
  q_imageAlt:payload->>imageAlt,
  q_imageCaption:payload->>imageCaption,
  q_figureRegion:payload->figureRegion,
  q_promptRegions:payload->promptRegions,
  q_rationaleRegions:payload->rationaleRegions,
  q_answerRegion:payload->answerRegion
`.replace(/\s+/g, '');

function asSection(raw: unknown): SATSection {
  return raw === 'Math' ? 'Math' : 'Reading and Writing';
}

function asDifficulty(raw: unknown): SATDifficulty {
  if (raw === 'Easy' || raw === 'Hard') return raw;
  return 'Medium';
}

function asString(raw: unknown): string | undefined {
  return typeof raw === 'string' && raw.length > 0 ? raw : undefined;
}

export function mapLeanRowToQuestion(
  row: Record<string, unknown>,
  visualDocIds?: ReadonlySet<string>
): {
  question: SATQuestion;
  docId: string;
  fixCount: number;
  updatedAt: string;
} {
  const docId = String(row.id || '');
  const id = asString(row.q_id) || docId;
  const externalId = asString(row.q_externalId) || asString(row.external_id) || id;
  const format = row.q_format === 'spr' ? 'spr' : 'mcq';
  const imageAlt = asString(row.q_imageAlt);
  const figureRegion = (row.q_figureRegion as PdfRegionRef | null | undefined) || undefined;
  const promptRegions = Array.isArray(row.q_promptRegions)
    ? (row.q_promptRegions as PdfRegionRef[])
    : undefined;
  const rationaleRegions = Array.isArray(row.q_rationaleRegions)
    ? (row.q_rationaleRegions as PdfRegionRef[])
    : undefined;
  const answerRegion = (row.q_answerRegion as PdfRegionRef | null | undefined) || undefined;

  const hasVisualAsset = Boolean(
    visualDocIds?.has(docId) ||
      imageAlt ||
      figureRegion ||
      (promptRegions && promptRegions.length > 0)
  );

  const question: SATQuestion = {
    id,
    externalId,
    assessment: asString(row.q_assessment) || 'SAT',
    section: asSection(row.q_section ?? row.section),
    domain: String(row.q_domain ?? row.domain ?? 'Algebra') as SATDomain,
    skill: String(row.q_skill || ''),
    difficulty: asDifficulty(row.q_difficulty ?? row.difficulty),
    format,
    passage: asString(row.q_passage),
    imageAlt,
    imageCaption: asString(row.q_imageCaption),
    figureRegion,
    promptRegions,
    rationaleRegions,
    answerRegion,
    stem: String(row.q_stem || ''),
    choices: [],
    correctAnswer: String(row.q_correctAnswer || ''),
    rationale: String(row.q_rationale || ''),
    source: row.q_source === 'built-in' || row.source === 'built-in' ? 'built-in' : 'imported',
    importedAt: asString(row.q_importedAt),
    hasVisualAsset,
    needsHydration: format === 'mcq' || hasVisualAsset,
  };

  const fixCount = typeof row.fix_count === 'number' && row.fix_count > 0 ? row.fix_count : 0;
  const updatedAt = typeof row.updated_at === 'string' ? row.updated_at : '';

  return { question, docId, fixCount, updatedAt };
}

export function mapFullRowToQuestion(row: Record<string, unknown>): {
  question: SATQuestion;
  docId: string;
  fixCount: number;
  updatedAt: string;
} | null {
  const docId = String(row.id || '');
  const fixCount = typeof row.fix_count === 'number' && row.fix_count > 0 ? row.fix_count : 0;
  const updatedAt = typeof row.updated_at === 'string' ? row.updated_at : '';
  const payload = row.payload as SATQuestion | null | undefined;

  if (payload && payload.id) {
    const hasVisualAsset = Boolean(
      payload.imageUrl ||
        payload.figureRegion ||
        (payload.promptRegions && payload.promptRegions.length > 0) ||
        (Array.isArray(payload.choices) &&
          payload.choices.some((c) => Boolean(c.imageUrl || c.imageRegion)))
    );
    return {
      question: {
        ...payload,
        hasVisualAsset,
        needsHydration: false,
      },
      docId,
      fixCount,
      updatedAt,
    };
  }

  if (row.id && row.stem) {
    const choices = Array.isArray(row.choices)
      ? (row.choices as SATQuestion['choices'])
      : [];
    const imageUrl = typeof row.image_url === 'string' ? row.image_url : undefined;
    const reconstructed: SATQuestion = {
      id: docId,
      externalId: String(row.external_id || docId),
      assessment: String(row.assessment || 'SAT'),
      section: asSection(row.section),
      domain: String(row.domain || 'Algebra') as SATDomain,
      skill: String(row.skill || ''),
      difficulty: asDifficulty(row.difficulty),
      format: row.format === 'spr' ? 'spr' : 'mcq',
      passage: typeof row.passage === 'string' ? row.passage : undefined,
      imageUrl,
      imageAlt: typeof row.image_alt === 'string' ? row.image_alt : undefined,
      stem: String(row.stem),
      choices,
      correctAnswer: String(row.correct_answer || ''),
      rationale: String(row.rationale || ''),
      source: row.source === 'built-in' ? 'built-in' : 'imported',
      importedAt: typeof row.imported_at === 'string' ? row.imported_at : undefined,
      hasVisualAsset: Boolean(imageUrl || choices.some((c) => Boolean(c.imageUrl))),
      needsHydration: false,
    };
    return { question: reconstructed, docId, fixCount, updatedAt };
  }

  return null;
}
