import webpush from "web-push";
export interface PushResult {
  state: "simulated_not_sent" | "provider_accepted";
  delivered: false;
  statusCode?: number;
}
export interface PushAdapter {
  send(
    subscription: webpush.PushSubscription,
    event: { kind: string; entity_id: string; version: number },
  ): Promise<PushResult>;
}
export const simulatedPush: PushAdapter = {
  async send() {
    return { state: "simulated_not_sent", delivered: false };
  },
};
// Prepared adapter, deliberately not enabled in the durable worker until device delivery is tested.
// Provider acceptance never means device delivery. Payload includes no private report content.
export function vapidPush(
  subject: string,
  publicKey: string,
  privateKey: string,
): PushAdapter {
  return {
    async send(subscription, event) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      const r = await webpush.sendNotification(
        subscription,
        JSON.stringify({
          body: "Hay una actualización. Consulta tu bandeja.",
          ...event,
        }),
        {
          TTL: 300,
          urgency: event.kind.startsWith("community.") ? "normal" : "high",
          timeout: 10000,
        },
      );
      return {
        state: "provider_accepted",
        delivered: false,
        statusCode: r.statusCode,
      };
    },
  };
}
