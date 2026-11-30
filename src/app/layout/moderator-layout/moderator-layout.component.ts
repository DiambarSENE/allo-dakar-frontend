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

const MODERATOR_NAV = [
  { label: 'Tableau de bord', route: '/moderator', icon: 'chart' },
  { label: 'Signalements', route: '/moderator/reports', icon: 'flag', badge: 'openReports' },
  { label: 'Avis', route: '/moderator/reviews', icon: 'star' },
] as const satisfies readonly { label: string; route: string; icon: IconName; badge?: keyof StaffCounters }[];

/** Enveloppe /moderator/** (protégé par moderatorGuard dans app.routes.ts) : modération des signalements et des avis. */
@Component({
  selector: 'app-moderator-layout',
  imports: [AvatarComponent, BackButtonComponent, RouterOutlet, RouterLink, RouterLinkActive, IconComponent, SupportWidgetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './moderator-layout.component.html',
  styleUrl: './moderator-layout.component.scss',
})
export class ModeratorLayoutComponent {
  protected readonly auth = inject(AuthorizationService);
  private readonly staffCounters = inject(StaffCountersService);
  protected readonly navItems = MODERATOR_NAV;
  /** Barre du bas (mobile) : accès essentiels + bouton « Menu » qui ouvre tout le menu. */
  protected readonly bottomNav: readonly { label: string; route: string; icon: IconName; cta: boolean; badge?: keyof StaffCounters }[] = [
    { label: 'Accueil', route: '/moderator', icon: 'chart', cta: false },
    { label: 'Signalements', route: '/moderator/reports', icon: 'flag', cta: true, badge: 'openReports' },
    { label: 'Avis', route: '/moderator/reviews', icon: 'star', cta: false },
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
