import { canonicalCity, findCities, normalizeCity } from './cities';

describe('villes : recherche sans accents', () => {
  it('ignore accents et majuscules', () => {
    expect(normalizeCity('Kébémer')).toBe('kebemer');
    expect(normalizeCity('  THIÈS ')).toBe('thies');
  });

  it('propose Kébémer quand on tape kebemer', () => {
    expect(findCities('kebemer')).toEqual(['Kébémer']);
    expect(findCities('KEBE')).toContain('Kébémer');
  });

  it('met en tête les villes qui commencent par la saisie', () => {
    const result = findCities('thi');
    expect(result[0]).toBe('Thiès');
  });

  it('ne propose rien pour une saisie vide', () => {
    expect(findCities('   ')).toEqual([]);
  });

  it("rétablit l'orthographe officielle", () => {
    expect(canonicalCity('kebemer')).toBe('Kébémer');
    expect(canonicalCity('saint-louis')).toBe('Saint-Louis');
    expect(canonicalCity('Ville inconnue')).toBe('Ville inconnue');
  });
});
