import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { SUPPORT_CONTACT, SUPPORT_MAIL_LINK, SUPPORT_TEL_LINK, SUPPORT_WHATSAPP_LINK } from '../../../../shared/constants/support-contact';
import { PricingService } from '../../../../core/services/pricing.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap, take, takeWhile, timer } from 'rxjs';
import { PAYMENT_METHOD_LABELS } from '../../../../shared/constants/labels';
import { StatusLabelPipe } from '../../../../shared/pipes/status.pipe';
import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { BookingService } from '../../services/booking.service';
import { BookingResponse } from '../../../../core/models/booking.model';
import { TripService } from '../../../trips/services/trip.service';
import { PaymentService } from '../../../payments/services/payment.service';
import { PaymentMethod } from '../../../../core/models/enums';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { ReviewFormComponent } from '../../../../shared/components/review-form/review-form.component';
import { ToastService } from '../../../../core/services/toast.service';
import { CurrentUserService } from '../../../../core/services/current-user.service';

type LoadState = 'loading' | 'success' | 'error';

const CANCELLABLE_STATUSES = new Set(['PENDING', 'CONFIRMED']);
/** Moyens de paiement proposés : espèces, Wave et Orange Money (la liste réelle vient de /payments/methods, selon la configuration du backend). */
const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = ['WAVE', 'ORANGE_MONEY'];
const PROVIDER_METHODS = new Set<PaymentMethod>(['WAVE', 'ORANGE_MONEY']);
const METHOD_ORDER: PaymentMethod[] = ['CASH', 'WAVE', 'ORANGE_MONEY'];
type MethodControl = 'paymentMethod' | 'feePaymentMethod';

/** Garde les moyens connus, dans l'ordre d'affichage. */
function sortMethods(methods: PaymentMethod[]): PaymentMethod[] {
  return methods
    .filter((m) => METHOD_ORDER.includes(m))
    .sort((a, b) => METHOD_ORDER.indexOf(a) - METHOD_ORDER.indexOf(b));
}

/** Sécurité : on ne redirige le passager que vers une URL HTTPS (jamais javascript:, data: ni http:). */
function isSafeCheckoutUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * §32/§33/§40 : sur une réservation PENDING sans paiement réussi, propose de payer (le backend
 * confirme automatiquement la réservation quand le Payment associé passe à SUCCESS — règle
 * §48-3, voir PaymentServiceImpl). Sur une réservation COMPLETED, propose de laisser un avis sur
 * le conducteur — driverId n'est exposé que par TripResponse, pas par TripSummaryResponse
 * embarqué ici (voir booking.model.ts), d'où le second appel à TripService.getById().
 */
@Component({
  selector: 'app-booking-detail',
  imports: [DecimalPipe, NgTemplateOutlet, StatusLabelPipe, RouterLink, ReactiveFormsModule, SpinnerComponent, ErrorStateComponent, DatePipe, ReviewFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booking-detail.page.html',
  styleUrl: './booking-detail.page.scss',
})
export class BookingDetailPage {
  private readonly bookingService = inject(BookingService);
  private readonly tripService = inject(TripService);
  private readonly paymentService = inject(PaymentService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly currentUser = inject(CurrentUserService);
  private readonly toast = inject(ToastService);
  private readonly fb = new FormBuilder();
  private readonly destroyRef = inject(DestroyRef);

  protected readonly state = signal<LoadState>('loading');
  protected readonly booking = signal<BookingResponse | null>(null);
  /**
   * Vrai seulement si la personne connectée est le passager de cette réservation. Le conducteur (et le
   * personnel) voit la même page mais sans paiement, avis, signalements ni litige : ces actions ne
   * concernent que le passager.
   */
  protected readonly isPassenger = computed(() => {
    const booking = this.booking();
    const me = this.currentUser.user();
    return !!booking && !!me && booking.passengerId === me.id;
  });
  protected readonly cancelling = signal(false);
  protected readonly paying = signal(false);
  protected readonly driverUserId = signal<string | null>(null);
  protected readonly tripInfo = signal<{ driverName: string; vehicle: string } | null>(null);
  protected readonly pricing = inject(PricingService);
  protected readonly support = { contact: SUPPORT_CONTACT, tel: SUPPORT_TEL_LINK, mail: SUPPORT_MAIL_LINK, whatsapp: SUPPORT_WHATSAPP_LINK };
  protected readonly reviewSubmitted = signal(false);
  protected readonly paymentMethods = signal<PaymentMethod[]>(DEFAULT_PAYMENT_METHODS);
  /** Moyens en ligne pour payer les frais de réservation quand le trajet est réglé en espèces. */
  protected readonly feeMethods = signal<PaymentMethod[]>([]);
  /** Vrai pendant la vérification du paiement après retour de Wave / Orange Money. */
  protected readonly verifyingPayment = signal(false);
  protected readonly paymentMethodLabels = PAYMENT_METHOD_LABELS;

  protected readonly paymentForm = this.fb.nonNullable.group({
    paymentMethod: ['WAVE' as PaymentMethod, Validators.required],
    feePaymentMethod: ['WAVE' as PaymentMethod],
  });

  private readonly id = this.route.snapshot.paramMap.get('id')!;

  constructor() {
    this.load();
    this.paymentService.methods(this.id).subscribe({
      next: (methods) => {
        const sorted = sortMethods(methods);
        this.paymentMethods.set(sorted);
        this.paymentForm.controls.paymentMethod.setValue(sorted[0] ?? 'WAVE');
      },
    });
    // Sans bookingId : moyens en ligne de la plateforme (les frais lui reviennent, pas au conducteur).
    this.paymentService.methods().subscribe({
      next: (methods) => {
        const online = sortMethods(methods).filter((m) => m !== 'CASH');
        this.feeMethods.set(online);
        this.paymentForm.controls.feePaymentMethod.setValue(online[0] ?? 'WAVE');
      },
    });

    // Retour depuis la page de paiement Wave / Orange Money : on attend la confirmation du webhook.
    const returned = this.route.snapshot.queryParamMap.get('payment');
    if (returned === 'return') {
      this.verifyPayment();
    } else if (returned === 'error') {
      this.toast.error('Le paiement a été annulé ou a échoué. Vous pouvez réessayer.');
    }
  }

  protected selectedMethod(): PaymentMethod {
    return this.paymentForm.controls.paymentMethod.value;
  }

  /** Libellé typé, pour le gabarit de choix (dont le contexte n'est pas typé). */
  protected methodLabel(method: PaymentMethod): string {
    return this.paymentMethodLabels[method];
  }

  protected isSelected(method: PaymentMethod, control: MethodControl): boolean {
    return this.paymentForm.controls[control].value === method;
  }

  protected selectMethod(method: PaymentMethod, control: MethodControl): void {
    this.paymentForm.controls[control].setValue(method);
  }

  /** Espèces avec frais : seuls les frais sont payés en ligne, le trajet est réglé au conducteur. */
  protected paysFeeOnly(booking: BookingResponse): boolean {
    return this.selectedMethod() === 'CASH' && booking.reservationFee > 0;
  }

  /** Montant payé en ligne maintenant : les frais en espèces, l'intégralité avec Wave / Orange Money. */
  protected amountDue(booking: BookingResponse): number {
    return this.selectedMethod() === 'CASH' ? booking.reservationFee : booking.totalAmount;
  }

  /** Moyen réellement débité en ligne (celui des frais quand le trajet est réglé en espèces). */
  protected chargedMethod(booking: BookingResponse): PaymentMethod {
    return this.paysFeeOnly(booking) ? this.paymentForm.controls.feePaymentMethod.value : this.selectedMethod();
  }

  protected isProviderMethod(method: PaymentMethod): boolean {
    return PROVIDER_METHODS.has(method);
  }

  /** Interroge la réservation toutes les 3 s (30 s max) tant que le webhook n'a pas confirmé le paiement. */
  private verifyPayment(): void {
    this.verifyingPayment.set(true);
    timer(0, 3000)
      .pipe(
        take(11),
        switchMap(() => this.bookingService.getById(this.id)),
        takeWhile((booking) => booking.status === 'PENDING' && booking.paymentStatus !== 'FAILED', true),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (booking) => {
          this.booking.set(booking);
          if (booking.status !== 'PENDING') {
            this.verifyingPayment.set(false);
            this.toast.success('Paiement reçu — réservation confirmée.');
          } else if (booking.paymentStatus === 'FAILED') {
            this.verifyingPayment.set(false);
            this.toast.error('Le paiement a échoué. Vous pouvez réessayer.');
          }
        },
        error: () => this.verifyingPayment.set(false),
        complete: () => this.verifyingPayment.set(false),
      });
  }

  protected canCancel(booking: BookingResponse): boolean {
    return CANCELLABLE_STATUSES.has(booking.status);
  }

  protected canPay(booking: BookingResponse): boolean {
    return this.isPassenger() && booking.status === 'PENDING' && booking.paymentStatus !== 'SUCCESS';
  }

  protected pay(): void {
    const { paymentMethod, feePaymentMethod } = this.paymentForm.getRawValue();
    this.paying.set(true);
    this.paymentService
      .initiate({ bookingId: this.id, paymentMethod, ...(paymentMethod === 'CASH' ? { feePaymentMethod } : {}) })
      .subscribe({
        next: (payment) => {
          this.paying.set(false);
          if (payment.checkoutUrl) {
            // Wave / Orange Money : on quitte le site pour valider le paiement chez le fournisseur.
            this.toast.success(`Redirection vers ${this.paymentMethodLabels[payment.paymentMethod]}…`);
            if (!isSafeCheckoutUrl(payment.checkoutUrl)) {
              this.toast.error('Lien de paiement invalide. Contactez le service client.');
              return;
            }
            window.location.assign(payment.checkoutUrl);
            return;
          }
          if (payment.paymentMethod === 'CASH') {
            // Espèces : réservation confirmée tout de suite, le passager règle le conducteur en main propre.
            this.toast.success('Réservation confirmée — vous réglerez le conducteur en espèces.');
          } else if (payment.status === 'SUCCESS') {
            this.toast.success('Paiement effectué — réservation confirmée.');
          } else {
            this.toast.error(payment.failureReason ?? 'Le paiement a échoué, veuillez réessayer.');
          }
          this.load();
        },
        error: () => this.paying.set(false),
      });
  }

  /**
   * Remboursement attendu si le passager annule maintenant (50 % du prix du trajet, frais exclus) ; null si
   * rien n'est payé. Espèces : 0, seuls les frais (non remboursables) ont été payés en ligne.
   */
  protected refundPreview(booking: BookingResponse): number | null {
    if (booking.paymentStatus !== 'SUCCESS') return null;
    if (booking.paymentMethod === 'CASH') return 0;
    return Math.round((booking.numberOfSeats * booking.unitPrice * this.pricing.refundPercent()) / 100);
  }

  /** Vrai si le départ est trop proche pour annuler en ligne (réservation payée en ligne, hors espèces). */
  protected cancellationClosed(booking: BookingResponse): boolean {
    if (booking.paymentStatus !== 'SUCCESS' || booking.paymentMethod === 'CASH') return false;
    const departure = new Date(`${booking.trip.departureDate}T${booking.trip.departureTime}`).getTime();
    return Date.now() > departure - this.pricing.cancellationWindowHours() * 3_600_000;
  }

  /** Vrai une fois l'heure de départ passée (trajet en cours ou terminé) : le conducteur peut alors être signalé. */
  protected tripStarted(booking: BookingResponse): boolean {
    const departure = new Date(`${booking.trip.departureDate}T${booking.trip.departureTime}`).getTime();
    return Date.now() >= departure;
  }

  /** Le conducteur ne peut être signalé qu'une fois le départ passé, sur une réservation confirmée ou terminée. */
  protected canReportDriver(booking: BookingResponse): boolean {
    return (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') && !!this.driverUserId() && this.tripStarted(booking);
  }

  protected canReportNoShow(booking: BookingResponse): boolean {
    return (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') && !!this.driverUserId();
  }

  protected reportDriver(booking: BookingResponse): void {
    void this.router.navigate(['/reports/new'], { queryParams: { bookingId: booking.id, reportedUserId: this.driverUserId() } });
  }

  protected reportBooking(booking: BookingResponse): void {
    void this.router.navigate(['/reports/new'], { queryParams: { bookingId: booking.id } });
  }

  protected reportNoShow(booking: BookingResponse): void {
    void this.router.navigate(['/reports/new'], { queryParams: { bookingId: booking.id, reportedUserId: this.driverUserId(), reason: 'NO_SHOW' } });
  }

  protected openDispute(booking: BookingResponse): void {
    void this.router.navigate(['/disputes'], { queryParams: { bookingId: booking.id } });
  }

  /** Partage du trajet avec un proche (feuille de partage du téléphone, sinon WhatsApp). */
  protected shareTrip(booking: BookingResponse): void {
    const info = this.tripInfo();
    const text = `Je voyage avec AndeTukki : ${booking.trip.departureCity} → ${booking.trip.destinationCity}, `
      + `le ${booking.trip.departureDate} à ${booking.trip.departureTime.slice(0, 5)}`
      + (info ? `. Conducteur : ${info.driverName}, véhicule : ${info.vehicle}.` : '.')
      + ` Détails : ${window.location.origin}/trips/${booking.trip.id}`;
    if (navigator.share) {
      void navigator.share({ title: 'Mon trajet AndeTukki', text }).catch(() => undefined);
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    }
  }

  protected whatsappLink(phone: string): string {
    return `https://wa.me/${phone.replace(/[^\d]/g, '')}`;
  }

  protected cancel(): void {
    const refund = this.booking() ? this.refundPreview(this.booking()!) : null;
    const message = refund
      ? `Annuler cette réservation ? Vous serez remboursé de ${refund} FCFA (${this.pricing.refundPercent()} % du prix du trajet). Les frais de réservation ne sont pas remboursables.`
      : refund === 0
        ? 'Annuler cette réservation ? Les frais de réservation payés ne sont pas remboursables.'
        : 'Êtes-vous sûr de vouloir annuler cette réservation ?';
    if (!confirm(message)) {
      return;
    }
    this.cancelling.set(true);
    this.bookingService.cancel(this.id).subscribe({
      next: (booking) => {
        this.booking.set(booking);
        this.cancelling.set(false);
        this.toast.success('Réservation annulée.');
      },
      error: () => this.cancelling.set(false),
    });
  }

  private load(): void {
    this.state.set('loading');
    this.bookingService.getById(this.id).subscribe({
      next: (booking) => {
        this.booking.set(booking);
        this.state.set('success');
        if (booking.status === 'COMPLETED' || booking.status === 'CONFIRMED') {
          this.tripService.getById(booking.trip.id).subscribe((trip) => {
            this.driverUserId.set(trip.driverId);
            this.tripInfo.set({ driverName: trip.driverFullName, vehicle: `${trip.vehicle.brand} ${trip.vehicle.model} (${trip.vehicle.registrationNumber})` });
          });
        }
      },
      error: () => this.state.set('error'),
    });
  }
}
