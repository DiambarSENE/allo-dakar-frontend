import { HttpClient, HttpParams } from '@angular/common/http';
import { RefundResponse } from '../../../core/models/refund.model';
import { AdminVehicleResponse } from '../../../core/models/user.model';
import { VehicleStatus } from '../../../core/models/enums';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse, PagedResponse, PaginationMeta } from '../../../core/models/api.model';
import { DeviceResponse, UserResponse } from '../../../core/models/user.model';
import { TripResponse } from '../../../core/models/trip.model';
import { BookingResponse } from '../../../core/models/booking.model';
import { PaymentResponse } from '../../../core/models/payment.model';
import { ReportResponse, ResolveReportRequest } from '../../../core/models/report.model';
import { DisputeResponse, ResolveDisputeRequest } from '../../../core/models/dispute.model';
import { ReviewResponse } from '../../../core/models/review.model';
import { ReviewVerificationRequest, VerificationResponse } from '../../../core/models/verification.model';

function paged<T>(page: number, size: number) {
  return new HttpParams().set('page', page).set('size', size);
}

/**
 * Reflète EXACTEMENT AdminController côté backend — un seul service plutôt qu'un par
 * sous-domaine, car toutes ces routes partagent le même préfixe /api/v1/admin et la même
 * autorisation (ADMIN, déjà appliquée par SecurityConfig, voir commentaire du .java).
 */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin`;
  /** Signalements et avis : route de modération partagée par ADMIN et MODERATOR. */
  private readonly moderationUrl = `${environment.apiUrl}/moderation`;

  listUsers(page = 0, size = 20): Observable<{ users: UserResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<UserResponse>>(`${this.baseUrl}/users`, { params: paged(page, size) })
      .pipe(map((res) => ({ users: res.data, pagination: res.pagination })));
  }

  suspendUser(id: string, reason: string): Observable<void> {
    return this.http
      .post<ApiResponse<void>>(`${this.baseUrl}/users/${id}/suspend`, { reason })
      .pipe(map(() => undefined));
  }

  activateUser(id: string): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.baseUrl}/users/${id}/activate`, {}).pipe(map(() => undefined));
  }

  /** Appareils vus pour un compte, le plus récent d'abord (GET /admin/users/{id}/devices). */
  listUserDevices(userId: string): Observable<DeviceResponse[]> {
    return this.http
      .get<ApiResponse<DeviceResponse[]> | DeviceResponse[]>(`${this.baseUrl}/users/${userId}/devices`)
      .pipe(map((res) => (Array.isArray(res) ? res : (res.data ?? []))));
  }

  /** Attribution des rôles : remplace l'ensemble des rôles de l'utilisateur (Keycloak + base). */
  updateUserRoles(id: string, roles: string[]): Observable<UserResponse> {
    return this.http
      .put<ApiResponse<UserResponse>>(`${this.baseUrl}/users/${id}/roles`, { roles })
      .pipe(map((res) => res.data));
  }

  listAllReviews(page = 0, size = 20): Observable<{ reviews: ReviewResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<ReviewResponse>>(`${this.moderationUrl}/reviews`, { params: paged(page, size) })
      .pipe(map((res) => ({ reviews: res.data, pagination: res.pagination })));
  }

  /** Tous les véhicules enregistrés (actifs, désactivés, en maintenance) avec leur propriétaire. */
  /** Remboursements en ligne : `done=false` = à verser, `done=true` = déjà versés. */
  listRefunds(done: boolean, page = 0, size = 20): Observable<{ refunds: RefundResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<RefundResponse>>(`${this.baseUrl}/refunds`, { params: paged(page, size).set('done', done) })
      .pipe(map((res) => ({ refunds: res.data, pagination: res.pagination })));
  }

  markRefundDone(bookingId: string, reference?: string): Observable<RefundResponse> {
    return this.http
      .post<ApiResponse<RefundResponse>>(`${this.baseUrl}/refunds/${bookingId}/done`, { reference: reference || null })
      .pipe(map((res) => res.data));
  }

  listVehicles(page = 0, size = 20): Observable<{ vehicles: AdminVehicleResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<AdminVehicleResponse>>(`${this.baseUrl}/vehicles`, { params: paged(page, size) })
      .pipe(map((res) => ({ vehicles: res.data, pagination: res.pagination })));
  }

  setVehicleStatus(id: string, status: VehicleStatus): Observable<AdminVehicleResponse> {
    return this.http
      .post<ApiResponse<AdminVehicleResponse>>(`${this.baseUrl}/vehicles/${id}/status`, {}, { params: { status } })
      .pipe(map((res) => res.data));
  }

  pendingVerifications(
    page = 0,
    size = 20,
  ): Observable<{ verifications: VerificationResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<VerificationResponse>>(`${this.baseUrl}/drivers/verifications`, { params: paged(page, size) })
      .pipe(map((res) => ({ verifications: res.data, pagination: res.pagination })));
  }

  approveVerification(id: string, request: ReviewVerificationRequest = {}): Observable<VerificationResponse> {
    return this.http
      .post<ApiResponse<VerificationResponse>>(`${this.baseUrl}/verifications/${id}/approve`, request)
      .pipe(map((res) => res.data));
  }

  rejectVerification(id: string, request: ReviewVerificationRequest): Observable<VerificationResponse> {
    return this.http
      .post<ApiResponse<VerificationResponse>>(`${this.baseUrl}/verifications/${id}/reject`, request)
      .pipe(map((res) => res.data));
  }

  getVerificationDocument(id: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/verifications/${id}/document`, { responseType: 'blob' });
  }

  requireMoreInfo(id: string, request: ReviewVerificationRequest): Observable<VerificationResponse> {
    return this.http
      .post<ApiResponse<VerificationResponse>>(`${this.baseUrl}/verifications/${id}/require-more-info`, request)
      .pipe(map((res) => res.data));
  }

  listAllTrips(page = 0, size = 20): Observable<{ trips: TripResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<TripResponse>>(`${this.baseUrl}/trips`, { params: paged(page, size) })
      .pipe(map((res) => ({ trips: res.data, pagination: res.pagination })));
  }

  listAllBookings(page = 0, size = 20): Observable<{ bookings: BookingResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<BookingResponse>>(`${this.baseUrl}/bookings`, { params: paged(page, size) })
      .pipe(map((res) => ({ bookings: res.data, pagination: res.pagination })));
  }

  listAllPayments(page = 0, size = 20): Observable<{ payments: PaymentResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<PaymentResponse>>(`${this.baseUrl}/payments`, { params: paged(page, size) })
      .pipe(map((res) => ({ payments: res.data, pagination: res.pagination })));
  }

  listAllReports(page = 0, size = 20): Observable<{ reports: ReportResponse[]; pagination: PaginationMeta }> {
    return this.http
      .get<PagedResponse<ReportResponse>>(`${this.moderationUrl}/reports`, { params: paged(page, size) })
      .pipe(map((res) => ({ reports: res.data, pagination: res.pagination })));
  }

  resolveReport(id: string, request: ResolveReportRequest = {}): Observable<ReportResponse> {
    return this.http
      .post<ApiResponse<ReportResponse>>(`${this.moderationUrl}/reports/${id}/resolve`, request)
      .pipe(map((res) => res.data));
  }

  rejectReport(id: string, request: ResolveReportRequest = {}): Observable<ReportResponse> {
    return this.http
      .post<ApiResponse<ReportResponse>>(`${this.moderationUrl}/reports/${id}/reject`, request)
      .pipe(map((res) => res.data));
  }

  moderateReview(id: string, hide: boolean): Observable<void> {
    const params = new HttpParams().set('hide', hide);
    return this.http
      .post<ApiResponse<void>>(`${this.moderationUrl}/reviews/${id}/moderate`, {}, { params })
      .pipe(map(() => undefined));
  }

  /** Litiges : résolution / rejet réservés à ADMIN (AdminController), consultation côté service client. */
  resolveDispute(id: string, request: ResolveDisputeRequest = {}): Observable<DisputeResponse> {
    return this.http
      .post<ApiResponse<DisputeResponse>>(`${this.baseUrl}/disputes/${id}/resolve`, request)
      .pipe(map((res) => res.data));
  }

  rejectDispute(id: string, request: ResolveDisputeRequest = {}): Observable<DisputeResponse> {
    return this.http
      .post<ApiResponse<DisputeResponse>>(`${this.baseUrl}/disputes/${id}/reject`, request)
      .pipe(map((res) => res.data));
  }
}
