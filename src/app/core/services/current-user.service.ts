import { Injectable, inject, signal } from '@angular/core';

import { UserService } from '../../features/profile/services/user.service';
import { AuthorizationService } from '../auth/authorization.service';
import { UserResponse } from '../models/user.model';
import { DeviceService } from './device.service';

/** Utilisateur connecté (nom, photo, région…) partagé par les barres de navigation et la page « Mon profil ». */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private readonly users = inject(UserService);
  private readonly auth = inject(AuthorizationService);
  private readonly devices = inject(DeviceService);

  readonly user = signal<UserResponse | null>(null);

  constructor() {
    if (this.auth.isAuthenticated()) {
      this.users.getMeQuietly().subscribe({
        next: (me) => {
          this.user.set(me);
          // Déclare l'appareil (navigateur, système, langue) au backend : table user_devices.
          this.devices.registerIfNeeded(me.id);
        },
        error: () => undefined,
      });
    }
  }

  set(user: UserResponse): void {
    this.user.set(user);
  }
}
