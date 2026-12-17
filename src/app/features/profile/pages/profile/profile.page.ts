import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { UserService } from '../../services/user.service';
import { AvatarComponent } from '../../../../shared/components/avatar/avatar.component';
import { PhotoService } from '../../../../core/services/photo.service';
import { CurrentUserService } from '../../../../core/services/current-user.service';
import { AuthorizationService } from '../../../../core/auth/authorization.service';
import { UserResponse } from '../../../../core/models/user.model';
import { SENEGAL_REGIONS } from '../../../../shared/constants/regions';
import { SpinnerComponent } from '../../../../shared/components/spinner/spinner.component';
import { ToastService } from '../../../../core/services/toast.service';

type LoadState = 'loading' | 'success' | 'error';

/**
 * §36 : modifier prénom/nom/téléphone — l'authentification (mot de passe, email de connexion)
 * reste gérée exclusivement par Keycloak (aucun champ mot de passe ici, §76).
 */
@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, SpinnerComponent, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  private readonly toast = inject(ToastService);
  /** Vrai quand on arrive ici parce que le compte n'a pas encore de numéro de téléphone (voir AuthenticatedLayoutComponent). */
  protected readonly phoneRequired = inject(ActivatedRoute).snapshot.queryParamMap.get('phone') === 'required';
  private readonly photos = inject(PhotoService);
  private readonly current = inject(CurrentUserService);
  private readonly auth = inject(AuthorizationService);

  protected readonly regions = SENEGAL_REGIONS;
  protected readonly me = signal<UserResponse | null>(null);
  protected readonly uploading = signal(false);
  protected readonly sendingCode = signal(false);
  protected readonly codeSent = signal(false);
  protected readonly verifying = signal(false);
  protected readonly cooldown = signal(0);
  private cooldownTimer: ReturnType<typeof setInterval> | null = null;
  private readonly userService = inject(UserService);
  private readonly fb = new FormBuilder();

  protected readonly state = signal<LoadState>('loading');
  protected readonly saving = signal(false);
  protected readonly deactivating = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    // Numéro obligatoire (reçoit les SMS et le code de vérification) : 9 chiffres locaux ou format international.
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9 ().-]{9,20}$/)]],
    code: ['', [Validators.pattern(/^\d{6}$/)]],
    region: [''],
  });

  constructor() {
    this.userService.getMe().subscribe({
      next: (user) => {
        this.form.patchValue({
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone ?? '',
          region: user.region ?? '',
        });
        this.me.set(user);
        this.state.set('success');
      },
      error: () => this.state.set('error'),
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.userService.updateMe(this.payload()).subscribe({
      next: (user) => {
        this.saving.set(false);
        this.me.set(user);
        this.current.set(user);
        this.toast.success('Profil mis à jour.');
      },
      error: () => this.saving.set(false),
    });
  }

  /** Choix d'une photo : réduite à 512 px et compressée en JPEG dans le navigateur avant l'envoi. */
  protected onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.toast.error('Choisissez une image (JPG, PNG ou WebP).');
      return;
    }
    this.uploading.set(true);
    this.shrink(file, 512).then(
      (blob) =>
        this.photos.upload(blob).subscribe({
          next: (user) => {
            this.uploading.set(false);
            this.me.set(user);
            this.current.set(user);
            this.toast.success('Photo enregistrée.');
          },
          error: () => this.uploading.set(false),
        }),
      () => {
        this.uploading.set(false);
        this.toast.error('Impossible de lire cette image.');
      },
    );
  }

  protected removePhoto(): void {
    if (!confirm('Supprimer votre photo de profil ?')) return;
    this.uploading.set(true);
    this.photos.remove().subscribe({
      next: (user) => {
        this.uploading.set(false);
        this.me.set(user);
        this.current.set(user);
        this.toast.success('Photo supprimée.');
      },
      error: () => this.uploading.set(false),
    });
  }

  private shrink(file: File, max: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const ratio = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('canvas')); return; }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('blob'))), 'image/jpeg', 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
      img.src = url;
    });
  }

  /** Envoie le code SMS ; le bouton « Renvoyer » est bloqué 60 s (le serveur impose aussi ce délai). */
  protected sendCode(): void {
    if (this.form.controls.phone.invalid || this.sendingCode() || this.cooldown() > 0) return;
    this.sendingCode.set(true);
    // Un nouveau numéro doit d'abord être enregistré : le code part toujours vers le numéro du profil.
    const send = () =>
      this.userService.requestPhoneCode().subscribe({
        next: () => {
          this.sendingCode.set(false);
          this.codeSent.set(true);
          this.toast.success('Code envoyé par SMS.');
          this.startCooldown(60);
        },
        error: () => this.sendingCode.set(false),
      });
    if (this.form.controls.phone.dirty) {
      this.userService.updateMe({ phone: this.form.controls.phone.value }).subscribe({
        next: (user) => {
          this.me.set(user);
          this.current.set(user);
          this.form.controls.phone.markAsPristine();
          this.form.controls.phone.setValue(user.phone ?? '');
          send();
        },
        error: () => this.sendingCode.set(false),
      });
    } else {
      send();
    }
  }

  /**
   * « Supprimer mon compte » : le compte est seulement désactivé côté serveur (aucune donnée effacée).
   * Si des réservations ou des trajets sont en cours, le backend refuse et l'erreur s'affiche en message.
   */
  protected deleteAccount(): void {
    if (this.deactivating()) return;
    const ok = confirm(
      'Supprimer votre compte ?\n\nVous serez déconnecté et ne pourrez plus vous connecter. '
      + 'Vos données sont conservées mais ne sont plus visibles ; le service client peut réactiver votre compte sur demande.',
    );
    if (!ok) return;
    this.deactivating.set(true);
    this.userService.deactivateMe().subscribe({
      next: () => {
        this.toast.success('Votre compte a été désactivé.');
        void this.auth.logout();
      },
      error: () => this.deactivating.set(false),
    });
  }

  protected verifyCode(): void {
    const code = this.form.controls.code.value.trim();
    if (!/^\d{6}$/.test(code) || this.verifying()) return;
    this.verifying.set(true);
    this.userService.verifyPhone(code).subscribe({
      next: (user) => {
        this.verifying.set(false);
        this.me.set(user);
        this.current.set(user);
        this.codeSent.set(false);
        this.form.controls.code.reset('');
        this.toast.success('Numéro vérifié ✓');
      },
      error: () => this.verifying.set(false),
    });
  }

  private startCooldown(seconds: number): void {
    if (this.cooldownTimer) clearInterval(this.cooldownTimer);
    this.cooldown.set(seconds);
    this.cooldownTimer = setInterval(() => {
      this.cooldown.update((v) => Math.max(0, v - 1));
      if (this.cooldown() === 0 && this.cooldownTimer) {
        clearInterval(this.cooldownTimer);
        this.cooldownTimer = null;
      }
    }, 1000);
  }

  /** Données envoyées à l'API : le champ « code » (OTP) n'en fait pas partie. */
  private payload() {
    const { code: _code, ...rest } = this.form.getRawValue();
    return rest;
  }
}
