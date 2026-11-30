import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { StatusLabelPipe, StatusBadgePipe } from '../../../../shared/pipes/status.pipe';
import { DatePipe } from '@angular/common';

import { AdminService } from '../../services/admin.service';
import { VerificationResponse } from '../../../../core/models/verification.model';
import { PaginationMeta } from '../../../../core/models/api.model';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination.component';
import { ToastService } from '../../../../core/services/toast.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../../shared/components/modal/modal.component';
import { DOCUMENT_TYPE_LABELS } from '../../../../shared/constants/labels';
import { initials } from '../../../../shared/utils/user-display';

type LoadState = 'loading' | 'success' | 'error';

/** Dossiers regroupés par conducteur : l'admin identifie la personne (nom, contact) avant de juger ses pièces. */
interface DriverFile {
  driverId: string;
  name: string;
  email: string | null;
  phone: string | null;
  licenseNumber: string | null;
  documents: VerificationResponse[];
  toReview: number;
  lastSubmittedAt: string;
}

/**
 * §49 : la liste porte sur DriverVerification (une soumission de document), pas directement
 * sur le conducteur — voir commentaire d'AdminController côté backend. "ID conducteur" reste
 * un identifiant technique faute d'un endpoint exposant le nom associé à cet ID (§117).
 */
@Component({
  selector: 'app-admin-verifications-list',
  imports: [StatusLabelPipe, StatusBadgePipe, IconComponent, ModalComponent, DatePipe, SpinnerComponent, EmptyStateComponent, ErrorStateComponent, PaginationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './verifications-list.page.html',
})
export class AdminVerificationsListPage {
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly state = signal<LoadState>('loading');
  protected readonly verifications = signal<VerificationResponse[]>([]);
  protected readonly pagination = signal<PaginationMeta>({ page: 0, size: 20, totalElements: 0, totalPages: 0 });
  protected readonly actingOnId = signal<string | null>(null);
  protected readonly documentLabels = DOCUMENT_TYPE_LABELS;
  protected readonly initials = initials;
  protected readonly selectedDriverId = signal<string | null>(null);
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly loadingPreviewId = signal<string | null>(null);
  protected readonly preview = signal<{ title: string; url: string; safeUrl: SafeResourceUrl; isPdf: boolean } | null>(null);

  protected readonly drivers = computed<DriverFile[]>(() => {
    const byDriver = new Map<string, DriverFile>();
    for (const v of this.verifications()) {
      let file = byDriver.get(v.driverId);
      if (!file) {
        file = { driverId: v.driverId, name: v.driverFullName, email: v.driverEmail, phone: v.driverPhone,
          licenseNumber: v.licenseNumber, documents: [], toReview: 0, lastSubmittedAt: v.submittedAt };
        byDriver.set(v.driverId, file);
      }
      file.documents.push(v);
      if (v.status === 'SUBMITTED' || v.status === 'UNDER_REVIEW') file.toReview++;
      if (v.submittedAt > file.lastSubmittedAt) file.lastSubmittedAt = v.submittedAt;
    }
    return [...byDriver.values()].sort((a, b) => b.toReview - a.toReview || b.lastSubmittedAt.localeCompare(a.lastSubmittedAt));
  });
  protected readonly selected = computed(() => this.drivers().find((d) => d.driverId === this.selectedDriverId()) ?? null);

  protected open(file: DriverFile): void { this.selectedDriverId.set(file.driverId); }
  protected closeDetails(): void {
    // Échap ferme d'abord l'aperçu ; la fiche du conducteur reste ouverte derrière.
    if (this.preview()) return;
    this.selectedDriverId.set(null);
  }

  constructor() {
    this.load(0);
  }

  protected onPageChange(page: number): void {
    this.load(page);
  }

  protected retry(): void {
    this.load(this.pagination().page);
  }

  protected approve(v: VerificationResponse): void {
    this.actingOnId.set(v.id);
    this.adminService.approveVerification(v.id).subscribe({
      next: () => {
        this.actingOnId.set(null);
        this.toast.success('Conducteur vérifié.');
        this.load(this.pagination().page);
      },
      error: () => this.actingOnId.set(null),
    });
  }

  protected reject(v: VerificationResponse): void {
    const rejectionReason = prompt('Motif du rejet :');
    if (!rejectionReason) return;
    this.actingOnId.set(v.id);
    this.adminService.rejectVerification(v.id, { rejectionReason }).subscribe({
      next: () => {
        this.actingOnId.set(null);
        this.toast.success('Vérification rejetée.');
        this.load(this.pagination().page);
      },
      error: () => this.actingOnId.set(null),
    });
  }

  protected requireMoreInfo(v: VerificationResponse): void {
    const comment = prompt('Quelles informations complémentaires demander ?');
    if (!comment) return;
    this.actingOnId.set(v.id);
    this.adminService.requireMoreInfo(v.id, { comment }).subscribe({
      next: () => {
        this.actingOnId.set(null);
        this.toast.success('Complément demandé.');
        this.load(this.pagination().page);
      },
      error: () => this.actingOnId.set(null),
    });
  }

  /** Aperçu du document dans une fenêtre (modale) au lieu d'un nouvel onglet. */
  protected viewDocument(v: VerificationResponse): void {
    this.loadingPreviewId.set(v.id);
    this.adminService.getVerificationDocument(v.id).subscribe({
      next: (blob) => {
        this.loadingPreviewId.set(null);
        this.closePreview();
        const url = URL.createObjectURL(blob);
        this.preview.set({
          title: this.documentLabels[v.documentType] || 'Document',
          url,
          // URL locale (blob:) créée par l'application à partir du fichier reçu : sûre pour l'afficher dans un cadre.
          safeUrl: this.sanitizer.bypassSecurityTrustResourceUrl(url),
          isPdf: blob.type === 'application/pdf',
        });
      },
      error: () => this.loadingPreviewId.set(null),
    });
  }

  protected closePreview(): void {
    const current = this.preview();
    if (current) URL.revokeObjectURL(current.url);
    this.preview.set(null);
  }

  private load(page: number): void {
    this.state.set('loading');
    this.adminService.pendingVerifications(page, 20).subscribe({
      next: ({ verifications, pagination }) => {
        this.verifications.set(verifications);
        this.pagination.set(pagination);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }
}
