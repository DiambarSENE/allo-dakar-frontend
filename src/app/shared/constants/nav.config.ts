import { RoleType } from '../../core/models/enums';
import { IconName } from '../components/icon/icon.component';

export interface NavItem {
  label: string;
  route: string;
  icon: IconName;
  /** Si omis, l'item est visible par tout utilisateur authentifié, quel que soit son rôle. */
  roles?: RoleType[];
  /** L'item est masqué pour les utilisateurs ayant l'un de ces rôles (ex. « Devenir conducteur » une fois conducteur). */
  excludeRoles?: RoleType[];
  /** Intitulé de groupe affiché dans le menu latéral (les items consécutifs d'un même groupe sont regroupés). */
  section?: string;
}

/**
 * Source UNIQUE de la navigation authentifiée (§88) — ne pas dupliquer cette logique dans
 * plusieurs composants. AuthenticatedLayoutComponent filtre cette liste avec
 * AuthorizationService.hasAnyRole().
 */
export const AUTHENTICATED_NAV: readonly NavItem[] = [
  { label: 'Tableau de bord', route: '/dashboard', icon: 'home' },
  { label: 'Rechercher un trajet', route: '/trips', icon: 'search', section: 'Voyager' },
  { label: 'Mon espace passager', route: '/passenger', icon: 'user', section: 'Voyager', roles: ['PASSENGER'] },
  { label: 'Mes réservations', route: '/passenger/bookings', icon: 'ticket', section: 'Voyager', roles: ['PASSENGER'] },
  { label: 'Mes paiements', route: '/payments', icon: 'wallet', section: 'Voyager', roles: ['PASSENGER'] },
  { label: 'Devenir conducteur', route: '/driver/verification', icon: 'shield', section: 'Conduire', excludeRoles: ['DRIVER'] },
  { label: 'Espace conducteur', route: '/driver', icon: 'car', section: 'Conduire', roles: ['DRIVER'] },
  { label: 'Mes trajets', route: '/driver/trips', icon: 'route', section: 'Conduire', roles: ['DRIVER'] },
  { label: 'Réservations reçues', route: '/driver/bookings', icon: 'clipboard', section: 'Conduire', roles: ['DRIVER'] },
  { label: 'Mes véhicules', route: '/driver/vehicles', icon: 'car', section: 'Conduire', roles: ['DRIVER'] },
  { label: 'Vérification', route: '/driver/verification', icon: 'shield', section: 'Conduire', roles: ['DRIVER'] },
  { label: 'Notifications', route: '/notifications', icon: 'bell', section: 'Mon compte' },
  { label: 'Mes avis', route: '/reviews', icon: 'star', section: 'Mon compte' },
  { label: 'Mes signalements', route: '/reports', icon: 'flag', section: 'Mon compte' },
  { label: 'Mes litiges', route: '/disputes', icon: 'clipboard', section: 'Mon compte' },
  { label: 'Contacter le service client', route: '/support', icon: 'headset', section: 'Mon compte' },
  { label: 'Mon profil', route: '/profile', icon: 'user', section: 'Mon compte' },
  { label: 'Administration', route: '/admin', icon: 'key', section: 'Administration', roles: ['ADMIN'] },
  { label: 'Service client', route: '/customer-service', icon: 'headset', section: 'Administration', roles: ['CUSTOMER_SERVICE', 'ADMIN'] },
  { label: 'Modération', route: '/moderator', icon: 'shield', section: 'Administration', roles: ['MODERATOR', 'ADMIN'] },
] as const;

/**
 * Barre de navigation du bas (mobile). `cta` met l'action principale en avant (publier un trajet).
 */
export interface BottomNavItem { label: string; route: string; icon: IconName; exact?: boolean; cta?: boolean }

/**
 * Barre du bas identique à celle de l'application mobile : Accueil, Rechercher, Annoncer,
 * Réservations, Profil. « Annoncer » mène à la publication d'un trajet pour un conducteur ;
 * pour les autres comptes, AuthenticatedLayoutComponent le redirige vers « Devenir conducteur ».
 */
export const APP_BOTTOM_NAV: readonly BottomNavItem[] = [
  { label: 'Accueil', route: '/', icon: 'home', exact: true },
  { label: 'Rechercher', route: '/trips', icon: 'search' },
  { label: 'Annoncer', route: '/driver/trips/new', icon: 'plus', cta: true },
  { label: 'Réservations', route: '/passenger/bookings', icon: 'ticket' },
  { label: 'Profil', route: '/profile', icon: 'user' },
];

/** Cible de « Annoncer » pour un compte qui n'est pas (encore) conducteur. */
export const BECOME_DRIVER_ROUTE = '/driver/verification';
