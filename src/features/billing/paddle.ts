import { createHmac, timingSafeEqual } from "node:crypto";

import type { PlanId } from "../tools/types";

import type { SubscriptionStatus } from "./types";

type PaddleEnvironment = "sandbox" | "production";

type PaddleCustomData = Record<string, unknown> | null | undefined;

type PaddleSubscriptionItem = {
  price?: {
    id?: string | null;
  } | null;
};

type PaddleSubscriptionPayload = {
  canceled_at?: string | null;
  current_billing_period?: {
    ends_at?: string | null;
  } | null;
  custom_data?: PaddleCustomData;
  customer_id?: string | null;
  id?: string | null;
  items?: PaddleSubscriptionItem[] | null;
  scheduled_change?: {
    action?: string | null;
    effective_at?: string | null;
  } | null;
  status?: string | null;
};

export type PaddleWebhookEvent = {
  data?: PaddleSubscriptionPayload | null;
  event_id: string;
  event_type: string;
  occurred_at?: string | null;
};

export type PaddleSubscriptionUpdate = {
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  currentPeriodEnd: string | null;
  lastEventAt: string;
  plan: PlanId;
  providerCustomerId: string;
  providerPriceId: string | null;
  providerStatus: string;
  providerSubscriptionId: string;
  rawProviderSnapshot: PaddleSubscriptionPayload;
  status: SubscriptionStatus;
  userId: string | null;
};

function readOptionalEnv(name: string): string | null {
  const value = process.env[name]?.trim();

  return value ? value : null;
}

function readRequiredEnv(name: string): string {
  const value = readOptionalEnv(name);

  if (!value) {
    throw new Error(`Missing ${name}. Add it to the environment before using Paddle billing.`);
  }

  return value;
}

function readCustomDataUserId(customData: PaddleCustomData): string | null {
  if (!customData || typeof customData !== "object") {
    return null;
  }

  const directUserId = customData.user_id;
  const camelUserId = customData.userId;

  if (typeof directUserId === "string" && directUserId.trim()) {
    return directUserId.trim();
  }

  if (typeof camelUserId === "string" && camelUserId.trim()) {
    return camelUserId.trim();
  }

  return null;
}

function readSignatureParts(signatureHeader: string): { h1: string[]; timestamp: string | null } {
  const parts = signatureHeader
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);

  const h1: string[] = [];
  let timestamp: string | null = null;

  for (const part of parts) {
    const [key, value] = part.split("=", 2);

    if (!key || !value) {
      continue;
    }

    if (key === "ts") {
      timestamp = value;
    }

    if (key === "h1") {
      h1.push(value);
    }
  }

  return { h1, timestamp };
}

export function hasPaddleClientBillingEnv(): boolean {
  return Boolean(readOptionalEnv("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN") && readOptionalEnv("PADDLE_PRICE_PRO_MONTHLY"));
}

export function hasPaddleServerBillingEnv(): boolean {
  return Boolean(
    readOptionalEnv("PADDLE_API_KEY") &&
      readOptionalEnv("PADDLE_WEBHOOK_SECRET") &&
      readOptionalEnv("PADDLE_PRICE_PRO_MONTHLY")
  );
}

export function readPaddleEnvironment(): PaddleEnvironment {
  return readOptionalEnv("PADDLE_ENV") === "production" ? "production" : "sandbox";
}

export function readPaddleClientEnvironment(): PaddleEnvironment {
  return readOptionalEnv("NEXT_PUBLIC_PADDLE_ENV") === "production" ? "production" : readPaddleEnvironment();
}

export function readPaddleApiKey(): string {
  return readRequiredEnv("PADDLE_API_KEY");
}

export function readPaddleWebhookSecret(): string {
  return readRequiredEnv("PADDLE_WEBHOOK_SECRET");
}

export function readPaddleProPriceId(): string {
  return readRequiredEnv("PADDLE_PRICE_PRO_MONTHLY");
}

export function readPaddleApiBaseUrl(): string {
  return readPaddleEnvironment() === "production"
    ? "https://api.paddle.com"
    : "https://sandbox-api.paddle.com";
}

export function mapPaddleSubscriptionStatus(status: string | null | undefined): SubscriptionStatus {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
      return "past_due";
    case "canceled":
      return "canceled";
    case "paused":
      return "inactive";
    default:
      return "inactive";
  }
}

export function verifyPaddleWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
  nowMs = Date.now(),
  toleranceMs = 5 * 60 * 1000
): boolean {
  if (!signatureHeader) {
    return false;
  }

  const { h1, timestamp } = readSignatureParts(signatureHeader);

  if (!timestamp || h1.length === 0) {
    return false;
  }

  const timestampMs = Number(timestamp) * 1000;

  if (!Number.isFinite(timestampMs) || Math.abs(nowMs - timestampMs) > toleranceMs) {
    return false;
  }

  const digest = createHmac("sha256", secret)
    .update(`${timestamp}:${rawBody}`, "utf8")
    .digest();

  return h1.some((candidate) => {
    if (!/^[a-f0-9]+$/i.test(candidate) || candidate.length !== digest.length * 2) {
      return false;
    }

    const candidateBuffer = Buffer.from(candidate, "hex");

    return timingSafeEqual(candidateBuffer, digest);
  });
}

export function deriveSubscriptionUpdateFromPaddleEvent(
  event: PaddleWebhookEvent,
  proPriceId: string
): PaddleSubscriptionUpdate | null {
  if (!event.event_type.startsWith("subscription.")) {
    return null;
  }

  const payload = event.data;

  if (!payload?.id || !payload.customer_id) {
    return null;
  }

  const providerPriceId = payload.items?.[0]?.price?.id ?? null;

  return {
    cancelAtPeriodEnd: payload.scheduled_change?.action === "cancel",
    canceledAt: payload.canceled_at ?? null,
    currentPeriodEnd: payload.current_billing_period?.ends_at ?? null,
    lastEventAt: event.occurred_at ?? new Date().toISOString(),
    plan: providerPriceId === proPriceId ? "pro" : "free",
    providerCustomerId: payload.customer_id,
    providerPriceId,
    providerStatus: payload.status ?? "inactive",
    providerSubscriptionId: payload.id,
    rawProviderSnapshot: payload,
    status: mapPaddleSubscriptionStatus(payload.status),
    userId: readCustomDataUserId(payload.custom_data)
  };
}

export async function createPaddlePortalOverviewUrl(
  customerId: string,
  subscriptionId?: string | null
): Promise<string> {
  const response = await fetch(`${readPaddleApiBaseUrl()}/customers/${customerId}/portal-sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${readPaddleApiKey()}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      subscription_ids: subscriptionId ? [subscriptionId] : []
    })
  });

  if (!response.ok) {
    throw new Error(`Paddle portal request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as {
    data?: {
      urls?: {
        general?: {
          overview?: string;
        };
      };
    };
  };
  const overviewUrl = payload.data?.urls?.general?.overview;

  if (!overviewUrl) {
    throw new Error("Paddle portal response did not include an overview URL.");
  }

  return overviewUrl;
}
