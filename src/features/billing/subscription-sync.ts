import type { PlanId } from "../tools/types";
import type { SubscriptionState } from "./types";

export type SubscriptionEvent = {
  id: string;
  customerId: string;
  plan: PlanId;
  status: "inactive" | "active";
};

export function applySubscriptionEvent(
  currentState: SubscriptionState,
  event: SubscriptionEvent
): SubscriptionState {
  if (currentState.processedEventIds.includes(event.id)) {
    return currentState;
  }

  return {
    customerId: event.customerId,
    plan: event.plan,
    status: event.status,
    processedEventIds: [...currentState.processedEventIds, event.id]
  };
}
