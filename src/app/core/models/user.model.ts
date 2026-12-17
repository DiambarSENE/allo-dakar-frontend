// Reflète EXACTEMENT web/dtos/user, /driver, /vehicle côté backend — voir les .java correspondants.

import { DriverVerificationStatus, VehicleStatus, VehicleType } from './enums';

export interface UserResponse {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null; // LocalDate ISO
  profilePicture: string | null;
  region: string | null;
  hasPhoto: boolean;
  /** Version de la photo (horodatage) : sert de clé de cache ; null si pas de photo. */
  photoVersion: number | null;
  status: string; // UserStatus
  emailVerified: boolean;
  phoneVerified: boolean;
  roles: string[]; // Set<String> côté backend, ex. ["PASSENGER", "DRIVER"]
}

/** PATCH partiel : tous les champs sont optionnels, seuls les non-null sont appliqués côté backend. */
export interface UpdateUserRequest {
  /** Une des 14 régions du Sénégal ; chaîne vide = effacer. */
  region?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  dateOfBirth?: string;
  profilePicture?: string;
}

/** Ensemble COMPLET des rôles souhaités (remplace les rôles actuels côté Keycloak + base). */
export interface UpdateUserRolesRequest {
  roles: string[];
}

export interface SuspendUserRequest {
  reason: string;
}

export interface DriverProfileResponse {
  id: string;
  userId: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  verificationStatus: DriverVerificationStatus;
  averageRating: number;
  totalTrips: number;
  totalReviews: number;
}

export interface UpdateDriverProfileRequest {
  licenseNumber?: string;
  licenseExpiryDate?: string;
}

export interface VehicleResponse {
  id: string;
  driverId: string;
  brand: string;
  model: string;
  registrationNumber: string;
  color: string | null;
  year: number | null;
  numberOfSeats: number;
  vehicleType: VehicleType;
  status: VehicleStatus;
}

/** Vue administrateur : fiche du véhicule + propriétaire (GET /admin/vehicles). */
export interface AdminVehicleResponse {
  id: string;
  brand: string;
  model: string;
  registrationNumber: string;
  color: string | null;
  year: number | null;
  numberOfSeats: number;
  vehicleType: VehicleType;
  status: VehicleStatus;
  ownerId: string;
  ownerName: string;
  ownerEmail: string | null;
  ownerPhone: string | null;
  createdAt: string;
}

export interface CreateVehicleRequest {
  brand: string;
  model: string;
  registrationNumber: string;
  color?: string;
  year?: number;
  numberOfSeats: number;
  vehicleType: VehicleType;
}

export interface UpdateVehicleRequest {
  brand?: string;
  model?: string;
  color?: string;
  year?: number;
  numberOfSeats?: number;
  vehicleType?: VehicleType;
  status?: VehicleStatus;
}

/** Appareil (navigateur ou application) vu pour un compte — reflète DeviceResponse côté backend (administration). */
export interface DeviceResponse {
  id: string;
  userId: string;
  installId: string;
  platform: 'ANDROID' | 'IOS' | 'WEB' | 'OTHER';
  brand: string | null;
  model: string | null;
  osVersion: string | null;
  appVersion: string | null;
  locale: string | null;
  lastIp: string | null;
  firstSeenAt: string; // Instant ISO
  lastSeenAt: string; // Instant ISO
}
