import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { CurrentUserService } from '../../core/services/current-user.service';
import { LiveDotComponent } from '../../shared/components/live-dot/live-dot.component';
import { BackButtonComponent } from '../../shared/components/back-button/back-button.component';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthorizationService } from '../../core/auth/authorization.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { initials, primaryRoleLabel } from '../../shared/utils/user-display';
import { SupportWidgetComponent } from '../../shared/components/support-widget/support-widget.component';
import { APP_BOTTOM_NAV, AUTHENTICATED_NAV, BECOME_DRIVER_ROUTE, BottomNavItem } from '../../shared/constants/nav.config';

/**
 * Enveloppe /dashboard, /passenger/**, /driver/**, /profile, /notifications, /reports (§56).
 * Le menu est généré depuis AUTHENTICATED_NAV, filtré par rôle — aucune vérification de rôle
 * dispersée dans ce composant (§15/§88). Le toast global est déjà rendu une seule fois dans
 * app.html (racine) — ne pas le dupliquer ici.
 */
@Component({
  selector: 'app-authenticated-layout',
  imports: [AvatarComponent, LiveDotComponent, BackButtonComponent, RouterOutlet, RouterLink, RouterLinkActive, SupportWidgetComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './authenticated-layout.component.html',
  styleUrl: './authenticated-layout.component.scss',
})
export class AuthenticatedLayoutComponent {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthorizationService);
  protected readonly sidebarOpen = signal(false);
  protected readonly me = inject(CurrentUserService).user;
  protected readonly initials = computed(() => initials(this.auth.fullName()));
  protected readonly roleLabel = computed(() => primaryRoleLabel(this.auth.roles()));

  constructor() {
    // Comme dans l'application mobile : un compte connecté sans numéro de téléphone doit en
    // renseigner un avant de continuer (la page « Mon profil » affiche alors un rappel).
    effect(() => {
      const user = this.me();
      if (user && !user.phone?.trim() && !this.router.url.startsWith('/profile')) {
        void this.router.navigate(['/profile'], { queryParams: { phone: 'required' }, replaceUrl: true });
      }
    });
  }

  protected readonly navItems = computed(() =>
    AUTHENTICATED_NAV.filter(
      (item) => (!item.roles || this.auth.hasAnyRole(item.roles)) && (!item.excludeRoles || !this.auth.hasAnyRole(item.excludeRoles)),
    ),
  );

  /** Menu groupé : un intitulé (« Voyager », « Conduire »…) à chaque changement de section. */
  protected readonly navGroups = computed(() => {
    const groups: { section: string | null; items: typeof AUTHENTICATED_NAV[number][] }[] = [];
    for (const item of this.navItems()) {
      const section = item.section ?? null;
      const last = groups[groups.length - 1];
      if (last && last.section === section) last.items.push(item);
      else groups.push({ section, items: [item] });
    }
    return groups;
  });

  /** Barre du bas (mobile), identique à l'app ; « Annoncer » mène à « Devenir conducteur » tant que le compte n'est pas conducteur. */
  protected readonly bottomNav = computed<readonly BottomNavItem[]>(() => {
    if (!this.auth.isDriver() && !this.auth.isPassenger()) return [];
    return APP_BOTTOM_NAV.map((item) => (item.cta && !this.auth.isDriver() ? { ...item, route: BECOME_DRIVER_ROUTE } : item));
  });

  /** Les entrées « Mon espace » sont des préfixes d'autres routes : on exige la correspondance exacte. */
  protected isExact(route: string): boolean {
    return route === '/dashboard' || route === '/passenger' || route === '/driver' || route === '/admin' || route === '/customer-service' || route === '/moderator';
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
