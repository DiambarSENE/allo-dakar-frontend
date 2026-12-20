// Reflète EXACTEMENT web/dtos/booking côté backend.

import { BookingStatus, PaymentMethod, PaymentStatus } from './enums';
import { TripSummaryResponse } from './trip.model';

/** Nom, téléphone et e-mail d'une partie d'une réservation (vue équipe). */
export interface PartyInfo {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
}

export interface BookingResponse {
  id: string;
  bookingReference: string;
  trip: TripSummaryResponse;
  passengerId: string;
  numberOfSeats: number;
  unitPrice: number;
  /** Frais de réservation (inclus dans totalAmount) ; 0 pour les anciennes réservations. */
  reservationFee: number;
  /** Montant à rembourser après annulation d'une réservation payée (0 sinon). */
  refundAmount: number;
  /** Date à laquelle le remboursement a été versé (null = encore à venir). */
  refundedAt: string | null;
  totalAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  /** Façon dont le passager règle le trajet ; CASH = trajet remis au conducteur, seuls les frais payés en ligne. */
  paymentMethod?: PaymentMethod | null;
  bookedAt: string; // Instant ISO
  confirmedAt: string | null;
  cancelledAt: string | null;
  /** Coordonnées de l'autre partie, renseignées seulement une fois la réservation confirmée. */
  driverPhone: string | null;
  passengerPhone: string | null;
  /** Identité du passager et du conducteur : fournie seulement à l'équipe (admin, service client). */
  passenger?: PartyInfo | null;
  driver?: PartyInfo | null;
}

export interface CreateBookingRequest {
  tripId: string;
  numberOfSeats: number;
}

export interface CancelBookingRequest {
  reason?: string;
}
