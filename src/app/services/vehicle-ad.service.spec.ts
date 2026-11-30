import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NewVehicleAd } from '../models/vehicle-ad';
import { VehicleAdService } from './vehicle-ad.service';

describe('VehicleAdService', () => {
  let service: VehicleAdService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VehicleAdService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests listings with location, distance, type and query as query params', () => {
    service
      .getListings({ latitude: 12.9716, longitude: 77.5946, distanceKm: 25, type: 'Car', query: 'city' })
      .subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === 'http://localhost:8080/api/wheels-info/listings',
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('latitude')).toBe('12.9716');
    expect(req.request.params.get('longitude')).toBe('77.5946');
    expect(req.request.params.get('distanceKm')).toBe('25');
    expect(req.request.params.get('type')).toBe('Car');
    expect(req.request.params.get('query')).toBe('city');
    req.flush([]);
  });

  it('omits optional type and query params when not provided', () => {
    service.getListings({ latitude: 12.9716, longitude: 77.5946, distanceKm: 25 }).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === 'http://localhost:8080/api/wheels-info/listings',
    );
    expect(req.request.params.has('type')).toBe(false);
    expect(req.request.params.has('query')).toBe(false);
    req.flush([]);
  });

  it('posts a new ad to the listings endpoint', () => {
    const ad: NewVehicleAd = {
      type: 'Car',
      make: 'Honda',
      model: 'City',
      year: 2021,
      address: 'Salt Lake, Kolkata',
      phone: '1234567890',
      image: 'data:image/png;base64,abc',
      latitude: 22.5726,
      longitude: 88.3639,
    };

    service.postAd(ad).subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/wheels-info/listings');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(ad);
    req.flush({ ...ad, id: 'created-1' });
  });
});
