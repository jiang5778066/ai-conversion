import { NextResponse } from "next/server";

import type { AIActionId } from "@/features/ai/catalog";
import { invokeOpenAiText, readAiRuntimeConfig } from "@/features/ai/runtime";
import { readAppSession } from "@/features/auth/session";
import { getEntitlementState, canUseAiAction } from "@/features/billing/entitlements";
import type { LocaleCode } from "@/features/i18n/types";

type Payload = {
  actionId: AIActionId;
  contextText?: string;
  toolSlug: string;
  locale: LocaleCode;
  fileNames: string[];
};

export async function POST(request: Request) {
  const payload = (await request.json()) as Payload;
  const session = await readAppSession();
  const plan = getEntitlementState(session.plan);

  if (!canUseAiAction(plan, payload.actionId)) {
    return NextResponse.json({ error: "This AI action requires Pro." }, { status: 403 });
  }

  try {
    const config = readAiRuntimeConfig(process.env);
    const output = await invokeOpenAiText(fetch, config, {
      actionId: payload.actionId,
      locale: payload.locale,
      toolSlug: payload.toolSlug,
      fileNames: payload.fileNames,
      contextText: payload.contextText?.trim() || `Files: ${payload.fileNames.join(", ")}`
    });

    return NextResponse.json({ output });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The AI action could not complete.";
    const status = message.includes("OPENAI_API_KEY") ? 503 : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
