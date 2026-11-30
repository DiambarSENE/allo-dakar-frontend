// Reflète EXACTEMENT web/dtos/review côté backend.

import { ReviewStatus } from './enums';

export interface ReviewResponse {
  id: string;
  tripId: string;
  authorId: string;
  authorFullName: string;
  targetUserId: string;
  targetUserFullName: string;
  rating: number; // 1 à 5
  comment: string | null;
  status: ReviewStatus;
  createdAt: string; // Instant ISO
  /** Version de la photo de l'auteur (null = pas de photo). */
  authorPhotoVersion: number | null;
}

export interface CreateReviewRequest {
  tripId: string;
  bookingId: string;
  targetUserId: string;
  rating: number;
  comment?: string;
}

export interface UpdateReviewRequest {
  rating?: number;
  comment?: string;
}
