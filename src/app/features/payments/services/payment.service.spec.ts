import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../../environments/environment';
import { PaymentService } from './payment.service';

describe('PaymentService.methods', () => {
  const url = `${environment.apiUrl}/payments/methods`;
  let service: PaymentService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PaymentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sans réservation, demande les moyens disponibles sans paramètre', () => {
    service.methods().subscribe();
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.has('bookingId')).toBe(false);
    req.flush({ data: ['WAVE'] });
  });

  it('avec une réservation, demande les moyens acceptés par le conducteur de ce trajet', () => {
    let result: string[] = [];
    service.methods('booking-1').subscribe((methods) => (result = methods));
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('bookingId')).toBe('booking-1');
    req.flush({ data: ['CASH', 'ORANGE_MONEY'] });
    expect(result).toEqual(['CASH', 'ORANGE_MONEY']);
  });
});
