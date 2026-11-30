import { RouterLink } from '@angular/router';
import { StatusBadgePipe, StatusLabelPipe } from '../../pipes/status.pipe';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';

import { AuthorizationService } from '../../../core/auth/authorization.service';
import { TripPassengerResponse } from '../../../core/models/trip-passenger.model';
import { TripService } from '../../../features/trips/services/trip.service';
import { SpinnerComponent } from '../spinner/spinner.component';

@Component({
  selector: 'app-trip-passengers',
  imports: [StatusBadgePipe, StatusLabelPipe, SpinnerComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="passengers">
      <button type="button" class="btn btn--outline btn--sm" (click)="toggle()">
        {{ opened() ? 'Masquer les passagers' : 'Voir les passagers' }}
      </button>

      @if (opened()) {
        <div class="passengers__panel">
          @if (loading()) {
            <app-spinner [size]="20" label="Chargement des passagers…" />
          } @else if (error()) {
            <div class="passengers__error">
              <span>Impossible de charger les passagers.</span>
              <button type="button" class="btn btn--outline btn--sm" (click)="load()">Réessayer</button>
            </div>
          } @else if (passengers().length === 0) {
            <p class="passengers__empty">Aucun passager pour ce trajet.</p>
          } @else {
            <ul class="passengers__list">
              @for (passenger of passengers(); track passenger.bookingId) {
                <li class="passengers__row">
                  <span class="avatar" aria-hidden="true">{{ passenger.firstName.charAt(0) }}{{ passenger.lastName.charAt(0) }}</span>
                  <div class="passengers__who">
                    <strong>{{ passenger.firstName }} {{ passenger.lastName }}</strong>
                    <small>{{ passenger.numberOfSeats }} place{{ passenger.numberOfSeats > 1 ? 's' : '' }}@if (passenger.phone) { · <a [href]="'tel:' + passenger.phone">{{ passenger.phone }}</a> }</small>
                  </div>
                  <span [class]="passenger.bookingStatus | statusBadge">{{ passenger.bookingStatus | statusLabel }}</span>
                  <a [routerLink]="['/reports/new']" [queryParams]="{ reportedUserId: passenger.passengerId, bookingId: passenger.bookingId }">Signaler</a>
                </li>
              }
            </ul>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .passengers { display: flex; flex-direction: column; gap: .65rem; min-width: 220px; }
    .passengers__panel { padding: .75rem; border: 1px solid var(--color-border, #e5e1d8); border-radius: .65rem; background: var(--color-surface, #fff); }
    .passengers__empty, .passengers__error { margin: .25rem 0; color: var(--color-muted, #6b7280); }
    .passengers__error { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
    .passengers__list { list-style: none; margin: 0; padding: 0; display: grid; gap: .5rem; }
    .passengers__row { display: flex; align-items: center; gap: .7rem; flex-wrap: wrap; }
    .passengers__who { flex: 1; min-width: 140px; display: flex; flex-direction: column; }
    .passengers__who small { color: var(--color-muted, #6b7280); font-size: .78rem; }
    .passengers__row a { font-size: .8rem; }
  `],
})
export class TripPassengersComponent {
  readonly tripId = input.required<string>();

  private readonly tripService = inject(TripService);
  private readonly authorization = inject(AuthorizationService);

  protected readonly opened = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal(false);
  protected readonly passengers = signal<TripPassengerResponse[]>([]);

  protected readonly showPhone = computed(() => this.authorization.isAdmin() || this.authorization.isCustomerService());

  protected toggle(): void {
    const next = !this.opened();
    this.opened.set(next);
    if (next && this.passengers().length === 0) {
      this.load();
    }
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.tripService.listPassengers(this.tripId()).subscribe({
      next: (passengers) => {
        this.passengers.set(passengers);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(true);
      },
    });
  }
}
