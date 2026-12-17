import { HttpClient } from '@angular/common/http';
import { skipErrorToast } from '../../../core/interceptors/http-context.tokens';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api.model';
import { UpdateUserRequest, UserResponse } from '../../../core/models/user.model';

/** Reflète UserController côté backend (§36) — le mot de passe reste géré exclusivement par Keycloak. */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  getMe(): Observable<UserResponse> {
    return this.http.get<ApiResponse<UserResponse>>(`${this.baseUrl}/me`).pipe(map((res) => res.data));
  }

  /** Chargement discret du profil (barres de navigation) : n'affiche aucune erreur en cas d'échec. */
  getMeQuietly(): Observable<UserResponse> {
    return this.http
      .get<ApiResponse<UserResponse>>(`${this.baseUrl}/me`, { context: skipErrorToast() })
      .pipe(map((res) => res.data));
  }

  /** Envoie un code SMS (OTP) au numéro enregistré dans le profil. */
  requestPhoneCode(): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.baseUrl}/me/phone/otp`, {}).pipe(map(() => undefined));
  }

  verifyPhone(code: string): Observable<UserResponse> {
    return this.http
      .post<ApiResponse<UserResponse>>(`${this.baseUrl}/me/phone/verify`, { code })
      .pipe(map((res) => res.data));
  }

  /**
   * « Supprimer mon compte » : le backend ne supprime rien, il désactive le compte (statut INACTIVE +
   * connexion bloquée dans Keycloak) ; le service client peut le réactiver. Refusé tant que des
   * réservations ou des trajets sont en cours.
   */
  deactivateMe(): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.baseUrl}/me/deactivate`, {}).pipe(map(() => undefined));
  }

  updateMe(request: UpdateUserRequest): Observable<UserResponse> {
    return this.http
      .put<ApiResponse<UserResponse>>(`${this.baseUrl}/me`, request)
      .pipe(map((res) => res.data));
  }
}
