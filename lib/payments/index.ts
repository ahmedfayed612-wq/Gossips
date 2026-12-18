import "server-only";
import { PaymentsNotConfigured, type PaymentProvider } from "./provider";

/**
 * Paymob adapter placeholder. TODO(gossips): implement against the CURRENT Paymob docs
 * (Intention API + HMAC verification) once Gossips shares sandbox keys. Do not guess endpoints.
 */
const notConfigured: PaymentProvider = {
  name: "paymob",
  mode: "off",
  async createPayment() {
    throw new PaymentsNotConfigured();
  },
  async verifyWebhook() {
    throw new PaymentsNotConfigured();
  },
  async refund() {
    throw new PaymentsNotConfigured();
  },
};

export function paymentProvider(): PaymentProvider {
  return notConfigured;
}

export function cardPaymentsEnabled(): boolean {
  return false; // Phase 3: true once the Paymob adapter is implemented and PAYMOB_MODE is test|live
}
