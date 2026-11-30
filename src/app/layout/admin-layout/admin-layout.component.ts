import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { CurrentUserService } from '../../core/services/current-user.service';
import { BackButtonComponent } from '../../shared/components/back-button/back-button.component';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthorizationService } from '../../core/auth/authorization.service';
import { StaffCounters, StaffCountersService } from '../../core/services/staff-counters.service';
import { IconComponent, IconName } from '../../shared/components/icon/icon.component';
import { initials, primaryRoleLabel } from '../../shared/utils/user-display';
import { SupportWidgetComponent } from '../../shared/components/support-widget/support-widget.component';

const ADMIN_NAV = [
  { label: 'Tableau de bord', route: '/admin', icon: 'chart' },
  { label: 'Utilisateurs', route: '/admin/users', icon: 'users' },
  { label: 'Vérifications conducteurs', route: '/admin/verifications', icon: 'shield', badge: 'pendingVerifications' },
  { label: 'Trajets', route: '/admin/trips', icon: 'route' },
  { label: 'Véhicules', route: '/admin/vehicles', icon: 'car' },
  { label: 'Réservations', route: '/admin/bookings', icon: 'ticket' },
  { label: 'Paiements', route: '/admin/payments', icon: 'wallet' },
  { label: 'Remboursements', route: '/admin/refunds', icon: 'wallet', badge: 'refundsDue' },
  { label: 'Signalements', route: '/admin/reports', icon: 'flag', badge: 'openReports' },
  { label: 'Avis', route: '/admin/reviews', icon: 'star' },
] as const satisfies readonly { label: string; route: string; icon: IconName; badge?: keyof StaffCounters }[];

/** §56 : enveloppe /admin/** (protégé par adminGuard dans app.routes.ts). */
@Component({
  selector: 'app-admin-layout',
  imports: [AvatarComponent, BackButtonComponent, RouterOutlet, RouterLink, RouterLinkActive, SupportWidgetComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
})
export class AdminLayoutComponent {
  protected readonly auth = inject(AuthorizationService);
  private readonly staffCounters = inject(StaffCountersService);
  protected readonly navItems = ADMIN_NAV;
  /** Barre du bas (mobile) : accès essentiels + bouton « Menu » qui ouvre tout le menu. */
  protected readonly bottomNav: readonly { label: string; route: string; icon: IconName; cta: boolean; badge?: keyof StaffCounters }[] = [
    { label: 'Accueil', route: '/admin', icon: 'chart', cta: false },
    { label: 'Utilisateurs', route: '/admin/users', icon: 'users', cta: false },
    { label: 'Vérifs', route: '/admin/verifications', icon: 'shield', cta: true, badge: 'pendingVerifications' },
    { label: 'Signalements', route: '/admin/reports', icon: 'flag', cta: false, badge: 'openReports' },
  ];
  protected readonly sidebarOpen = signal(false);
  protected readonly me = inject(CurrentUserService).user;
  protected readonly initials = computed(() => initials(this.auth.fullName()));
  protected readonly roleLabel = computed(() => primaryRoleLabel(this.auth.roles()));

  constructor() {
    this.staffCounters.watch(inject(DestroyRef));
  }

  /** Nombre d'éléments à traiter pour une entrée de menu (null/0 : pas de pastille). */
  protected badgeFor(item: { label: string; badge?: keyof StaffCounters }): number | null {
    const value = item.badge ? this.staffCounters.counters()[item.badge] : null;
    return value && value > 0 ? value : null;
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  protected logout(): void {
    void this.auth.logout();
  }
}
