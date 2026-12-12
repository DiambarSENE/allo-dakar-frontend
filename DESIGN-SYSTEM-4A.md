# Phase 4a — palette Sénégal (web)

Palette alignée sur le mobile (`widgets/ui.dart`) et le thème Keycloak : vert `#00853f` (primaire), vert foncé `#006b33`, or `#e0a100` / `#fdef42` (accent), rouge `#d62828` (danger), sable `#faf7f0` (fond), texte `#1b2a22`, muet `#5b6b62`, bordure `#e8e2d4`.

- `styles/_tokens.scss` : nouvelles valeurs + jetons ajoutés (`primary-bright`, `primary-light`, `primary-tint`, `secondary-dark`, `accent*`), tous exposés en variables CSS.
- Valeurs de repli `var(--x, #hex)` supprimées (les variables sont définies globalement).
- 67 couleurs terracotta / teal remplacées par des jetons ; `rgba()` terracotta et teal passés au vert.
- Laissés volontairement : `#fff` (blanc neutre, 77 occurrences), neutres chauds, teintes de vert pâle, fonds sombres du hero, couleur de marque Orange Money (`#ff7900`), couleurs d'avatars / étoiles.
- `index.html` : `theme-color` vert.
- Contraste : blanc sur `#00853f` ≈ 4,7:1 (AA) ; à mesurer sur les autres paires.
- À revoir à l'œil : le hero de l'accueil (dégradé sombre teal conservé), les badges d'état.
