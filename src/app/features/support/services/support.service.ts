import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PagedResponse } from '../../../core/models/api.model';

export interface SupportMessage {
  id: string;
  /** null : message d'un visiteur non connecté (chat flottant public). */
  userId: string | null;
  phoneNumber: string | null;
  message: string;
  fromStaff: boolean;
  createdAt: string;
  /** Visiteur sans compte : true une fois rappelé par l'équipe. */
  handled: boolean;
}
/** Le téléphone n'est requis que pour un visiteur non connecté (voir PublicSupportMessageRequest). */
/** Conversation dans l'ordre chronologique : messages les plus anciens en haut, réponses à la suite. */
export function chronological(messages: readonly SupportMessage[]): SupportMessage[] {
  return [...messages].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export interface SupportMessageRequest { message: string; phoneNumber?: string; }
export interface PublicSupportMessageRequest { phoneNumber: string; message: string; }

@Injectable({ providedIn: 'root' })
export class SupportService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/support`;
  send(request: SupportMessageRequest): Observable<SupportMessage> {
    return this.http.post<ApiResponse<SupportMessage>>(`${this.url}/messages`, request).pipe(map(r => r.data));
  }
  /** Visiteur non connecté : téléphone + message, endpoint public (aucun token envoyé). */
  /** Équipe : marque tous les messages d'un visiteur (identifié par son numéro) comme traités. */
  markGuestHandled(phoneNumber: string): Observable<number> {
    return this.http.post<ApiResponse<number>>(`${this.url}/guests/handled`, { phoneNumber }).pipe(map(r => r.data));
  }
  /** Équipe : répond par SMS à un visiteur sans compte (échec = rien d'enregistré). */
  replyToGuest(phoneNumber: string, message: string): Observable<SupportMessage> {
    return this.http.post<ApiResponse<SupportMessage>>(`${this.url}/guests/reply`, { phoneNumber, message }).pipe(map(r => r.data));
  }
  sendPublic(request: PublicSupportMessageRequest): Observable<SupportMessage> {
    return this.http.post<ApiResponse<SupportMessage>>(`${this.url}/public-messages`, request).pipe(map(r => r.data));
  }
  mine(page = 0, size = 100): Observable<SupportMessage[]> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PagedResponse<SupportMessage>>(`${this.url}/messages/me`, { params }).pipe(map(r => r.data));
  }
  all(page = 0, size = 100): Observable<SupportMessage[]> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PagedResponse<SupportMessage>>(`${this.url}/messages`, { params }).pipe(map(r => r.data));
  }
  reply(userId: string, request: SupportMessageRequest): Observable<SupportMessage> {
    return this.http.post<ApiResponse<SupportMessage>>(`${this.url}/messages/${userId}/reply`, request).pipe(map(r => r.data));
  }
}
