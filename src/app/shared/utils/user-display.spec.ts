import { firstName, initials, primaryRoleLabel } from './user-display';

describe('user-display', () => {
  it('construit les initiales à partir du nom complet', () => {
    expect(initials('Aminata Diop')).toBe('AD');
    expect(initials('  ousmane   ba  ')).toBe('OB');
    expect(initials('Awa')).toBe('AW');
    expect(initials('')).toBe('?');
    expect(initials(null)).toBe('?');
  });

  it('extrait le prénom', () => {
    expect(firstName('Aminata Diop')).toBe('Aminata');
    expect(firstName(undefined)).toBe('');
  });

  it('choisit le rôle le plus élevé pour l’affichage', () => {
    expect(primaryRoleLabel(['PASSENGER', 'DRIVER'])).toBe('Conducteur');
    expect(primaryRoleLabel(['PASSENGER', 'ADMIN'])).toBe('Administrateur');
    expect(primaryRoleLabel(['MODERATOR'])).toBe('Modérateur');
    expect(primaryRoleLabel([])).toBe('Membre');
  });
});
