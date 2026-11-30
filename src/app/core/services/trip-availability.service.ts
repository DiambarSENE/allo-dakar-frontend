import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { EMPTY, catchError, switchMap, timer } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PagedResponse } from '../models/api.model';
import { skipErrorToast } from '../interceptors/http-context.tokens';

/**
 * Nombre de trajets actuellement disponibles à la réservation (recherche publique, 1 résultat
 * suffit : on ne lit que le total). Alimente le voyant clignotant du menu « Rechercher un trajet ».
 * Rafraîchi toutes les 2 minutes ; une erreur réseau conserve la dernière valeur.
 */
@Injectable({ providedIn: 'root' })
export class TripAvailabilityService {
  private readonly http = inject(HttpClient);

  readonly count = signal(0);

  constructor() {
    timer(0, 120_000)
      .pipe(
        switchMap(() =>
          this.http
            .get<PagedResponse<unknown>>(`${environment.apiUrl}/trips/search`, { params: { page: 0, size: 1 }, context: skipErrorToast() })
            .pipe(catchError(() => EMPTY)),
        ),
      )
      .subscribe((res) => this.count.set(res.pagination.totalElements));
  }
}
