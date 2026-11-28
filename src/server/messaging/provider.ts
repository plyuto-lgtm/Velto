import type { MessageChannel } from "../types";

export type SendResult = { providerId: string };

export interface MessageProvider {
  send(channel: MessageChannel, to: string, body: string): Promise<SendResult>;
}

/**
 * Until the Meta WhatsApp Cloud API and Twilio accounts exist, nothing leaves the app:
 * the outbox row is the record. Never log the phone number or the body (CLAUDE.md rule 3).
 */
export const mockProvider: MessageProvider = {
  async send(channel) {
    return { providerId: `mock-${channel}-${crypto.randomUUID()}` };
  },
};

let current: MessageProvider = mockProvider;

export function provider(): MessageProvider {
  return current;
}

/** Tests only. */
export function setProvider(p: MessageProvider) {
  current = p;
}
