import { createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  deriveSubscriptionUpdateFromPaddleEvent,
  verifyPaddleWebhookSignature
} from "../src/features/billing/paddle";

describe("Paddle billing helpers", () => {
  it("verifies webhook signatures against the raw body", () => {
    const secret = "pdl_whsec_test";
    const timestamp = "1713240000";
    const rawBody = JSON.stringify({
      event_id: "evt_123",
      event_type: "subscription.activated"
    });
    const signature = createHmac("sha256", secret)
      .update(`${timestamp}:${rawBody}`, "utf8")
      .digest("hex");

    expect(
      verifyPaddleWebhookSignature(
        rawBody,
        `ts=${timestamp};h1=${signature}`,
        secret,
        Number(timestamp) * 1000 + 2_000
      )
    ).toBe(true);
    expect(
      verifyPaddleWebhookSignature(
        rawBody,
        `ts=${timestamp};h1=deadbeef`,
        secret,
        Number(timestamp) * 1000 + 2_000
      )
    ).toBe(false);
  });

  it("maps subscription lifecycle events into the local subscription record shape", () => {
    const update = deriveSubscriptionUpdateFromPaddleEvent(
      {
        event_id: "evt_456",
        event_type: "subscription.updated",
        occurred_at: "2026-04-16T10:00:00Z",
        data: {
          id: "sub_123",
          customer_id: "ctm_123",
          status: "active",
          custom_data: {
            user_id: "user-123"
          },
          items: [
            {
              price: {
                id: "pri_pro_monthly"
              }
            }
          ],
          current_billing_period: {
            ends_at: "2026-05-16T10:00:00Z"
          },
          scheduled_change: {
            action: "cancel",
            effective_at: "2026-05-16T10:00:00Z"
          }
        }
      },
      "pri_pro_monthly"
    );

    expect(update).toEqual({
      cancelAtPeriodEnd: true,
      canceledAt: null,
      currentPeriodEnd: "2026-05-16T10:00:00Z",
      lastEventAt: "2026-04-16T10:00:00Z",
      plan: "pro",
      providerCustomerId: "ctm_123",
      providerPriceId: "pri_pro_monthly",
      providerStatus: "active",
      providerSubscriptionId: "sub_123",
      rawProviderSnapshot: {
        current_billing_period: {
          ends_at: "2026-05-16T10:00:00Z"
        },
        custom_data: {
          user_id: "user-123"
        },
        customer_id: "ctm_123",
        id: "sub_123",
        items: [
          {
            price: {
              id: "pri_pro_monthly"
            }
          }
        ],
        scheduled_change: {
          action: "cancel",
          effective_at: "2026-05-16T10:00:00Z"
        },
        status: "active"
      },
      status: "active",
      userId: "user-123"
    });
  });
});
