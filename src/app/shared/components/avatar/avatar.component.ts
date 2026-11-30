import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';

import { AuthorizationService } from '../../../core/auth/authorization.service';
import { PhotoService } from '../../../core/services/photo.service';
import { initials } from '../../utils/user-display';

/**
 * Photo de profil à côté d'un nom ; initiales si pas de photo, si on n'est pas connecté
 * (les photos sont réservées aux utilisateurs connectés) ou si le chargement échoue.
 */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.width.px]': 'size()', '[style.height.px]': 'size()', '[style.fontSize.px]': 'size() * 0.38', class: 'avatar-host' },
  template: `
    @if (src(); as url) {
      <img class="avatar-img" [src]="url" [alt]="name()" (error)="src.set(null)" />
    } @else {
      <span class="avatar-fallback" aria-hidden="true">{{ letters() }}</span>
    }
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; border-radius: 50%; overflow: hidden; }
    .avatar-img { width: 100%; height: 100%; object-fit: cover; }
    .avatar-fallback { display: grid; place-items: center; width: 100%; height: 100%; font-weight: 700; letter-spacing: .02em;
      color: var(--color-secondary-dark, #0a4f44); background: #d8efe9; }
  `],
})
export class AvatarComponent {
  private readonly photos = inject(PhotoService);
  private readonly auth = inject(AuthorizationService);

  readonly userId = input<string | null | undefined>(null);
  readonly name = input<string | null | undefined>('');
  /** Version de la photo (photoVersion de l'API) ; null/absent = pas de photo. */
  readonly version = input<number | null | undefined>(null);
  readonly size = input(40);

  protected readonly src = signal<string | null>(null);
  protected readonly letters = computed(() => initials(this.name()));

  constructor() {
    effect((onCleanup) => {
      const id = this.userId();
      const version = this.version();
      if (!id || !version || !this.auth.isAuthenticated()) {
        this.src.set(null);
        return;
      }
      const sub = this.photos.url(id, version).subscribe((url) => this.src.set(url));
      onCleanup(() => sub.unsubscribe());
    });
  }
}
