// Node ≥ 25 déclare son propre localStorage expérimental, undefined sans l'option --localstorage-file.
// Il masque celui de jsdom dans les tests : on remet le stockage de jsdom (exposé par Vitest).
declare const jsdom: { window: Window } | undefined;

for (const name of ['localStorage', 'sessionStorage'] as const) {
  const storage = typeof jsdom === 'undefined' ? undefined : jsdom.window[name];
  if (!globalThis[name] && storage) {
    Object.defineProperty(globalThis, name, { value: storage, configurable: true, writable: true });
  }
}
