import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import Keycloak from 'keycloak-js';
import { catchError, throwError } from 'rxjs';

import { ErrorHandlerService } from '../services/error-handler.service';
import { ToastService } from '../services/toast.service';
import { SKIP_ERROR_TOAST } from './http-context.tokens';

/**
 * Stratégie globale d'erreurs (§24/§65) : traduit chaque HttpErrorResponse en message
 * compréhensible via ErrorHandlerService, puis l'affiche en toast — sauf si l'appelant a
 * explicitement demandé de gérer l'erreur lui-même (skipErrorToast(), ex: 409 sur une
 * réservation qui affiche son propre message contextuel, voir §30).
 *
 * Cas 401 particulier : Keycloak gère déjà le refresh automatique (withAutoRefreshToken,
 * voir keycloak.config.ts) — un 401 qui arrive malgré tout signifie que la session n'est
 * plus valable (ex: compte suspendu synchronisé côté Keycloak). On déclenche alors un
 * login Keycloak plutôt qu'un simple toast, pour éviter que l'utilisateur reste bloqué sur
 * une page qui ne fonctionnera plus (§75, évite aussi les boucles : login() redirige au lieu
 * de recharger la page courante en boucle).
 */
/** Évite d'empiler le même message d'erreur (ex. plusieurs requêtes en échec en même temps). */
let lastToast = { message: '', at: 0 };
const TOAST_DEDUP_MS = 8_000;

/** Garde-fou : au plus une redirection de reconnexion par minute (sinon boucle si le backend rejette le jeton). */
const LOGIN_REDIRECT_KEY = 'allo-dakar:last-login-redirect';
const LOGIN_REDIRECT_MIN_INTERVAL_MS = 60_000;

function mayRedirectToLogin(): boolean {
  try {
    const last = Number(sessionStorage.getItem(LOGIN_REDIRECT_KEY) ?? 0);
    if (Date.now() - last < LOGIN_REDIRECT_MIN_INTERVAL_MS) return false;
    sessionStorage.setItem(LOGIN_REDIRECT_KEY, String(Date.now()));
  } catch {
    // stockage indisponible : on autorise la redirection
  }
  return true;
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const errorHandler = inject(ErrorHandlerService);
  const toast = inject(ToastService);
  const keycloak = inject(Keycloak);

  return next(req).pipe(
    catchError((error: unknown) => {
      // Requêtes de fond (compteurs, tarifs, photos…) : l'appelant gère l'échec, rien ne s'affiche.
      if (error instanceof HttpErrorResponse && !req.context.get(SKIP_ERROR_TOAST)) {
        if (error.status === 401 && keycloak.authenticated && mayRedirectToLogin()) {
          void keycloak.login({ redirectUri: window.location.href });
        } else {
          const message = errorHandler.resolveMessage(error);
          const now = Date.now();
          if (message !== lastToast.message || now - lastToast.at > TOAST_DEDUP_MS) {
            lastToast = { message, at: now };
            toast.error(message);
          }
        }
      }
      return throwError(() => error);
    }),
  );
};
