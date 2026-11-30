import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { skipErrorToast } from '../interceptors/http-context.tokens';
import { UserResponse } from '../models/user.model';

/**
 * Photos de profil. La route est protégée (jeton obligatoire) : on la charge donc par HttpClient
 * (qui joint le jeton) puis on la présente au navigateur sous forme d'URL locale (blob:).
 * Le résultat est mis en cache par (utilisateur, version) : une photo n'est téléchargée qu'une fois.
 */
@Injectable({ providedIn: 'root' })
export class PhotoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;
  private readonly cache = new Map<string, Observable<string | null>>();

  /** URL locale de la photo, ou null s'il n'y en a pas / en cas d'erreur. */
  url(userId: string, version: number | null | undefined): Observable<string | null> {
    if (!version) return of(null);
    const key = `${userId}:${version}`;
    let cached = this.cache.get(key);
    if (!cached) {
      cached = this.http
        .get(`${this.baseUrl}/${userId}/photo`, { params: { v: version }, responseType: 'blob', context: skipErrorToast() })
        .pipe(
          map((blob) => URL.createObjectURL(blob)),
          catchError(() => of(null)),
          shareReplay(1),
        );
      this.cache.set(key, cached);
    }
    return cached;
  }

  upload(file: Blob): Observable<UserResponse> {
    const form = new FormData();
    form.append('file', file, 'photo.jpg');
    return this.http.put<ApiResponse<UserResponse>>(`${this.baseUrl}/me/photo`, form).pipe(map((res) => res.data));
  }

  remove(): Observable<UserResponse> {
    return this.http.delete<ApiResponse<UserResponse>>(`${this.baseUrl}/me/photo`).pipe(map((res) => res.data));
  }
}
