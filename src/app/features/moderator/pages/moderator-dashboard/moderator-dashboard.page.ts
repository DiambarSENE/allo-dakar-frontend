import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { StaffCountersService } from '../../../../core/services/staff-counters.service';
import { RouterLink } from '@angular/router';

import { AuthorizationService } from '../../../../core/auth/authorization.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { firstName } from '../../../../shared/utils/user-display';

/** Tableau de bord du modérateur : accès directs à la modération des signalements et des avis. */
@Component({
  selector: 'app-moderator-dashboard',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space">
      <section class="hero hero--moderator">
        <div>
          <span class="hero__eyebrow"><app-icon name="shield" /> Modération</span>
          <h1>Bonjour{{ firstName() ? ', ' + firstName() : '' }} 👋</h1>
          <p>Gardez la communauté sereine : traitez les signalements et veillez à la qualité des avis.</p>
        </div>
        <div class="hero__actions">
          <a class="btn btn--light" routerLink="/moderator/reports"><app-icon name="flag" /> Signalements</a>
          <a class="btn btn--glass" routerLink="/moderator/reviews">Avis</a>
        </div>
      </section>

      <section>
        <h2 class="section-title">À modérer</h2>
        <div class="tile-grid">
          <a class="tile tile--red" routerLink="/moderator/reports">
            <span class="tile__icon"><app-icon name="flag" /></span>
            <span><h3>Signalements @if (counters().openReports; as n) { <span class="badge badge--danger" style="margin-left:.4rem">{{ n }} à traiter</span> }</h3><p>Examiner, résoudre ou rejeter les signalements des utilisateurs.</p></span>
            <app-icon class="tile__arrow" name="arrow" />
          </a>
          <a class="tile tile--amber" routerLink="/moderator/reviews">
            <span class="tile__icon"><app-icon name="star" /></span>
            <span><h3>Avis</h3><p>Masquer ou republier les avis publiés sur la plateforme.</p></span>
            <app-icon class="tile__arrow" name="arrow" />
          </a>
        </div>
      </section>

      <section class="panel">
        <div class="panel__head"><h2>Bonnes pratiques</h2></div>
        <ul class="review-list">
          <li class="review-item"><span class="avatar" aria-hidden="true">1</span><div><strong>Lisez le contexte</strong><p>Consultez le trajet, la réservation ou l'avis concerné avant de décider.</p></div></li>
          <li class="review-item"><span class="avatar" aria-hidden="true">2</span><div><strong>Expliquez votre décision</strong><p>Le commentaire de résolution est transmis à la personne qui a signalé.</p></div></li>
          <li class="review-item"><span class="avatar" aria-hidden="true">3</span><div><strong>Masquez, ne supprimez pas</strong><p>Un avis masqué peut être republié si la décision est revue.</p></div></li>
        </ul>
      </section>
    </div>
  `,
})
export class ModeratorDashboardPage {
  private readonly auth = inject(AuthorizationService);
  protected readonly counters = inject(StaffCountersService).counters;
  protected readonly firstName = computed(() => firstName(this.auth.fullName()));
}
