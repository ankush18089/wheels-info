import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { NewVehicleAd, VehicleAd, VehicleType } from '../models/vehicle-ad';

export interface ListingFilter {
  latitude: number;
  longitude: number;
  distanceKm: number;
  type?: VehicleType;
  query?: string;
}

@Injectable({ providedIn: 'root' })
export class VehicleAdService {
  private readonly http = inject(HttpClient);
  private readonly listingsUrl = `${environment.apiBaseUrl}/listings`;

  /** Fetches vehicle listings near the given location, filtered server-side. */
  getListings(filter: ListingFilter): Observable<VehicleAd[]> {
    let params = new HttpParams()
      .set('latitude', filter.latitude)
      .set('longitude', filter.longitude)
      .set('distanceKm', filter.distanceKm);
    if (filter.type) {
      params = params.set('type', filter.type);
    }
    if (filter.query) {
      params = params.set('query', filter.query);
    }
    return this.http.get<VehicleAd[]>(this.listingsUrl, { params });
  }

  /** Publishes a new vehicle ad and returns the created record (including its id). */
  postAd(ad: NewVehicleAd): Observable<VehicleAd> {
    return this.http.post<VehicleAd>(this.listingsUrl, ad);
  }
}
