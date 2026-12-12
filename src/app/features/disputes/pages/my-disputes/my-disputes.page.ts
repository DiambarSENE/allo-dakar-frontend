import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { DisputeService } from '../../services/dispute.service';
import { BookingService } from '../../../bookings/services/booking.service';
import { AuthorizationService } from '../../../../core/auth/authorization.service';
import { ToastService } from '../../../../core/services/toast.service';
import { DisputeResponse } from '../../../../core/models/dispute.model';
import { DisputeType } from '../../../../core/models/enums';
import { PaginationMeta } from '../../../../core/models/api.model';
import { BookingResponse } from '../../../../core/models/booking.model';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import {
  DISPUTE_STATUS_LABELS, DISPUTE_TYPES, DISPUTE_TYPE_LABELS, disputeStatusBadgeClass,
} from '../../../../shared/constants/labels';

type LoadState = 'loading' | 'success' | 'error';

/**
 * Litiges de l'utilisateur connecté : création (POST /disputes) et suivi (GET /disputes/me).
 * La réservation concernée est optionnelle côté backend ; elle est proposée (ou pré-remplie par
 * ?bookingId=…) pour les passagers. Le serveur valide l'appartenance de la réservation.
 */
@Component({
  selector: 'app-my-disputes',
  imports: [DatePipe, ReactiveFormsModule, SpinnerComponent, EmptyStateComponent, ErrorStateComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-disputes.page.html',
})
export class MyDisputesPage {
  private readonly disputeService = inject(DisputeService);
  private readonly bookingService = inject(BookingService);
  private readonly auth = inject(AuthorizationService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = new FormBuilder();

  protected readonly types = DISPUTE_TYPES;
  protected readonly typeLabels = DISPUTE_TYPE_LABELS;
  protected readonly statusLabels = DISPUTE_STATUS_LABELS;
  protected readonly badgeClass = disputeStatusBadgeClass;

  protected readonly state = signal<LoadState>('loading');
  protected readonly disputes = signal<DisputeResponse[]>([]);
  protected readonly pagination = signal<PaginationMeta>({ page: 0, size: 10, totalElements: 0, totalPages: 0 });
  protected readonly bookings = signal<BookingResponse[]>([]);
  protected readonly submitting = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    type: ['BOOKING' as DisputeType, Validators.required],
    bookingId: [this.route.snapshot.queryParamMap.get('bookingId') ?? ''],
    description: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  constructor() {
    this.load(0);
    if (this.auth.isPassenger()) {
      this.bookingService.listMine(0, 50).subscribe({
        next: ({ bookings }) => this.bookings.set(bookings),
        error: () => this.bookings.set([]),
      });
    }
  }

  protected onPageChange(page: number): void {
    this.load(page);
  }

  protected retry(): void {
    this.load(this.pagination().page);
  }

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    const { type, bookingId, description } = this.form.getRawValue();
    this.submitting.set(true);
    this.disputeService
      .create({ type, bookingId: bookingId || undefined, description: description.trim() })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.toast.success('Litige envoyé. Notre équipe va l’examiner.');
          this.form.patchValue({ description: '' });
          this.form.controls.description.markAsUntouched();
          this.load(0);
        },
        error: () => this.submitting.set(false),
      });
  }

  private load(page: number): void {
    this.state.set('loading');
    this.disputeService.listMine(page, 10).subscribe({
      next: ({ disputes, pagination }) => {
        this.disputes.set(disputes);
        this.pagination.set(pagination);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }
}
