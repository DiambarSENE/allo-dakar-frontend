# Rapport de corrections — frontend (phases 2 à 5)

**Rien de ce qui suit n'a été compilé ni exécuté** (pas de réseau dans l'environnement de travail). Contrôles faits : syntaxe TypeScript (transpilation), équilibre des accolades SCSS / HTML. Les erreurs de typage Angular, elles, ne sont pas détectées : `ng build` est la première chose à lancer.

## Fait

| Lot | Changement | Fichiers principaux |
| --- | --- | --- |
| 2 | `npm ci` dans l'image Docker | `Dockerfile` |
| 4a | Palette Sénégal, jetons, valeurs de repli retirées, 67 couleurs migrées | `styles/_tokens.scss` + 30 fichiers (voir `DESIGN-SYSTEM-4A.md`) |
| 4b | Accueil : « Prochains départs » réels (3 trajets de la recherche publique, section masquée si vide ou en erreur, sans toast) ; exemple de tarif calculé à partir de constantes et des frais de `PricingService` | `home.page.*`, `trip.service.ts` (option `silent`) |
| 4c | Constante `ACTIVE_BOOKING_STATUSES` ; commentaire de `app.routes.ts` corrigé | `trip-detail.page.ts`, `app.routes.ts` |
| 4d | **Litiges** : page « Mes litiges » (création + historique, `/disputes`), lien depuis le détail d'une réservation, entrée de menu ; résolution / rejet par l'administrateur dans la page des litiges du service client (boutons visibles pour ADMIN seulement) | `features/disputes/pages/my-disputes/*`, `cs-disputes.page.*`, `admin.service.ts`, `labels.ts`, `nav.config.ts`, `app.routes.ts` |
| 4e | Aucun changement nécessaire : un `:focus-visible` global existe déjà (`_base.scss`) et les `<img>` ont un `[alt]` lié | — |
| Tests | `labels.spec.ts` (libellés et badges de litiges) | `shared/constants/labels.spec.ts` |

Contrat utilisé pour les litiges : `POST /api/v1/disputes`, `GET /api/v1/disputes/me`, `POST /api/v1/admin/disputes/{id}/resolve|reject` (corps `{ resolution? }`), `GET /api/v1/customer-service/disputes`. Aucun champ inventé ; `CreateDisputeRequest` = `type` requis, `bookingId`, `paymentId`, `description` (max 1000).

## Non fait, volontairement

- Contenu de la FAQ et blocs « confiance » de l'accueil : textes à fournir par vous (aucune donnée fictive).
- Tableaux d'administration sur mobile et mesure des contrastes : demandent un rendu réel.
- Migration des libellés de statuts locaux (4 tables) vers `labels.ts` : risque faible mais non indispensable.
- Backend : V26 `unaccent`, profil Spring par défaut, tests d'accès par rôle.
- Création de litige liée à un paiement (`paymentId`) : le backend l'accepte, l'écran ne propose que la réservation.
