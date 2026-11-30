import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { DatePipe } from '@angular/common';
import { DecimalPipe } from '@angular/common';
import { StatusTonePipe } from '../../../../shared/pipes/status.pipe';
import { StatusBadgePipe } from '../../../../shared/pipes/status.pipe';
import { StatusLabelPipe } from '../../../../shared/pipes/status.pipe';
import { RouterLink } from '@angular/router';

import { TripService } from '../../../trips/services/trip.service';
import { TripResponse } from '../../../../core/models/trip.model';
import { PaginationMeta } from '../../../../core/models/api.model';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ToastService } from '../../../../core/services/toast.service';
import { TripPassengersComponent } from '../../../../shared/components/trip-passengers/trip-passengers.component';

type LoadState = 'loading' | 'success' | 'error';

const STATUS_BADGE: Record<string, string> = {
  DRAFT: 'badge--muted',
  PUBLISHED: 'badge--success',
  FULL: 'badge--info',
  IN_PROGRESS: 'badge--info',
  COMPLETED: 'badge--muted',
  CANCELLED: 'badge--danger',
  EXPIRED: 'badge--danger',
};

@Component({
  selector: 'app-driver-trips-list',
  imports: [IconComponent, DatePipe, DecimalPipe, StatusTonePipe, StatusBadgePipe, StatusLabelPipe, TripPassengersComponent, RouterLink, SpinnerComponent, EmptyStateComponent, ErrorStateComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trips-list.page.html',
})
export class DriverTripsListPage {
  private readonly tripService = inject(TripService);
  private readonly toast = inject(ToastService);

  protected readonly state = signal<LoadState>('loading');
  protected readonly trips = signal<TripResponse[]>([]);
  protected readonly pagination = signal<PaginationMeta>({ page: 0, size: 10, totalElements: 0, totalPages: 0 });
  protected readonly publishingId = signal<string | null>(null);

  constructor() {
    this.load(0);
  }

  protected badgeClass(status: string): string {
    return STATUS_BADGE[status] ?? 'badge--muted';
  }

  protected onPageChange(page: number): void {
    this.load(page);
  }

  protected retry(): void {
    this.load(this.pagination().page);
  }

  protected publish(trip: TripResponse): void {
    this.publishingId.set(trip.id);
    this.tripService.publish(trip.id).subscribe({
      next: () => {
        this.publishingId.set(null);
        this.toast.success('Trajet publié.');
        this.load(this.pagination().page);
      },
      error: () => this.publishingId.set(null),
    });
  }

  /** Un trajet peut être terminé une fois l'heure de départ passée (le backend revérifie). */
  protected canComplete(trip: TripResponse): boolean {
    const completable = trip.status === 'PUBLISHED' || trip.status === 'FULL' || trip.status === 'EXPIRED';
    return completable && new Date(`${trip.departureDate}T${trip.departureTime}`).getTime() <= Date.now();
  }

  protected complete(trip: TripResponse): void {
    if (!confirm('Terminer ce trajet ? Vos passagers pourront alors laisser leur avis.')) {
      return;
    }
    this.tripService.complete(trip.id).subscribe({
      next: () => {
        this.toast.success('Trajet terminé — vos passagers peuvent maintenant laisser leur avis.');
        this.load(this.pagination().page);
      },
    });
  }

  protected cancel(trip: TripResponse): void {
    if (!confirm('Êtes-vous sûr de vouloir annuler ce trajet ?')) {
      return;
    }
    this.tripService.cancel(trip.id).subscribe({
      next: () => {
        this.toast.success('Trajet annulé.');
        this.load(this.pagination().page);
      },
    });
  }

  private load(page: number): void {
    this.state.set('loading');
    this.tripService.listMine(page, 10).subscribe({
      next: ({ trips, pagination }) => {
        this.trips.set(trips);
        this.pagination.set(pagination);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }
}
