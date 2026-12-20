// Reflète EXACTEMENT web/dtos/payment côté backend. Aucun formulaire bancaire réel : le backend
// n'intègre pas encore de fournisseur de paiement réel (Orange Money, Wave, Stripe...) — voir
// PaymentMethod dans enums.ts. Le frontend ne doit jamais collecter de données bancaires réelles.

import { PaymentMethod, PaymentStatus } from './enums';

export interface PaymentResponse {
  id: string;
  paymentReference: string;
  bookingId: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  paidAt: string | null; // Instant ISO
  failureReason: string | null;
  /** Page de paiement Wave / Orange Money : le passager y est redirigé pour valider. */
  checkoutUrl: string | null;
}

export interface CreatePaymentRequest {
  bookingId: string;
  /** Façon de régler le trajet : CASH = en main propre au conducteur. */
  paymentMethod: PaymentMethod;
  /** Avec CASH seulement : moyen en ligne (Wave, Orange Money…) qui paie les frais de réservation. */
  feePaymentMethod?: PaymentMethod;
}
