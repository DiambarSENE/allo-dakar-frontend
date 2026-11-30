import { PaymentMethod } from './enums';

/** Remboursement en ligne à verser (ou déjà versé) à un passager — GET /admin/refunds. */
export interface RefundResponse {
  bookingId: string;
  bookingReference: string;
  passengerName: string;
  passengerPhone: string | null;
  tripLabel: string;
  paymentMethod: PaymentMethod | null;
  paymentTransactionId: string | null;
  refundAmount: number;
  cancelledAt: string;
  cancellationReason: string | null;
  refundedAt: string | null;
  refundReference: string | null;
}
