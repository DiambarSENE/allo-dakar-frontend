import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { environment } from '../../../environments/environment';
import { skipErrorToast } from '../interceptors/http-context.tokens';

/** Corps de POST /users/me/devices (voir RegisterDeviceRequest côté backend). */
export interface RegisterDeviceRequest {
  installId: string;
  platform: 'WEB';
  brand: string | null;
  model: string | null;
  osVersion: string | null;
  appVersion: string | null;
  locale: string | null;
}

const INSTALL_ID_KEY = 'andetukki:install-id';
const REGISTERED_KEY = 'andetukki:device-registered';

/**
 * Envoie au backend les informations techniques de l'appareil (navigateur, système, langue) une
 * fois par session de navigation, pour qu'un administrateur puisse retrouver un compte à partir
 * d'un appareil (table user_devices). L'adresse IP est lue côté serveur ; aucun identifiant
 * publicitaire ni donnée personnelle n'est collecté. Un échec est silencieux : il ne doit jamais
 * gêner l'utilisateur. Voir DONNEES-APPAREIL.md côté backend.
 */
@Injectable({ providedIn: 'root' })
export class DeviceService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/users/me/devices`;

  /** À appeler une fois l'utilisateur connecté ; sans effet si cet appareil est déjà déclaré dans cette session. */
  registerIfNeeded(userId: string): void {
    if (readSession(REGISTERED_KEY) === userId) return;
    this.http.post(this.url, this.describe(), { context: skipErrorToast() }).subscribe({
      next: () => writeSession(REGISTERED_KEY, userId),
      error: () => undefined,
    });
  }

  /** Identifiant propre à cette installation du site dans ce navigateur (UUID aléatoire, conservé localement). */
  private installId(): string {
    const existing = readLocal(INSTALL_ID_KEY);
    if (existing && /^[A-Za-z0-9-]{8,64}$/.test(existing)) return existing;
    const created = newId();
    writeLocal(INSTALL_ID_KEY, created);
    return created;
  }

  private describe(): RegisterDeviceRequest {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const os = detectOs(ua);
    const browser = detectBrowser(ua);
    return {
      installId: this.installId(),
      platform: 'WEB',
      brand: cut(os.name, 80),
      model: cut(browser ? `${browser.name} ${browser.major}`.trim() : null, 120),
      osVersion: cut(os.version, 60),
      appVersion: null,
      locale: cut(typeof navigator !== 'undefined' ? navigator.language : null, 20),
    };
  }
}

function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  // Repli pour les très anciens navigateurs : 32 caractères hexadécimaux aléatoires.
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function cut(value: string | null | undefined, max: number): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function detectOs(ua: string): { name: string | null; version: string | null } {
  let m: RegExpMatchArray | null;
  if ((m = ua.match(/Android ([\d.]+)/))) return { name: 'Android', version: m[1] };
  if ((m = ua.match(/(?:iPhone|iPad|iPod).*? OS ([\d_]+)/))) return { name: 'iOS', version: m[1].replace(/_/g, '.') };
  if ((m = ua.match(/Windows NT ([\d.]+)/))) return { name: 'Windows', version: m[1] === '10.0' ? '10/11' : m[1] };
  if ((m = ua.match(/Mac OS X ([\d_.]+)/))) return { name: 'macOS', version: m[1].replace(/_/g, '.') };
  if (/CrOS/.test(ua)) return { name: 'ChromeOS', version: null };
  if (/Linux/.test(ua)) return { name: 'Linux', version: null };
  return { name: null, version: null };
}

function detectBrowser(ua: string): { name: string; major: string } | null {
  const rules: [RegExp, string][] = [
    [/Edg(?:e|A|iOS)?\/(\d+)/, 'Edge'],
    [/OPR\/(\d+)/, 'Opera'],
    [/SamsungBrowser\/(\d+)/, 'Samsung Internet'],
    [/(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'],
    [/(?:Chrome|CriOS)\/(\d+)/, 'Chrome'],
    [/Version\/(\d+).*Safari/, 'Safari'],
  ];
  for (const [regex, name] of rules) {
    const m = ua.match(regex);
    if (m) return { name, major: m[1] };
  }
  return null;
}

function readLocal(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writeLocal(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* stockage indisponible : on ne retient rien */ }
}
function readSession(key: string): string | null {
  try { return sessionStorage.getItem(key); } catch { return null; }
}
function writeSession(key: string, value: string): void {
  try { sessionStorage.setItem(key, value); } catch { /* idem */ }
}
