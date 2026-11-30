import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { EMPTY, catchError, debounceTime, filter, merge, switchMap, timer } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { skipErrorToast } from '../interceptors/http-context.tokens';

/** Éléments en attente de traitement ; une valeur null = catégorie hors du périmètre du rôle. */
export interface StaffCounters {
  openReports: number | null;
  pendingVerifications: number | null;
  openDisputes: number | null;
  supportAwaitingReply: number | null;
  refundsDue: number | null;
}

const EMPTY_COUNTERS: StaffCounters = {
  openReports: null,
  pendingVerifications: null,
  openDisputes: null,
  supportAwaitingReply: null,
  refundsDue: null,
};

/**
 * Compteurs affichés en pastilles dans la navigation de l'équipe (admin, service client,
 * modération). Rafraîchis toutes les 60 s et à chaque changement de page, donc la pastille baisse
 * dès qu'on a traité un élément. Une panne réseau garde simplement les dernières valeurs.
 */
@Injectable({ providedIn: 'root' })
export class StaffCountersService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly counters = signal<StaffCounters>(EMPTY_COUNTERS);

  /** À appeler depuis un layout d'équipe : le suivi s'arrête automatiquement avec ce composant. */
  watch(destroyRef: DestroyRef): void {
    merge(timer(0, 60_000), this.router.events.pipe(filter((e) => e instanceof NavigationEnd)))
      .pipe(
        debounceTime(300),
        switchMap(() =>
          this.http.get<ApiResponse<StaffCounters>>(`${environment.apiUrl}/staff/counters`, { context: skipErrorToast() }).pipe(catchError(() => EMPTY)),
        ),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe((res) => this.counters.set(res.data));
  }
}
