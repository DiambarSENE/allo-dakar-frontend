import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TripAvailabilityService } from './trip-availability.service';
import { SKIP_ERROR_TOAST } from '../interceptors/http-context.tokens';

describe('TripAvailabilityService', () => {
  afterEach(() => vi.useRealTimers());

  it('interroge la recherche PUBLIQUE (/trips/search), en silence, et retient le total', () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(TripAvailabilityService);
    const http = TestBed.inject(HttpTestingController);

    vi.advanceTimersByTime(10);
    const req = http.expectOne((r) => r.url.endsWith('/trips/search'));
    // Un voyant d'arrière-plan ne doit jamais afficher de message d'erreur à l'utilisateur.
    expect(req.request.context.get(SKIP_ERROR_TOAST)).toBe(true);
    req.flush({ data: [], pagination: { page: 0, size: 1, totalElements: 3, totalPages: 3 } });

    expect(service.count()).toBe(3);
  });
});
