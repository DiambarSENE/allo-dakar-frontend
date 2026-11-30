import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';

import { AdminService } from '../../services/admin.service';
import { AdminVehicleResponse } from '../../../../core/models/user.model';
import { VehicleStatus } from '../../../../core/models/enums';
import { PaginationMeta } from '../../../../core/models/api.model';
import { ToastService } from '../../../../core/services/toast.service';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { DataTableDirective } from '../../../../shared/directives/data-table.directive';
import { VEHICLE_TYPE_LABELS } from '../../../../shared/constants/labels';
import { StatusBadgePipe, StatusLabelPipe } from '../../../../shared/pipes/status.pipe';

type LoadState = 'loading' | 'success' | 'error';

/** Tous les véhicules en base (actifs ou désactivés) : consultation, désactivation et réactivation. */
@Component({
  selector: 'app-admin-vehicles-list',
  imports: [DataTableDirective, DatePipe, StatusBadgePipe, StatusLabelPipe, SpinnerComponent, EmptyStateComponent, ErrorStateComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './vehicles-list.page.html',
})
export class AdminVehiclesListPage {
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly typeLabels = VEHICLE_TYPE_LABELS;
  protected readonly state = signal<LoadState>('loading');
  protected readonly vehicles = signal<AdminVehicleResponse[]>([]);
  protected readonly pagination = signal<PaginationMeta>({ page: 0, size: 20, totalElements: 0, totalPages: 0 });
  protected readonly actingOnId = signal<string | null>(null);

  constructor() {
    this.load(0);
  }

  protected onPageChange(page: number): void {
    this.load(page);
  }

  protected retry(): void {
    this.load(this.pagination().page);
  }

  protected setStatus(vehicle: AdminVehicleResponse, status: VehicleStatus): void {
    const label = status === 'ACTIVE' ? 'réactiver' : 'désactiver';
    if (!confirm(`Voulez-vous ${label} le véhicule ${vehicle.brand} ${vehicle.model} (${vehicle.registrationNumber}) ?`)) return;
    this.actingOnId.set(vehicle.id);
    this.adminService.setVehicleStatus(vehicle.id, status).subscribe({
      next: (updated) => {
        this.actingOnId.set(null);
        this.vehicles.update((list) => list.map((v) => (v.id === updated.id ? updated : v)));
        this.toast.success(status === 'ACTIVE' ? 'Véhicule réactivé.' : 'Véhicule désactivé.');
      },
      error: () => this.actingOnId.set(null),
    });
  }

  private load(page: number): void {
    this.state.set('loading');
    this.adminService.listVehicles(page, 20).subscribe({
      next: ({ vehicles, pagination }) => {
        this.vehicles.set(vehicles);
        this.pagination.set(pagination);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }
}
