/** Villes proposées en suggestion (datalist) dans les champs « départ » / « destination ». */
// export const SENEGAL_CITIES: readonly string[] = [
//   'Dakar', 'Pikine', 'Guédiawaye', 'Rufisque', 'Thiès', 'Mbour', 'Saly', 'Joal-Fadiouth', 'Kaolack', 'Touba',
//   'Diourbel', 'Mbacké', 'Saint-Louis', 'Louga', 'Richard-Toll', 'Fatick', 'Kolda', 'Ziguinchor', 'Cap Skirring',
//   'Tambacounda', 'Kédougou', 'Matam', 'Podor', 'Bignona', 'Sédhiou', 'Kaffrine', 'Linguère', 'Tivaouane',
// ];


export const SENEGAL_CITIES: readonly string[] = [
  // Région de Dakar
  'Dakar',
  'Guédiawaye',
  'Pikine',
  'Rufisque',
  'Keur Massar',

  // Région de Diourbel
  'Diourbel',
  'Bambey',
  'Mbacké',

  // Région de Fatick
  'Fatick',
  'Foundiougne',
  'Gossas',

  // Région de Kaffrine
  'Kaffrine',
  'Birkelane',
  'Koungheul',
  'Malem Hodar',

  // Région de Kaolack
  'Kaolack',
  'Guinguinéo',
  'Nioro du Rip',

  // Région de Kédougou
  'Kédougou',
  'Salémata',
  'Saraya',

  // Région de Kolda
  'Kolda',
  'Vélingara',
  'Médina Yoro Foulah',

  // Région de Louga
  'Louga',
  'Linguère',
  'Kébémer',

  // Région de Matam
  'Matam',
  'Kanel',
  'Ranérou',

  // Région de Saint-Louis
  'Saint-Louis',
  'Dagana',
  'Podor',

  // Région de Sédhiou
  'Sédhiou',
  'Bounkiling',
  'Goudomp',

  // Région de Tambacounda
  'Tambacounda',
  'Bakel',
  'Goudiry',
  'Koumpentoum',

  // Région de Thiès
  'Thiès',
  'Mbour',
  'Tivaouane',

  // Région de Ziguinchor
  'Ziguinchor',
  'Bignona',
  'Oussouye',
];


/** Forme de comparaison : sans accents, en minuscules (« Kébémer » → « kebemer »). */
export function normalizeCity(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/**
 * Villes qui contiennent la saisie, sans tenir compte des accents ni des majuscules
 * (« kebemer » trouve « Kébémer »). Celles qui commencent par la saisie viennent d'abord.
 */
export function findCities(query: string, limit = 8): string[] {
  const q = normalizeCity(query);
  if (!q) return [];
  const starts: string[] = [];
  const contains: string[] = [];
  for (const city of SENEGAL_CITIES) {
    const n = normalizeCity(city);
    if (n.startsWith(q)) starts.push(city);
    else if (n.includes(q)) contains.push(city);
  }
  return [...starts, ...contains].slice(0, limit);
}

/** Orthographe officielle d'une ville saisie sans accents (« kebemer » → « Kébémer ») ; sinon la saisie telle quelle. */
export function canonicalCity(value: string): string {
  const q = normalizeCity(value);
  return SENEGAL_CITIES.find((city) => normalizeCity(city) === q) ?? value;
}
