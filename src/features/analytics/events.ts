export type AnalyticsEvent =
  | "tool_view"
  | "tool_start"
  | "tool_success"
  | "tool_limit_hit"
  | "sign_in"
  | "checkout_start"
  | "upgrade"
  | "ai_action_start"
  | "ai_action_success";

export function trackEvent(event: AnalyticsEvent, payload: Record<string, unknown>): void {
  if (process.env.NODE_ENV !== "production") {
    console.info(`[analytics] ${event}`, payload);
  }
}
