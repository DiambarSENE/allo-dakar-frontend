import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { DeviceService } from './device.service';

describe('DeviceService', () => {
  const url = `${environment.apiUrl}/users/me/devices`;
  let service: DeviceService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(DeviceService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('déclare l’appareil avec un identifiant d’installation valide et la plateforme WEB', () => {
    service.registerIfNeeded('user-1');
    const req = http.expectOne(url);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.platform).toBe('WEB');
    expect(req.request.body.installId).toMatch(/^[A-Za-z0-9-]{8,64}$/);
    req.flush({});
  });

  it('ne renvoie rien tant que la session est déjà déclarée pour le même utilisateur', () => {
    service.registerIfNeeded('user-1');
    http.expectOne(url).flush({});
    service.registerIfNeeded('user-1');
    http.expectNone(url);
  });

  it('déclare de nouveau l’appareil quand un autre utilisateur se connecte, avec le même identifiant d’installation', () => {
    service.registerIfNeeded('user-1');
    const first = http.expectOne(url);
    const installId = first.request.body.installId;
    first.flush({});

    service.registerIfNeeded('user-2');
    const second = http.expectOne(url);
    expect(second.request.body.installId).toBe(installId);
    second.flush({});
  });

  it('réessaie à la prochaine occasion si l’envoi échoue, sans lever d’erreur', () => {
    service.registerIfNeeded('user-1');
    http.expectOne(url).flush({}, { status: 500, statusText: 'Server Error' });
    service.registerIfNeeded('user-1');
    http.expectOne(url).flush({});
  });
});
