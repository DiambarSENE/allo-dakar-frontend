import {
  DISPUTE_STATUS_LABELS,
  DISPUTE_TYPES,
  DISPUTE_TYPE_LABELS,
  disputeStatusBadgeClass,
} from './labels';

describe('libellés de litiges', () => {
  it('fournit un libellé pour chaque type de litige', () => {
    for (const type of DISPUTE_TYPES) {
      expect(DISPUTE_TYPE_LABELS[type]).toBeTruthy();
    }
    expect(Object.keys(DISPUTE_TYPE_LABELS).sort()).toEqual([...DISPUTE_TYPES].sort());
  });

  it('couvre les 5 statuts du backend', () => {
    expect(Object.keys(DISPUTE_STATUS_LABELS).sort()).toEqual(
      ['CLOSED', 'OPEN', 'REJECTED', 'RESOLVED', 'UNDER_REVIEW'],
    );
  });

  it('associe une classe de badge à chaque statut', () => {
    expect(disputeStatusBadgeClass('RESOLVED')).toBe('badge--success');
    expect(disputeStatusBadgeClass('OPEN')).toBe('badge--warning');
    expect(disputeStatusBadgeClass('UNDER_REVIEW')).toBe('badge--warning');
    expect(disputeStatusBadgeClass('REJECTED')).toBe('badge--danger');
    expect(disputeStatusBadgeClass('CLOSED')).toBe('badge--muted');
  });
});
