import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  SAT_LEAN_INDEX_SELECT,
  SAT_MAX_ROWS_CAP,
  SAT_PAGE_SIZE,
  mapFullRowToQuestion,
  mapLeanRowToQuestion,
} from '@/utils/satQuestionProjection';
import type { SATQuestion } from '@/types/sat';

function getSatReadClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function sanitizeDocId(rawId: string): string {
  return rawId.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140) || `q-${Date.now()}`;
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  async function runWorker() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx]);
    }
  }

  const count = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: count }, () => runWorker()));
  return results;
}

async function fetchVisualDocIds(db: SupabaseClient): Promise<Set<string>> {
  const ids = new Set<string>();

  async function collectIds(
    applyFilter: (
      query: ReturnType<ReturnType<SupabaseClient['from']>['select']>
    ) => ReturnType<ReturnType<SupabaseClient['from']>['select']>
  ) {
    const { count } = await applyFilter(
      db.from('sat_questions').select('id', { count: 'exact', head: true })
    );
    const total = Math.min(count || 0, SAT_MAX_ROWS_CAP);
    if (total === 0) return;

    const offsets: number[] = [];
    for (let off = 0; off < total; off += SAT_PAGE_SIZE) {
      offsets.push(off);
    }

    const pages = await runWithConcurrency(offsets, 4, async (off) => {
      const { data, error } = await applyFilter(
        db.from('sat_questions').select('id')
      )
        .order('id', { ascending: true })
        .range(off, off + SAT_PAGE_SIZE - 1);
      if (error || !data) return [];
      return data as unknown as Array<{ id: string }>;
    });

    for (const page of pages) {
      for (const row of page) {
        if (row.id) ids.add(String(row.id));
      }
    }
  }

  await Promise.all([
    collectIds((q) => q.not('payload->>imageUrl', 'is', null)),
    collectIds((q) => q.ilike('payload->>choices', '%"imageUrl":%')),
  ]);
  return ids;
}

export async function GET(request: Request) {
  const db = getSatReadClient();
  if (!db) {
    return Response.json(
      { available: false, error: 'Supabase not configured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode') || 'manifest';

  try {
    if (mode === 'manifest') {
      const [{ count, error: countError }, visualIds] = await Promise.all([
        db.from('sat_questions').select('id', { count: 'exact', head: true }),
        fetchVisualDocIds(db),
      ]);

      if (countError) {
        return Response.json(
          { available: false, error: countError.message },
          { status: 500, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const totalCount = Math.min(count || 0, SAT_MAX_ROWS_CAP);
      const offsets: number[] = [];
      for (let off = 0; off < totalCount; off += SAT_PAGE_SIZE) {
        offsets.push(off);
      }

      const pages = await runWithConcurrency(offsets, 6, async (off) => {
        const { data, error } = await db
          .from('sat_questions')
          .select('id, updated_at, fix_count')
          .order('id', { ascending: true })
          .range(off, off + SAT_PAGE_SIZE - 1);
        if (error || !data) return [];
        return data as Array<{
          id: string;
          updated_at?: string | null;
          fix_count?: number | null;
        }>;
      });

      const rows: Array<{
        id: string;
        updatedAt: string;
        fixCount: number;
        hasVisual: boolean;
      }> = [];
      for (const page of pages) {
        for (const r of page) {
          const docId = String(r.id);
          rows.push({
            id: docId,
            updatedAt: typeof r.updated_at === 'string' ? r.updated_at : '',
            fixCount: typeof r.fix_count === 'number' && r.fix_count > 0 ? r.fix_count : 0,
            hasVisual: visualIds.has(docId),
          });
        }
      }

      return Response.json(
        { available: true, totalCount: rows.length, rows },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (mode === 'index') {
      const offset = Math.max(0, Number(searchParams.get('offset') || 0));
      const limit = Math.min(SAT_PAGE_SIZE, Math.max(1, Number(searchParams.get('limit') || SAT_PAGE_SIZE)));

      const { data, error } = await db
        .from('sat_questions')
        .select(SAT_LEAN_INDEX_SELECT)
        .order('id', { ascending: true })
        .range(offset, offset + limit - 1);

      if (error) {
        return Response.json(
          { available: false, error: error.message },
          { status: 500, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const items: SATQuestion[] = [];
      const docIds: string[] = [];
      const fixCounts: Record<string, number> = {};
      const updatedAtById: Record<string, string> = {};

      for (const rawRow of (data || []) as unknown as Record<string, unknown>[]) {
        const mapped = mapLeanRowToQuestion(rawRow);
        items.push(mapped.question);
        docIds.push(mapped.docId);
        if (mapped.fixCount > 0) {
          fixCounts[mapped.question.id] = mapped.fixCount;
        }
        if (mapped.updatedAt) {
          updatedAtById[mapped.docId] = mapped.updatedAt;
        }
      }

      return Response.json(
        { available: true, items, docIds, fixCounts, updatedAtById },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return Response.json(
      { error: 'Unsupported mode' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return Response.json(
      {
        available: false,
        error: err instanceof Error ? err.message : 'Failed to load SAT questions',
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function POST(request: Request) {
  const db = getSatReadClient();
  if (!db) {
    return Response.json(
      { available: false, error: 'Supabase not configured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const body = (await request.json()) as { ids?: unknown };
    const rawIds = Array.isArray(body?.ids)
      ? body.ids.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
      : [];

    if (rawIds.length === 0) {
      return Response.json(
        { questions: [], fixCounts: {}, updatedAtById: {} },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const cleanIds = Array.from(new Set(rawIds.slice(0, 180).map(sanitizeDocId)));
    const chunks: string[][] = [];
    for (let i = 0; i < cleanIds.length; i += 40) {
      chunks.push(cleanIds.slice(i, i + 40));
    }

    const pages = await runWithConcurrency(chunks, 4, async (chunk) => {
      const { data, error } = await db
        .from('sat_questions')
        .select('id, fix_count, updated_at, payload')
        .in('id', chunk);
      if (error || !data) return [];
      return data as Record<string, unknown>[];
    });

    const questions: SATQuestion[] = [];
    const fixCounts: Record<string, number> = {};
    const updatedAtById: Record<string, string> = {};

    for (const page of pages) {
      for (const row of page) {
        const mapped = mapFullRowToQuestion(row);
        if (!mapped) continue;
        questions.push(mapped.question);
        if (mapped.fixCount > 0) {
          fixCounts[mapped.question.id] = mapped.fixCount;
        }
        if (mapped.updatedAt) {
          updatedAtById[mapped.docId] = mapped.updatedAt;
        }
      }
    }

    return Response.json(
      { questions, fixCounts, updatedAtById },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Failed to hydrate SAT questions' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
