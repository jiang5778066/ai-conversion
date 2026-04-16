import { NextResponse } from "next/server";

import { readAppSession } from "@/features/auth/session";
import { getEntitlementState, canUseTool } from "@/features/billing/entitlements";
import { normalizeLocale } from "@/features/i18n/config";
import { processServerTool } from "@/features/processing/server-processors";
import { getToolBySlug } from "@/features/tools/catalog";

export async function POST(request: Request) {
  const formData = await request.formData();
  const session = await readAppSession();
  const locale = normalizeLocale(String(formData.get("locale") ?? "en"));
  const toolSlug = String(formData.get("toolSlug") ?? "");
  const disclosureAccepted = String(formData.get("disclosureAccepted") ?? "") === "true";
  const pageSelection = String(formData.get("pageSelection") ?? "").trim() || undefined;
  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);
  const tool = getToolBySlug(toolSlug);
  const entitlement = getEntitlementState(session.plan);
  const toolCopy = tool.copy[locale];
  const processingCopy = tool.processing.copy[locale];
  const routeMessages = {
    en: {
      upgrade: "Upgrade to Pro to use this workflow.",
      acknowledge: "Please accept the processing disclosure first.",
      completed: "completed through the launch processing path."
    },
    es: {
      upgrade: "Actualiza a Pro para usar este flujo.",
      acknowledge: "Confirma primero la explicación del procesamiento.",
      completed: "se completó a través de la ruta de procesamiento de lanzamiento."
    },
    ja: {
      upgrade: "このワークフローを使うには Pro へアップグレードしてください。",
      acknowledge: "先に処理内容の説明へ同意してください。",
      completed: "はローンチ時の処理経路で完了しました。"
    },
    zh: {
      upgrade: "使用这个工作流需要升级到专业版。",
      acknowledge: "请先确认处理说明。",
      completed: "已通过当前首发处理路径完成。"
    }
  }[locale];

  if (!canUseTool(entitlement, tool.slug)) {
    return NextResponse.json({ error: routeMessages.upgrade }, { status: 403 });
  }

  if (tool.processing.acknowledgementRequired && !disclosureAccepted) {
    return NextResponse.json({ error: routeMessages.acknowledge }, { status: 400 });
  }

  if (files.length === 0) {
    return NextResponse.json({ error: "Please attach at least one file." }, { status: 400 });
  }

  try {
    const result = await processServerTool(tool.slug, files, locale, { pageSelection });

    return NextResponse.json({
      message: locale === "ja"
        ? `${toolCopy.title}${routeMessages.completed}`
        : `${toolCopy.title} ${routeMessages.completed}`,
      artifactBase64: Buffer.from(new Uint8Array(result.artifact.bytes)).toString("base64"),
      artifactFilename: result.artifact.filename,
      artifactMimeType: result.artifact.mimeType,
      processingSummary: processingCopy.privacyMessage,
      followUpActionIds: tool.aiActions,
      warnings: result.warnings
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Server-assisted processing failed.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
