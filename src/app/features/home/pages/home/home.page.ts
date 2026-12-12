import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthorizationService } from '../../../../core/auth/authorization.service';
import { PricingService } from '../../../../core/services/pricing.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { SearchTripFormComponent } from '../../../../shared/components/search-trip-form/search-trip-form.component';
import { TripResponse, TripSearchRequest } from '../../../../core/models/trip.model';
import { TripCardComponent } from '../../../../shared/components/trip-card/trip-card.component';
import { TripService } from '../../../trips/services/trip.service';

@Component({
  selector: 'app-home',
  imports: [SearchTripFormComponent, RouterLink, IconComponent, DecimalPipe, TripCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
})
export class HomePage {
  private readonly router = inject(Router);
  protected readonly pricing = inject(PricingService);
  private readonly tripService = inject(TripService);
  /** Sert à adapter la carte « Je suis conducteur », comme dans l'application mobile. */
  protected readonly auth = inject(AuthorizationService);

  /** Prochains départs réels (recherche publique). Vide en cas d'erreur : la section est alors masquée, jamais de données fictives. */
  protected readonly upcomingTrips = signal<TripResponse[]>([]);

  /** Hypothèses de l'exemple de tarif affiché (illustration, pas un trajet réel). */
  protected readonly exampleSeats = 2;
  protected readonly exampleUnitPrice = 3000;

  constructor() {
    this.tripService.search({ page: 0, size: 3 }, { silent: true }).subscribe({
      next: ({ trips }) => this.upcomingTrips.set(trips),
      error: () => this.upcomingTrips.set([]),
    });
  }

  /** Destinations populaires au départ de Dakar : simples raccourcis de recherche. */
  protected readonly destinations = [
    { city: 'Thiès' }, { city: 'Mbour' }, { city: 'Saint-Louis' },
    { city: 'Touba' }, { city: 'Kaolack' }, { city: 'Ziguinchor' }, { city: 'Diourbel' },
  ];

  protected quickSearch(city: string): void {
    void this.router.navigate(['/trips'], { queryParams: { departureCity: 'Dakar', destinationCity: city, bothWays: true } });
  }

  protected onSearch(criteria: TripSearchRequest): void {
    // La recherche réelle est déléguée à /trips (§12) — la page d'accueil ne fait que
    // transmettre les critères via query params, une seule source de logique de recherche.
    void this.router.navigate(['/trips'], { queryParams: criteria });
  }
}
