import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { TripAvailabilityService } from '../../../core/services/trip-availability.service';

/** Voyant vert clignotant : visible seulement quand au moins un trajet est disponible. */
@Component({
  selector: 'app-live-dot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.display]': "availability.count() > 0 ? 'inline-flex' : 'none'" },
  template: `
    <span class="live" role="status" [attr.title]="availability.count() + ' trajet(s) disponible(s)'">
      <span class="live__ring"></span>
      <span class="live__core"></span>
      <span class="live__text">{{ availability.count() }} trajet(s) disponible(s)</span>
    </span>
    @if (withLabel()) {
      <span class="live-label">{{ availability.count() }} trajet{{ availability.count() > 1 ? 's' : '' }} disponible{{ availability.count() > 1 ? 's' : '' }}</span>
    }
  `,
  styles: [`
    :host { align-items: center; gap: 0.4rem; }
    .live-label { font-size: 0.72rem; font-weight: 700; color: #15803d; background: #dcfce7; border-radius: 999px; padding: 1px 8px; white-space: nowrap; }
    @media (max-width: 1180px) { .live-label { display: none; } }
    .live { position: relative; display: inline-block; width: 10px; height: 10px; }
    .live__core, .live__ring { position: absolute; inset: 0; border-radius: 50%; background: #22c55e; }
    .live__core { animation: live-blink 1.2s ease-in-out infinite; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.85); }
    .live__ring { animation: live-ring 1.6s ease-out infinite; opacity: 0.6; }
    .live__text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    @keyframes live-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
    @keyframes live-ring { from { transform: scale(1); opacity: 0.6; } to { transform: scale(2.8); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .live__core, .live__ring { animation: none; } .live__ring { display: none; } }
  `],
})
export class LiveDotComponent {
  /** Affiche aussi « N trajets disponibles » (masqué sur écrans étroits, le voyant seul reste). */
  readonly withLabel = input(false);
  protected readonly availability = inject(TripAvailabilityService);
}
