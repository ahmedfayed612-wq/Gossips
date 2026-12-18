/**
 * NEEDS HUMAN REVIEW: payments (Phase 3).
 * Provider-agnostic interface. The webhook is the source of truth for card orders:
 * order created as payment_pending -> provider checkout -> verified webhook -> placed | payment_failed.
 * Paymob keys live only in server env vars (PAYMOB_*), never in the database or the client.
 */
export type CreatePaymentInput = {
  orderId: string;
  amountPiasters: number;
  customer: { name: string; phone: string };
  returnUrl: string;
};
export type CreatePaymentResult = { redirectUrl: string; providerRef: string };
export type WebhookResult = { providerRef: string; orderId: string; success: boolean; amountPiasters: number; raw: unknown };

export interface PaymentProvider {
  readonly name: string;
  readonly mode: "off" | "test" | "live";
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  /** Must verify the HMAC signature before trusting anything in the payload. */
  verifyWebhook(rawBody: string, headers: Headers, query: URLSearchParams): Promise<WebhookResult>;
  refund(providerRef: string, amountPiasters: number): Promise<{ providerRef: string }>;
}

export class PaymentsNotConfigured extends Error {
  constructor() {
    super("Card payments are not configured. Set PAYMOB_* env vars (see docs/RUNBOOKS.md).");
  }
}
