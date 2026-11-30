import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { chronological, SupportMessage, SupportService } from '../../services/support.service';
import { ToastService } from '../../../../core/services/toast.service';

@Component({
  selector: 'app-support-chat',
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './support-chat.page.html',
})
export class SupportChatPage {
  private readonly service = inject(SupportService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = new FormBuilder();
  protected readonly staffMode = this.route.snapshot.data['staffMode'] === true;
  protected readonly messages = signal<SupportMessage[]>([]);
  /** Clé de conversation : userId, ou "tel:<numéro>" pour un visiteur non connecté (lecture seule). */
  protected readonly selectedUser = signal('');
  protected readonly submitting = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    message: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  constructor() { this.load(); }

  protected load(): void {
    (this.staffMode ? this.service.all() : this.service.mine()).subscribe({
      next: items => {
        this.messages.set(items);
        if (this.staffMode && items.length && !this.selectedUser()) this.selectedUser.set(this.keyOf(items[0]));
      },
    });
  }

  protected chooseUser(key: string): void { this.selectedUser.set(key); }

  protected keyOf(m: SupportMessage): string {
    return m.userId ?? `tel:${m.phoneNumber ?? m.id}`;
  }

  /** Une conversation par utilisateur / visiteur, la plus récente d'abord. */
  protected conversations(): SupportMessage[] {
    const seen = new Set<string>();
    return this.messages().filter(m => { const k = this.keyOf(m); return seen.has(k) ? false : (seen.add(k), true); });
  }

  protected selectedIsGuest(): boolean { return this.selectedUser().startsWith('tel:'); }

  /** Numéro du visiteur sélectionné (clé « tel:<numéro> »). */
  protected selectedGuestPhone(): string | null {
    return this.selectedIsGuest() ? this.messages().find(m => this.keyOf(m) === this.selectedUser())?.phoneNumber ?? null : null;
  }

  /** Vrai quand tous les messages de ce visiteur ont été traités (rappelé). */
  protected isGuestHandled(key: string): boolean {
    const own = this.messages().filter(m => !m.userId && !m.fromStaff && this.keyOf(m) === key);
    return own.length > 0 && own.every(m => m.handled);
  }

  protected markHandled(): void {
    const key = this.selectedUser();
    const phone = this.messages().find(m => this.keyOf(m) === key)?.phoneNumber;
    if (!phone) return;
    this.service.markGuestHandled(phone).subscribe({
      next: () => {
        this.messages.update(list => list.map(m => (this.keyOf(m) === key ? { ...m, handled: true } : m)));
        this.toast.success('Visiteur marqué comme rappelé.');
      },
    });
  }

  protected submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting.set(true);
    const value = this.form.getRawValue();
    const request = { message: value.message.trim() };
    const guestPhone = this.selectedGuestPhone();
    const action = this.staffMode
      ? (this.selectedIsGuest()
          ? (guestPhone ? this.service.replyToGuest(guestPhone, request.message) : null)
          : (this.selectedUser() ? this.service.reply(this.selectedUser(), request) : null))
      : this.service.send(request);
    if (!action) {
      this.submitting.set(false);
      this.toast.error('Sélectionnez une conversation.');
      return;
    }
    action.subscribe({
      next: sent => {
        this.submitting.set(false);
        this.messages.update(items => {
          const next = this.staffMode ? [sent, ...items] : [...items, sent];
          // Une réponse SMS clôt aussi les messages du visiteur.
          return sent.fromStaff && !sent.userId
            ? next.map(m => (this.keyOf(m) === this.keyOf(sent) ? { ...m, handled: true } : m))
            : next;
        });
        this.form.controls.message.setValue('');
        this.toast.success(this.staffMode ? (sent.userId ? 'Réponse envoyée.' : 'Réponse envoyée par SMS.') : 'Message envoyé au service client.');
      },
      error: () => this.submitting.set(false),
    });
  }

  protected thread(): SupportMessage[] {
    return this.staffMode
      ? chronological(this.messages().filter(m => this.keyOf(m) === this.selectedUser()))
      : chronological(this.messages());
  }
}
