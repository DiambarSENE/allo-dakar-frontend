import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { skipErrorToast } from '../interceptors/http-context.tokens';

interface PricingResponse {
  reservationFee: number;
  currency: string;
  cancellationWindowHours: number;
  refundPercent: number;
  phoneVerificationRequired: boolean;
}

/** Valeur de repli (identique au défaut backend) si l'endpoint est momentanément indisponible. */
const DEFAULT_RESERVATION_FEE = 500;

/**
 * Tarification publique : frais de réservation facturés UNE fois par réservation, en plus du
 * prix du trajet. La valeur vient du backend (app.business.booking-fee) pour rester cohérente
 * avec le montant réellement facturé ; le défaut n'est qu'un repli d'affichage.
 */
@Injectable({ providedIn: 'root' })
export class PricingService {
  private readonly http = inject(HttpClient);

  readonly reservationFee = signal(DEFAULT_RESERVATION_FEE);
  /** Politique d'annulation : jusqu'à N h avant le départ, X % du prix du trajet remboursés (frais non remboursables). */
  readonly cancellationWindowHours = signal(24);
  readonly refundPercent = signal(50);
  /** Vrai si réserver / publier exige un numéro de téléphone vérifié par SMS. */
  readonly phoneVerificationRequired = signal(false);

  constructor() {
    this.http.get<ApiResponse<PricingResponse>>(`${environment.apiUrl}/pricing`, { context: skipErrorToast() }).subscribe({
      next: (res) => {
        this.reservationFee.set(res.data.reservationFee);
        this.cancellationWindowHours.set(res.data.cancellationWindowHours);
        this.refundPercent.set(res.data.refundPercent);
        this.phoneVerificationRequired.set(res.data.phoneVerificationRequired);
      },
      error: () => this.reservationFee.set(DEFAULT_RESERVATION_FEE),
    });
  }
}
