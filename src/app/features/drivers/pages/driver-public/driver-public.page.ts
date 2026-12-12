import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ReviewResponse } from '../../../../core/models/review.model';
import { AvatarComponent } from '../../../../shared/components/avatar/avatar.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { RatingStarsComponent } from '../../../../shared/components/rating-stars/rating-stars.component';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { ReviewService } from '../../../reviews/services/review.service';

type LoadState = 'loading' | 'success' | 'error';

/** Nombre maximal d'avis chargés d'un coup : la note moyenne est calculée sur ceux-ci. */
const REVIEWS_PAGE_SIZE = 50;

/**
 * Profil public d'un conducteur (équivalent de DriverPublicPage dans l'application mobile) :
 * note moyenne et avis reçus. L'identifiant de la route est celui de l'UTILISATEUR conducteur
 * (TripResponse.driverId), celui que le backend attend pour GET /users/{id}/reviews.
 */
@Component({
  selector: 'app-driver-public',
  imports: [DatePipe, RouterLink, AvatarComponent, EmptyStateComponent, ErrorStateComponent, RatingStarsComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container" style="padding-block: 2rem;">
      <header style="display:flex; align-items:center; gap:1rem; flex-wrap:wrap; margin-bottom:1.25rem;">
        <app-avatar [userId]="driverId" [name]="displayName()" [size]="64" />
        <div>
          <h1 style="margin:0">{{ displayName() }}</h1>
          <p class="form-hint" style="margin:.15rem 0 0">Conducteur Allo Dakar</p>
        </div>
      </header>

      @switch (state()) {
        @case ('loading') { <app-spinner label="Chargement du profil…" /> }
        @case ('error') { <app-error-state title="Impossible de charger le profil du conducteur" (retry)="load()" /> }
        @case ('success') {
          <div class="card" style="display:flex; align-items:center; gap:1.5rem; flex-wrap:wrap; margin-bottom:1.25rem;">
            @if (reviews().length > 0) {
              <div>
                <strong style="font-size:2rem">{{ average() }}</strong><span class="form-hint"> / 5</span>
                <app-rating-stars [value]="average()" />
              </div>
            }
            <div>
              <strong>{{ total() }}</strong>
              <span class="form-hint"> avis reçu{{ total() > 1 ? 's' : '' }}</span>
              @if (total() > reviews().length) {
                <p class="form-hint" style="margin:.15rem 0 0">Note calculée sur les {{ reviews().length }} avis les plus récents.</p>
              }
            </div>
          </div>

          @if (reviews().length === 0) {
            <app-empty-state title="Ce conducteur n’a pas encore reçu d’avis" />
          } @else {
            <ul style="list-style:none; padding:0; display:grid; gap:1rem;">
              @for (r of reviews(); track r.id) {
                <li class="card">
                  <div style="display:flex; justify-content:space-between; gap:1rem; flex-wrap:wrap; align-items:center;">
                    <span style="display:inline-flex; align-items:center; gap:.5rem;">
                      <app-avatar [userId]="r.authorId" [name]="r.authorFullName" [version]="r.authorPhotoVersion" [size]="32" />
                      <strong>{{ r.authorFullName }}</strong>
                    </span>
                    <span class="form-hint" style="margin:0">{{ r.createdAt | date: 'dd/MM/yyyy' }}</span>
                  </div>
                  <app-rating-stars [value]="r.rating" />
                  @if (r.comment) { <p style="white-space:pre-wrap; margin:.5rem 0 0">{{ r.comment }}</p> }
                </li>
              }
            </ul>
          }

          <p style="margin-top:1.5rem">
            <a class="btn btn--outline btn--sm" routerLink="/reports/new" [queryParams]="{ reportedUserId: driverId }">Signaler ce conducteur</a>
          </p>
        }
      }
    </section>
  `,
})
export class DriverPublicPage {
  private readonly route = inject(ActivatedRoute);
  private readonly reviewService = inject(ReviewService);

  protected readonly driverId = this.route.snapshot.paramMap.get('id') ?? '';
  private readonly nameFromLink = this.route.snapshot.queryParamMap.get('name');

  protected readonly state = signal<LoadState>('loading');
  protected readonly reviews = signal<ReviewResponse[]>([]);
  protected readonly total = signal(0);

  protected readonly displayName = computed(
    () => this.nameFromLink || this.reviews()[0]?.targetUserFullName || 'Conducteur',
  );

  /** Moyenne arrondie au dixième, sur les avis chargés. */
  protected readonly average = computed(() => {
    const list = this.reviews();
    if (list.length === 0) return 0;
    return Math.round((list.reduce((sum, r) => sum + r.rating, 0) / list.length) * 10) / 10;
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.reviewService.listForUser(this.driverId, 0, REVIEWS_PAGE_SIZE).subscribe({
      next: ({ reviews, pagination }) => {
        this.reviews.set(reviews);
        this.total.set(pagination.totalElements);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }
}
