import { Routes } from '@angular/router';

import { authGuard, adminGuard, customerServiceGuard, driverGuard, moderatorGuard, passengerGuard } from './core/guards/auth.guard';

/**
 * §55/§56 : toutes les routes "produit" vivent sous PublicLayoutComponent (header adaptatif +
 * footer) — y compris celles qui nécessitent une connexion (réservation, détail réservation),
 * puisqu'elles restent des pages de navigation classique, pas un dashboard applicatif séparé.
 * Les espaces connectés (passager, conducteur, admin, service client, modération) sont des
 * groupes de routes plus bas, chacun protégé par son guard de rôle. Ne pas ajouter de route
 * pointant vers un composant inexistant (§117).
 *
 * Chaque feature est chargée en lazy loading (loadComponent) — aucun NgModule (§2).
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/public-layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./features/home/pages/home/home.page').then((m) => m.HomePage),
        title: 'AndeTukki — Covoiturage au Sénégal',
      },
      {
        path: 'trips',
        loadComponent: () =>
          import('./features/trips/pages/trip-search/trip-search.page').then((m) => m.TripSearchPage),
        title: 'Rechercher un trajet — AndeTukki',
      },
      {
        path: 'devenir-conducteur',
        loadComponent: () =>
          import('./features/info/pages/info-page/info.page').then((m) => m.InfoPage),
        data: { pageKey: 'driver' },
        title: 'Devenir conducteur — AndeTukki',
      },
      {
        path: 'devenir-passager',
        loadComponent: () =>
          import('./features/info/pages/info-page/info.page').then((m) => m.InfoPage),
        data: { pageKey: 'passenger' },
        title: 'Devenir passager — AndeTukki',
      },
      {
        path: 'faq',
        loadComponent: () =>
          import('./features/info/pages/info-page/info.page').then((m) => m.InfoPage),
        data: { pageKey: 'faq' },
        title: 'Questions fréquentes — AndeTukki',
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./features/info/pages/info-page/info.page').then((m) => m.InfoPage),
        data: { pageKey: 'contact' },
        title: 'Contact — AndeTukki',
      },
      {
        path: 'conditions-utilisation',
        loadComponent: () =>
          import('./features/info/pages/info-page/info.page').then((m) => m.InfoPage),
        data: { pageKey: 'terms' },
        title: 'Conditions d’utilisation — AndeTukki',
      },
      {
        path: 'application-mobile',
        loadComponent: () =>
          import('./features/info/pages/info-page/info.page').then((m) => m.InfoPage),
        data: { pageKey: 'mobile' },
        title: 'Application mobile — AndeTukki',
      },
      {
        path: 'trips/:id',
        loadComponent: () =>
          import('./features/trips/pages/trip-detail/trip-detail.page').then((m) => m.TripDetailPage),
        title: 'Détail du trajet — AndeTukki',
      },
      {
        path: 'booking-confirmation/:id',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/bookings/pages/booking-confirmation/booking-confirmation.page').then(
            (m) => m.BookingConfirmationPage,
          ),
        title: 'Réservation confirmée — AndeTukki',
      },
      {
        path: 'bookings/:id',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/bookings/pages/booking-detail/booking-detail.page').then(
            (m) => m.BookingDetailPage,
          ),
        title: 'Ma réservation — AndeTukki',
      },
      {
        path: 'access-denied',
        loadComponent: () =>
          import('./features/auth/pages/access-denied/access-denied.page').then((m) => m.AccessDeniedPage),
        title: 'Accès refusé — AndeTukki',
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/authenticated-layout/authenticated-layout.component').then(
        (m) => m.AuthenticatedLayoutComponent,
      ),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard/dashboard.page').then((m) => m.DashboardPage),
        title: 'Tableau de bord — AndeTukki',
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/pages/profile/profile.page').then((m) => m.ProfilePage),
        title: 'Mon profil — AndeTukki',
      },
      {
        path: 'payments',
        loadComponent: () =>
          import('./features/payments/pages/payments-list/payments-list.page').then((m) => m.PaymentsListPage),
        title: 'Mes paiements — AndeTukki',
      },
      {
        path: 'passenger',
        canActivate: [passengerGuard],
        loadComponent: () =>
          import('./features/passenger/pages/passenger-space/passenger-space.page').then(
            (m) => m.PassengerSpacePage,
          ),
        title: 'Mon espace passager — AndeTukki',
      },
      {
        path: 'passenger/bookings',
        canActivate: [passengerGuard],
        loadComponent: () =>
          import('./features/passenger/pages/bookings-list/bookings-list.page').then(
            (m) => m.PassengerBookingsListPage,
          ),
        title: 'Mes réservations — AndeTukki',
      },
      {
        path: 'driver',
        canActivate: [driverGuard],
        loadComponent: () =>
          import('./features/driver/pages/driver-space/driver-space.page').then((m) => m.DriverSpacePage),
        title: 'Mon espace conducteur — AndeTukki',
      },
      {
        path: 'driver/trips',
        canActivate: [driverGuard],
        loadComponent: () =>
          import('./features/driver/pages/trips-list/trips-list.page').then((m) => m.DriverTripsListPage),
        title: 'Mes trajets — AndeTukki',
      },
      {
        path: 'driver/bookings',
        canActivate: [driverGuard],
        loadComponent: () =>
          import('./features/driver/pages/bookings-received/bookings-received.page').then(
            (m) => m.DriverBookingsReceivedPage,
          ),
        title: 'Réservations reçues — AndeTukki',
      },
      {
        path: 'driver/trips/new',
        canActivate: [driverGuard],
        loadComponent: () => import('./features/driver/pages/trip-form/trip-form.page').then((m) => m.TripFormPage),
        title: 'Publier un trajet — AndeTukki',
      },
      {
        path: 'driver/trips/:id/edit',
        canActivate: [driverGuard],
        loadComponent: () => import('./features/driver/pages/trip-form/trip-form.page').then((m) => m.TripFormPage),
        title: 'Modifier le trajet — AndeTukki',
      },
      {
        path: 'driver/vehicles',
        canActivate: [driverGuard],
        loadComponent: () =>
          import('./features/driver/pages/vehicles/vehicles.page').then((m) => m.DriverVehiclesPage),
        title: 'Mes véhicules — AndeTukki',
      },
      {
        path: 'driver/verification',
        loadComponent: () =>
          import('./features/driver/pages/verification/verification.page').then((m) => m.DriverVerificationPage),
        title: 'Vérification conducteur — AndeTukki',
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/pages/notification-center/notification-center.page').then(
            (m) => m.NotificationCenterPage,
          ),
        title: 'Notifications — AndeTukki',
      },
      {
        path: 'reviews',
        loadComponent: () =>
          import('./features/reviews/pages/my-reviews/my-reviews.page').then((m) => m.MyReviewsPage),
        title: 'Mes avis — AndeTukki',
      },
      {
        path: 'drivers/:id',
        loadComponent: () =>
          import('./features/drivers/pages/driver-public/driver-public.page').then((m) => m.DriverPublicPage),
        title: 'Profil du conducteur — AndeTukki',
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/reports/pages/report-list/report-list.page').then((m) => m.ReportListPage),
        title: 'Mes signalements — AndeTukki',
      },
      {
        path: 'reports/new',
        loadComponent: () =>
          import('./features/reports/pages/report-form/report-form.page').then((m) => m.ReportFormPage),
        title: 'Nouveau signalement — AndeTukki',
      },
      {
        path: 'disputes',
        loadComponent: () =>
          import('./features/disputes/pages/my-disputes/my-disputes.page').then((m) => m.MyDisputesPage),
        title: 'Mes litiges — AndeTukki',
      },
      {
        path: 'support',
        loadComponent: () =>
          import('./features/support/pages/support-chat/support-chat.page').then((m) => m.SupportChatPage),
        title: 'Service client — AndeTukki',
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/admin/pages/admin-dashboard/admin-dashboard.page').then((m) => m.AdminDashboardPage),
        title: 'Administration — AndeTukki',
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/admin/pages/users-list/users-list.page').then((m) => m.AdminUsersListPage),
        title: 'Utilisateurs — Administration',
      },
      {
        path: 'verifications',
        loadComponent: () =>
          import('./features/admin/pages/verifications-list/verifications-list.page').then(
            (m) => m.AdminVerificationsListPage,
          ),
        title: 'Vérifications conducteurs — Administration',
      },
      {
        path: 'trips',
        loadComponent: () =>
          import('./features/admin/pages/trips-list/trips-list.page').then((m) => m.AdminTripsListPage),
        title: 'Trajets — Administration',
      },
      {
        path: 'bookings',
        loadComponent: () =>
          import('./features/admin/pages/bookings-list/bookings-list.page').then((m) => m.AdminBookingsListPage),
        title: 'Réservations — Administration',
      },
      {
        path: 'payments',
        loadComponent: () =>
          import('./features/admin/pages/payments-list/payments-list.page').then((m) => m.AdminPaymentsListPage),
        title: 'Paiements — Administration',
      },
      {
        path: 'refunds',
        loadComponent: () =>
          import('./features/admin/pages/refunds-list/refunds-list.page').then((m) => m.AdminRefundsListPage),
        title: 'Remboursements — Administration',
      },
      {
        path: 'vehicles',
        loadComponent: () =>
          import('./features/admin/pages/vehicles-list/vehicles-list.page').then((m) => m.AdminVehiclesListPage),
        title: 'Véhicules — Administration',
      },
      {
        path: 'reviews',
        loadComponent: () =>
          import('./features/admin/pages/reviews-list/reviews-list.page').then((m) => m.AdminReviewsListPage),
        title: 'Avis — Administration',
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/admin/pages/reports-list/reports-list.page').then((m) => m.AdminReportsListPage),
        title: 'Signalements — Administration',
      },
    ],
  },
  {
    path: 'moderator',
    canActivate: [moderatorGuard],
    loadComponent: () =>
      import('./layout/moderator-layout/moderator-layout.component').then((m) => m.ModeratorLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/moderator/pages/moderator-dashboard/moderator-dashboard.page').then(
            (m) => m.ModeratorDashboardPage,
          ),
        title: 'Modération — AndeTukki',
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/admin/pages/reports-list/reports-list.page').then((m) => m.AdminReportsListPage),
        title: 'Signalements — Modération',
      },
      {
        path: 'reviews',
        loadComponent: () =>
          import('./features/admin/pages/reviews-list/reviews-list.page').then((m) => m.AdminReviewsListPage),
        title: 'Avis — Modération',
      },
    ],
  },
  {
    path: 'customer-service',
    canActivate: [customerServiceGuard],
    loadComponent: () =>
      import('./layout/customer-service-layout/customer-service-layout.component').then(
        (m) => m.CustomerServiceLayoutComponent,
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/customer-service/pages/cs-dashboard/cs-dashboard.page').then((m) => m.CsDashboardPage),
        title: 'Service client — AndeTukki',
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/customer-service/pages/cs-users/cs-users.page').then((m) => m.CsUsersPage),
        title: 'Utilisateurs — Service client',
      },
      {
        path: 'bookings',
        loadComponent: () =>
          import('./features/customer-service/pages/cs-bookings/cs-bookings.page').then((m) => m.CsBookingsPage),
        title: 'Réservations — Service client',
      },
      {
        path: 'trips',
        loadComponent: () =>
          import('./features/customer-service/pages/cs-trips/cs-trips.page').then((m) => m.CsTripsPage),
        title: 'Trajets — Service client',
      },
      {
        path: 'disputes',
        loadComponent: () =>
          import('./features/customer-service/pages/cs-disputes/cs-disputes.page').then((m) => m.CsDisputesPage),
        title: 'Litiges — Service client',
      },
      {
        // Même page que l'admin, en lecture seule : le service client consulte, l'admin verse.
        path: 'refunds',
        loadComponent: () =>
          import('./features/admin/pages/refunds-list/refunds-list.page').then((m) => m.AdminRefundsListPage),
        data: { readOnly: true },
        title: 'Remboursements — Service client',
      },
      {
        path: 'support',
        loadComponent: () =>
          import('./features/support/pages/support-chat/support-chat.page').then((m) => m.SupportChatPage),
        data: { staffMode: true },
        title: 'Messages — Service client',
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./features/auth/pages/not-found/not-found.page').then((m) => m.NotFoundPage),
    title: 'Page introuvable — AndeTukki',
  },
];
