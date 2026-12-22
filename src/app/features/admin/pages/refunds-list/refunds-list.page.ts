import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';

import { AdminService } from '../../services/admin.service';
import { CustomerServiceService } from '../../../customer-service/services/customer-service.service';
import { RefundResponse } from '../../../../core/models/refund.model';
import { PaginationMeta } from '../../../../core/models/api.model';
import { ToastService } from '../../../../core/services/toast.service';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { DataTableDirective } from '../../../../shared/directives/data-table.directive';
import { PAYMENT_METHOD_LABELS } from '../../../../shared/constants/labels';

type LoadState = 'loading' | 'success' | 'error';

/**
 * Remboursements en ligne dus aux passagers après annulation d'une réservation payée.
 * L'admin envoie l'argent (Wave / Orange Money, au numéro du passager) puis le marque comme remboursé.
 * Le service client ouvre la même page en lecture seule (route avec `data.readOnly`).
 */
@Component({
  selector: 'app-admin-refunds-list',
  imports: [DataTableDirective, DatePipe, DecimalPipe, SpinnerComponent, EmptyStateComponent, ErrorStateComponent, PaginationComponent, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './refunds-list.page.html',
})
export class AdminRefundsListPage {
  private readonly adminService = inject(AdminService);
  private readonly csService = inject(CustomerServiceService);
  /** Service client : consultation seulement, pas de bouton « Marquer comme remboursé ». */
  protected readonly readOnly = inject(ActivatedRoute).snapshot.data['readOnly'] === true;
  private readonly toast = inject(ToastService);

  protected readonly methodLabels = PAYMENT_METHOD_LABELS;
  protected readonly showDone = signal(false);
  protected readonly state = signal<LoadState>('loading');
  protected readonly refunds = signal<RefundResponse[]>([]);
  protected readonly pagination = signal<PaginationMeta>({ page: 0, size: 20, totalElements: 0, totalPages: 0 });

  protected readonly confirming = signal<RefundResponse | null>(null);
  protected readonly reference = signal('');
  protected readonly saving = signal(false);

  constructor() {
    this.load(0);
  }

  protected selectTab(done: boolean): void {
    if (this.showDone() === done) return;
    this.showDone.set(done);
    this.load(0);
  }

  protected onPageChange(page: number): void {
    this.load(page);
  }

  protected retry(): void {
    this.load(this.pagination().page);
  }

  protected copyPhone(phone: string): void {
    navigator.clipboard.writeText(phone).then(
      () => this.toast.success(`Numéro ${phone} copié.`),
      () => this.toast.error('Copie impossible : sélectionnez le numéro manuellement.'),
    );
  }

  protected startConfirm(refund: RefundResponse): void {
    this.reference.set('');
    this.confirming.set(refund);
  }

  protected cancelConfirm(): void {
    if (this.saving()) return;
    this.confirming.set(null);
  }

  protected setReference(event: Event): void {
    this.reference.set((event.target as HTMLInputElement).value);
  }

  protected confirmDone(): void {
    const refund = this.confirming();
    if (!refund) return;
    this.saving.set(true);
    this.adminService.markRefundDone(refund.bookingId, this.reference().trim() || undefined).subscribe({
      next: () => {
        this.saving.set(false);
        this.confirming.set(null);
        this.toast.success('Remboursement marqué comme effectué. Le passager est prévenu.');
        this.load(this.pagination().page);
      },
      error: () => this.saving.set(false),
    });
  }

  private load(page: number): void {
    this.state.set('loading');
    const source = this.readOnly ? this.csService : this.adminService;
    source.listRefunds(this.showDone(), page, 20).subscribe({
      next: ({ refunds, pagination }) => {
        this.refunds.set(refunds);
        this.pagination.set(pagination);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }
}
