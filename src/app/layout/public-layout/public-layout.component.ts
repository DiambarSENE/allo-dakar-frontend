import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { SUPPORT_CONTACT, SUPPORT_MAIL_LINK, SUPPORT_TEL_LINK } from '../../shared/constants/support-contact';
import { LiveDotComponent } from '../../shared/components/live-dot/live-dot.component';
import { BackButtonComponent } from '../../shared/components/back-button/back-button.component';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthorizationService } from '../../core/auth/authorization.service';
import { CurrentUserService } from '../../core/services/current-user.service';
import { SupportWidgetComponent } from '../../shared/components/support-widget/support-widget.component';

/**
 * Enveloppe les pages publiques (accueil, recherche, détail trajet) et sert aussi de coquille
 * pour les utilisateurs connectés qui naviguent sur ces mêmes pages — le header s'adapte à
 * l'état d'authentification via AuthorizationService (§56).
 */
@Component({
  selector: 'app-public-layout',
  imports: [LiveDotComponent, BackButtonComponent, RouterOutlet, RouterLink, RouterLinkActive, SupportWidgetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.scss',
})
export class PublicLayoutComponent {
  protected readonly support = { contact: SUPPORT_CONTACT, tel: SUPPORT_TEL_LINK, mail: SUPPORT_MAIL_LINK };
  protected readonly auth = inject(AuthorizationService);
  /** Charge le profil des visiteurs connectés ; c'est ce chargement qui déclare l'appareil au backend (voir DeviceService). */
  protected readonly me = inject(CurrentUserService).user;
  protected readonly menuOpen = signal(false);
  protected readonly currentYear = new Date().getFullYear();

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected login(): void {
    void this.auth.login();
  }

  protected register(): void {
    void this.auth.register();
  }

  protected logout(): void {
    void this.auth.logout();
  }
}
