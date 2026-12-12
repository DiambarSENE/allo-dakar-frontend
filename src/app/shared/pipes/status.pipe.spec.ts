import { StatusBadgePipe, StatusLabelPipe, StatusTonePipe } from './status.pipe';

describe('status pipes', () => {
  const label = new StatusLabelPipe();
  const badge = new StatusBadgePipe();
  const tone = new StatusTonePipe();

  it('traduit les statuts connus et garde les inconnus tels quels', () => {
    expect(label.transform('CONFIRMED')).toBe('Confirmée');
    expect(label.transform('SUSPENDED')).toBe('Suspendu');
    expect(label.transform('SOMETHING_NEW')).toBe('SOMETHING_NEW');
    expect(label.transform(null)).toBe('—');
  });

  it('associe une couleur cohérente à chaque statut', () => {
    expect(badge.transform('COMPLETED')).toBe('badge badge--success');
    expect(badge.transform('PENDING')).toBe('badge badge--warning');
    expect(badge.transform('CANCELLED')).toBe('badge badge--danger');
    expect(badge.transform('IN_PROGRESS')).toBe('badge badge--info');
    expect(badge.transform('UNKNOWN')).toBe('badge badge--muted');
  });

  it('expose la teinte pour colorer les cartes', () => {
    expect(tone.transform('RESOLVED')).toBe('success');
    expect(tone.transform('REJECTED')).toBe('danger');
    expect(tone.transform(undefined)).toBe('muted');
  });
});
