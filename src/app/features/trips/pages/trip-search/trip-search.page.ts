import { DecimalPipe } from '@angular/common';
import { BackButtonComponent } from '../../../../shared/components/back-button/back-button.component';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { SearchTripFormComponent } from '../../../../shared/components/search-trip-form/search-trip-form.component';
import { TripCardComponent } from '../../../../shared/components/trip-card/trip-card.component';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { TripResponse, TripSearchRequest } from '../../../../core/models/trip.model';
import { PaginationMeta } from '../../../../core/models/api.model';
import { PricingService } from '../../../../core/services/pricing.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { TripService } from '../../services/trip.service';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

/**
 * §12 : recherche paginée, triable, avec états loading/empty/error explicites (§23). Les
 * critères de recherche vivent dans l'URL (query params) plutôt que dans un state interne
 * seul, pour que l'URL reste partageable/rafraîchissable (ex: lien envoyé depuis la home).
 */
@Component({
  selector: 'app-trip-search',
  standalone: true,
  imports: [
    BackButtonComponent,
    DecimalPipe,
    IconComponent,
    RouterLink,
    SearchTripFormComponent,
    TripCardComponent,
    SpinnerComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trip-search.page.html',
  styleUrl: './trip-search.page.scss',
})
export class TripSearchPage {
  private readonly tripService = inject(TripService);
  protected readonly pricing = inject(PricingService);

  /** Raccourcis de recherche depuis Dakar (villes réelles, sans prix inventés). */
  protected readonly popular = [
    { destinationCity: 'Thiès' }, { destinationCity: 'Mbour' }, { destinationCity: 'Saint-Louis' },
    { destinationCity: 'Touba' }, { destinationCity: 'Kaolack' }, { destinationCity: 'Diourbel' },
  ];
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly state = signal<LoadState>('idle');
  protected readonly trips = signal<TripResponse[]>([]);
  protected readonly pagination = signal<PaginationMeta>({
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  });
  protected readonly currentCriteria = signal<TripSearchRequest>({});

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const criteria: TripSearchRequest = {
        departureCity: params.get('departureCity') ?? undefined,
        destinationCity: params.get('destinationCity') ?? undefined,
        departureDate: params.get('departureDate') ?? undefined,
        bothWays: params.get('bothWays') === 'true' ? true : undefined,
        minPrice: toNumber(params.get('minPrice')),
        maxPrice: toNumber(params.get('maxPrice')),
        minAvailableSeats: toNumber(params.get('minAvailableSeats')),
        sort: SORTS.some((o) => o.value === params.get('sort')) ? (params.get('sort') as string) : undefined,
        page: toNumber(params.get('page')) ?? 0,
      };
      this.currentCriteria.set(criteria);
      this.load(criteria);
    });
  }

  /** Tris proposés (champs triés par le serveur, ordre croissant). */
  protected readonly sorts = SORTS;

  protected onSearch(criteria: TripSearchRequest): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      // Le formulaire ne connaît pas le tri : on le conserve d'une recherche à l'autre.
      queryParams: { sort: this.currentCriteria().sort, ...criteria, page: 0 },
    });
  }

  protected onSortChange(event: Event): void {
    const sort = (event.target as HTMLSelectElement).value || undefined;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...this.currentCriteria(), sort, page: 0 },
    });
  }

  protected quickSearch(destinationCity: string): void {
    // Trajet populaire réversible : on affiche les départs dans les deux sens (Dakar ⇄ ville).
    this.onSearch({ departureCity: 'Dakar', destinationCity, bothWays: true });
  }

  /** Retire l'option « deux sens » pour ne garder que le sens saisi. */
  protected oneWayOnly(): void {
    const { bothWays: _ignored, ...rest } = this.currentCriteria();
    this.onSearch(rest);
  }

  protected onPageChange(page: number): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...this.currentCriteria(), page },
      queryParamsHandling: 'merge',
    });
  }

  protected retry(): void {
    this.load(this.currentCriteria());
  }

  private load(criteria: TripSearchRequest): void {
    this.state.set('loading');
    this.tripService.search({ ...criteria, size: 10 }).subscribe({
      next: ({ trips, pagination }) => {
        this.trips.set(trips);
        this.pagination.set(pagination);
        this.state.set('success');
      },
      error: () => {
        this.state.set('error');
      },
    });
  }
}

const SORTS = [
  { value: '', label: 'Pertinence' },
  { value: 'departureDate', label: 'Date de départ' },
  { value: 'pricePerSeat', label: 'Prix croissant' },
] as const;

function toNumber(value: string | null): number | undefined {
  if (value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}
