import { NextResponse } from "next/server";

import { hasSupabasePublicEnv } from "@/features/supabase/env";
import { createSupabaseServerClient } from "@/features/supabase/server";
import type { HistoryEntry } from "@/features/history/types";

type WorkflowHistoryRow = {
  created_at: string;
  filename: string;
  id: string;
  message: string;
  mode: "local" | "hybrid" | "server";
  tool_slug: string;
};

type CreateHistoryPayload = {
  filename: string;
  message: string;
  mode: "local" | "hybrid" | "server";
  toolSlug: string;
};

function toHistoryEntry(row: WorkflowHistoryRow): HistoryEntry {
  return {
    id: row.id,
    toolSlug: row.tool_slug,
    timestamp: row.created_at,
    filename: row.filename,
    mode: row.mode,
    message: row.message
  };
}

export async function GET() {
  if (!hasSupabasePublicEnv()) {
    return NextResponse.json({ entries: [] });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ entries: [] });
  }

  const { data, error } = await supabase
    .from("workflow_history")
    .select("id, tool_slug, filename, mode, message, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20)
    .returns<WorkflowHistoryRow[]>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    entries: (data ?? []).map(toHistoryEntry)
  });
}

export async function POST(request: Request) {
  if (!hasSupabasePublicEnv()) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const payload = (await request.json()) as Partial<CreateHistoryPayload>;

  if (!payload.toolSlug || !payload.filename || !payload.mode || !payload.message) {
    return NextResponse.json({ error: "Missing history payload fields." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("workflow_history")
    .insert({
      user_id: user.id,
      tool_slug: payload.toolSlug,
      filename: payload.filename,
      mode: payload.mode,
      message: payload.message
    })
    .select("id, tool_slug, filename, mode, message, created_at")
    .single<WorkflowHistoryRow>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ entry: toHistoryEntry(data) });
}
