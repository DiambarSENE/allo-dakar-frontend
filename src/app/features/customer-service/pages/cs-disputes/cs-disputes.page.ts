import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';

import { AuthorizationService } from '../../../../core/auth/authorization.service';
import { ToastService } from '../../../../core/services/toast.service';
import { AdminService } from '../../../admin/services/admin.service';
import { CustomerServiceService } from '../../services/customer-service.service';
import { DisputeResponse } from '../../../../core/models/dispute.model';
import { PaginationMeta } from '../../../../core/models/api.model';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { DataTableDirective } from '../../../../shared/directives/data-table.directive';
import { DISPUTE_STATUS_LABELS, DISPUTE_TYPE_LABELS, disputeStatusBadgeClass } from '../../../../shared/constants/labels';

type LoadState = 'loading' | 'success' | 'error';
type Decision = 'resolve' | 'reject';

const OPEN_STATUSES = new Set(['OPEN', 'UNDER_REVIEW']);

/**
 * §43/§51 : tout le personnel consulte les litiges ; seule la résolution / le rejet est réservé à
 * ADMIN (AdminController.resolveDispute / rejectDispute) — les boutons n'apparaissent donc que
 * pour un administrateur, le serveur reste l'autorité.
 */
@Component({
  selector: 'app-cs-disputes',
  imports: [DataTableDirective, DatePipe, SpinnerComponent, EmptyStateComponent, ErrorStateComponent, PaginationComponent, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cs-disputes.page.html',
})
export class CsDisputesPage {
  private readonly customerService = inject(CustomerServiceService);
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthorizationService);

  protected readonly typeLabels = DISPUTE_TYPE_LABELS;
  protected readonly statusLabels = DISPUTE_STATUS_LABELS;
  protected readonly badgeClass = disputeStatusBadgeClass;

  protected readonly state = signal<LoadState>('loading');
  protected readonly disputes = signal<DisputeResponse[]>([]);
  protected readonly pagination = signal<PaginationMeta>({ page: 0, size: 20, totalElements: 0, totalPages: 0 });
  protected readonly actingOnId = signal<string | null>(null);
  protected readonly deciding = signal<{ dispute: DisputeResponse; decision: Decision } | null>(null);
  protected readonly resolutionText = signal('');

  constructor() {
    this.load(0);
  }

  protected isOpen(dispute: DisputeResponse): boolean {
    return OPEN_STATUSES.has(dispute.status);
  }

  protected onPageChange(page: number): void {
    this.load(page);
  }

  protected retry(): void {
    this.load(this.pagination().page);
  }

  protected startDecision(dispute: DisputeResponse, decision: Decision): void {
    this.resolutionText.set('');
    this.deciding.set({ dispute, decision });
  }

  protected cancelDecision(): void {
    if (this.actingOnId()) return;
    this.deciding.set(null);
  }

  protected setResolution(event: Event): void {
    this.resolutionText.set((event.target as HTMLTextAreaElement).value);
  }

  protected confirmDecision(): void {
    const current = this.deciding();
    if (!current) return;
    const { dispute, decision } = current;
    const resolution = this.resolutionText().trim() || undefined;
    this.actingOnId.set(dispute.id);
    const call =
      decision === 'resolve'
        ? this.adminService.resolveDispute(dispute.id, { resolution })
        : this.adminService.rejectDispute(dispute.id, { resolution });
    call.subscribe({
      next: () => {
        this.actingOnId.set(null);
        this.deciding.set(null);
        this.toast.success(decision === 'resolve' ? 'Litige résolu.' : 'Litige rejeté.');
        this.load(this.pagination().page);
      },
      error: () => this.actingOnId.set(null),
    });
  }

  private load(page: number): void {
    this.state.set('loading');
    this.customerService.listDisputes(page, 20).subscribe({
      next: ({ disputes, pagination }) => {
        this.disputes.set(disputes);
        this.pagination.set(pagination);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }
}
