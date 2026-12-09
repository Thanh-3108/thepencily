import { backend, body, fail } from "@/lib/server/backend";

export interface SketchpadNoteRow {
  id: string;
  text: string;
  color: "yellow" | "blue" | "mint" | "rose";
  x: number;
  y: number;
  rotate: number;
  created_at?: string;
}

const VALID_COLORS = new Set(["yellow", "blue", "mint", "rose"]);

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const num = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export async function GET() {
  try {
    const db = backend();
    const { data, error } = await db
      .from("sketchpad_notes")
      .select("id, text, color, x, y, rotate, created_at")
      .order("created_at", { ascending: true })
      .limit(12);

    if (error) {
      // Gracefully fall back if table hasn't been created in Supabase yet
      return Response.json({ notes: [], tableMissing: true });
    }
    return Response.json({ notes: (data || []) as SketchpadNoteRow[] });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const input = (await body(request)) as Record<string, unknown>;
    const text = typeof input.text === "string" ? input.text.trim().slice(0, 160) : "";
    if (!text) {
      return Response.json({ error: "Note text is required." }, { status: 400 });
    }

    const color =
      typeof input.color === "string" && VALID_COLORS.has(input.color)
        ? (input.color as SketchpadNoteRow["color"])
        : "yellow";

    const payload = {
      text,
      color,
      x: Math.round(clamp(input.x, 4, 78, 66)),
      y: Math.round(clamp(input.y, 4, 72, 12)),
      rotate: Math.round(clamp(input.rotate, -6, 6, 2)),
    };

    const db = backend();
    const { data, error } = await db
      .from("sketchpad_notes")
      .insert(payload)
      .select("id, text, color, x, y, rotate, created_at")
      .single();

    if (error) {
      return Response.json({ note: null, tableMissing: true });
    }
    return Response.json({ note: data as SketchpadNoteRow }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const input = (await body(request)) as Record<string, unknown>;
    const id = typeof input.id === "string" ? input.id.trim() : "";
    if (!id) {
      return Response.json({ error: "Note id is required." }, { status: 400 });
    }

    const db = backend();
    const { error } = await db
      .from("sketchpad_notes")
      .update({
        x: Math.round(clamp(input.x, 4, 78, 50)),
        y: Math.round(clamp(input.y, 4, 72, 20)),
      })
      .eq("id", id);

    if (error) {
      return Response.json({ ok: false, tableMissing: true });
    }
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get("id")?.trim() || "";
    if (!id) {
      return Response.json({ error: "Note id is required." }, { status: 400 });
    }

    const db = backend();
    const { error } = await db.from("sketchpad_notes").delete().eq("id", id);
    if (error) {
      return Response.json({ ok: false, tableMissing: true });
    }
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
