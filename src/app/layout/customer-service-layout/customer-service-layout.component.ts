import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { CurrentUserService } from '../../core/services/current-user.service';
import { BackButtonComponent } from '../../shared/components/back-button/back-button.component';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthorizationService } from '../../core/auth/authorization.service';
import { StaffCounters, StaffCountersService } from '../../core/services/staff-counters.service';
import { IconComponent, IconName } from '../../shared/components/icon/icon.component';
import { initials, primaryRoleLabel } from '../../shared/utils/user-display';

const CS_NAV = [
  { label: 'Tableau de bord', route: '/customer-service', icon: 'chart' },
  { label: 'Utilisateurs', route: '/customer-service/users', icon: 'users' },
  { label: 'Réservations', route: '/customer-service/bookings', icon: 'ticket' },
  { label: 'Trajets', route: '/customer-service/trips', icon: 'route' },
  { label: 'Litiges', route: '/customer-service/disputes', icon: 'scale', badge: 'openDisputes' },
  { label: 'Remboursements', route: '/customer-service/refunds', icon: 'wallet', badge: 'refundsDue' },
  { label: 'Messages utilisateurs', route: '/customer-service/support', icon: 'message', badge: 'supportAwaitingReply' },
] as const satisfies readonly { label: string; route: string; icon: IconName; badge?: keyof StaffCounters }[];

/** §56 : enveloppe /customer-service/** (protégé par customerServiceGuard dans app.routes.ts). */
@Component({
  selector: 'app-customer-service-layout',
  imports: [AvatarComponent, BackButtonComponent, RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './customer-service-layout.component.html',
  styleUrl: './customer-service-layout.component.scss',
})
export class CustomerServiceLayoutComponent {
  protected readonly auth = inject(AuthorizationService);
  private readonly staffCounters = inject(StaffCountersService);
  protected readonly navItems = CS_NAV;
  /** Barre du bas (mobile) : accès essentiels + bouton « Menu » qui ouvre tout le menu. */
  protected readonly bottomNav: readonly { label: string; route: string; icon: IconName; cta: boolean; badge?: keyof StaffCounters }[] = [
    { label: 'Accueil', route: '/customer-service', icon: 'chart', cta: false },
    { label: 'Réservations', route: '/customer-service/bookings', icon: 'ticket', cta: false },
    { label: 'Messages', route: '/customer-service/support', icon: 'message', cta: true, badge: 'supportAwaitingReply' },
    { label: 'Litiges', route: '/customer-service/disputes', icon: 'scale', cta: false, badge: 'openDisputes' },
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
