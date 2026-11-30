import { inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Component } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { combineLatest, of } from 'rxjs';
import { catchError, debounceTime, switchMap } from 'rxjs/operators';
import { NewVehicleAd, VehicleAd, VehicleType } from './models/vehicle-ad';
import { VehicleAdService } from './services/vehicle-ad.service';

interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

@Component({
  imports: [FormsModule],
  selector: 'app-root',
  host: { '[attr.data-theme]': 'theme()' },
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly vehicleAdService = inject(VehicleAdService);

  protected readonly currentYear = new Date().getFullYear();
  protected readonly theme = signal<'light' | 'dark'>('light');
  protected readonly query = signal('');
  protected readonly typeFilter = signal('All vehicles');
  protected readonly distanceKm = signal(25);
  protected readonly locationStatus = signal<'requesting' | 'granted' | 'denied' | 'error'>('requesting');
  protected readonly currentLocation = signal<{ latitude: number; longitude: number } | null>(null);
  protected readonly showForm = signal(false);
  protected readonly formError = signal('');
  protected readonly postingAd = signal(false);
  protected readonly filteredAds = signal<VehicleAd[]>([]);
  protected readonly loadingListings = signal(false);
  protected readonly toasts = signal<Toast[]>([]);
  private toastSequence = 0;

  protected draft = {
    type: 'Car' as VehicleType,
    make: '',
    model: '',
    year: new Date().getFullYear(),
    address: '',
    phone: '',
    image: '',
  };

  constructor() {
    this.requestLocation();

    combineLatest([
      toObservable(this.currentLocation),
      toObservable(this.locationStatus),
      toObservable(this.typeFilter),
      toObservable(this.distanceKm),
      toObservable(this.query),
    ]).pipe(
      debounceTime(300),
      switchMap(([location, status, type, distanceKm, query]) => {
        if (status !== 'granted' || !location) {
          return of<VehicleAd[]>([]);
        }
        this.loadingListings.set(true);
        return this.vehicleAdService
          .getListings({
            latitude: location.latitude,
            longitude: location.longitude,
            distanceKm,
            type: type === 'All vehicles' ? undefined : (type as VehicleType),
            query: query.trim() || undefined,
          })
          .pipe(
            catchError(() => {
              this.showToast('error', 'Could not load nearby vehicles. Please try again.');
              return of<VehicleAd[]>([]);
            }),
          );
      }),
      takeUntilDestroyed(),
    ).subscribe((ads) => {
      this.filteredAds.set(ads);
      this.loadingListings.set(false);
    });
  }

  protected requestLocation(): void {
    if (!navigator.geolocation) {
      this.locationStatus.set('error');
      return;
    }
    this.locationStatus.set('requesting');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        this.currentLocation.set(location);
        console.info('Location coordinates received:', location);
        this.locationStatus.set('granted');
      },
      (error) => this.locationStatus.set(error.code === error.PERMISSION_DENIED ? 'denied' : 'error'),
      { enableHighAccuracy: false, maximumAge: 300_000, timeout: 12_000 },
    );
  }

  /** Retries the location/listings request if it hasn't succeeded yet, so "Explore vehicles" doesn't just scroll to an empty section. */
  protected exploreVehicles(): void {
    if (this.locationStatus() !== 'granted') {
      this.requestLocation();
    }
  }

  /** Clears the search, type and distance filters so every nearby listing (within the max radius) is shown. */
  protected showAllListings(): void {
    this.query.set('');
    this.typeFilter.set('All vehicles');
    this.distanceKm.set(200);
  }

  protected toggleTheme(): void {
    this.theme.update((theme) => theme === 'light' ? 'dark' : 'light');
  }

  protected distanceLabel(ad: VehicleAd): string {
    const location = this.currentLocation();
    if (!location) return '';
    const distance = this.distanceTo(ad, location);
    return `${distance < 10 ? distance.toFixed(1) : Math.round(distance)} km away`;
  }

  private distanceTo(ad: VehicleAd, location: { latitude: number; longitude: number }): number {
    const radians = (degrees: number) => degrees * Math.PI / 180;
    const dLat = radians(ad.latitude - location.latitude);
    const dLng = radians(ad.longitude - location.longitude);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(location.latitude)) * Math.cos(radians(ad.latitude)) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  protected openForm(): void {
    this.formError.set('');
    this.showForm.set(true);
  }

  protected closeForm(): void {
    this.showForm.set(false);
  }

  protected onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.formError.set('Choose an image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.formError.set('Please choose an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.draft.image = String(reader.result ?? '');
      this.formError.set('');
    };
    reader.readAsDataURL(file);
  }

  protected postAd(): void {
    const phone = this.draft.phone.trim();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      this.formError.set('Enter a valid mobile number (10 to 15 digits).');
      return;
    }
    const location = this.currentLocation();

    const ad: NewVehicleAd = {
      ...this.draft,
      phone,
      make: this.draft.make.trim(),
      model: this.draft.model.trim(),
      address: this.draft.address.trim(),
      image: this.draft.image || undefined,
      ...(location ? { latitude: location.latitude, longitude: location.longitude } : {}),
    };

    this.formError.set('');
    this.postingAd.set(true);
    this.vehicleAdService.postAd(ad).subscribe({
      next: (created) => {
        this.filteredAds.update((ads) => [created, ...ads]);
        this.postingAd.set(false);
        this.showToast('success', 'Your ad has been published. Renters can see your number here.');
        this.showForm.set(false);
        this.draft = { type: 'Car', make: '', model: '', year: new Date().getFullYear(), address: '', phone: '', image: '' };
        document.querySelector('#listings')?.scrollIntoView({ behavior: 'smooth' });
      },
      error: () => {
        this.postingAd.set(false);
        this.showToast('error', 'Could not publish your ad. Please try again.');
      },
    });
  }

  private showToast(type: Toast['type'], message: string): void {
    const id = ++this.toastSequence;
    this.toasts.update((toasts) => [...toasts, { id, type, message }]);
    setTimeout(() => this.dismissToast(id), 5000);
  }

  protected dismissToast(id: number): void {
    this.toasts.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }
}
