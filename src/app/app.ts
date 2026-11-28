import { computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Component } from '@angular/core';

type VehicleType = 'Car' | 'Bike' | 'Scooter' | 'Other';

interface VehicleAd {
  id: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number;
  address: string;
  phone: string;
  image: string;
  latitude: number;
  longitude: number;
  sample?: boolean;
}

const sampleAds: VehicleAd[] = [
  {
    id: 'sample-1', type: 'Car', make: 'Hyundai', model: 'Creta', year: 2023,
    address: 'Indiranagar, Bengaluru', phone: '00000 00000', latitude: 12.9716, longitude: 77.5946,
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=85', sample: true,
  },
  {
    id: 'sample-2', type: 'Bike', make: 'Royal Enfield', model: 'Classic 350', year: 2022,
    address: 'Koregaon Park, Pune', phone: '00000 00000', latitude: 18.5204, longitude: 73.8567,
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1000&q=85', sample: true,
  },
  {
    id: 'sample-3', type: 'Car', make: 'Honda', model: 'City', year: 2021,
    address: 'Salt Lake, Kolkata', phone: '00000 00000', latitude: 22.5726, longitude: 88.3639,
    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=85', sample: true,
  },
];

@Component({
  imports: [FormsModule],
  selector: 'app-root',
  host: { '[attr.data-theme]': 'theme()' },
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly currentYear = new Date().getFullYear();
  protected readonly theme = signal<'light' | 'dark'>('light');
  protected readonly ads = signal<VehicleAd[]>(this.loadAds());
  protected readonly query = signal('');
  protected readonly typeFilter = signal('All vehicles');
  protected readonly distanceKm = signal(25);
  protected readonly locationStatus = signal<'requesting' | 'granted' | 'denied' | 'error'>('requesting');
  protected readonly currentLocation = signal<{ latitude: number; longitude: number } | null>(null);
  protected readonly showForm = signal(false);
  protected readonly formError = signal('');
  protected readonly postingNotice = signal('');
  protected readonly filteredAds = computed(() => {
    const query = this.query().trim().toLowerCase();
    const location = this.currentLocation();
    if (!location || this.locationStatus() !== 'granted') return [];
    return this.ads().filter((ad) => {
      const matchesType = this.typeFilter() === 'All vehicles' || ad.type === this.typeFilter();
      const searchable = `${ad.make} ${ad.model} ${ad.address} ${ad.type}`.toLowerCase();
      const nearby = this.distanceTo(ad, location) <= this.distanceKm();
      return matchesType && searchable.includes(query) && nearby;
    }).sort((a, b) => this.distanceTo(a, location) - this.distanceTo(b, location));
  });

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

  private loadAds(): VehicleAd[] {
    try {
      const saved = localStorage.getItem('wheels-info-ads');
      return saved ? JSON.parse(saved) as VehicleAd[] : sampleAds;
    } catch {
      return sampleAds;
    }
  }

  protected openForm(): void {
    if (this.locationStatus() !== 'granted' || !this.currentLocation()) return;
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
    if (!this.draft.image) {
      this.formError.set('Add a photo of your vehicle to continue.');
      return;
    }
    const phone = this.draft.phone.trim();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      this.formError.set('Enter a valid mobile number (10 to 15 digits).');
      return;
    }

    const ad: VehicleAd = {
      ...this.draft,
      id: crypto.randomUUID(),
      phone,
      make: this.draft.make.trim(),
      model: this.draft.model.trim(),
      address: this.draft.address.trim(),
      latitude: this.currentLocation()!.latitude,
      longitude: this.currentLocation()!.longitude,
    };
    const next = [ad, ...this.ads().filter((item) => !item.sample)];
    this.ads.set(next);
    this.postingNotice.set('Your ad is now shown in this browser. Renters can see your number here.');
    try {
      localStorage.setItem('wheels-info-ads', JSON.stringify(next));
    } catch {
      this.postingNotice.set('Your ad is visible for this visit, but could not be saved on this device.');
    }
    this.showForm.set(false);
    this.draft = { type: 'Car', make: '', model: '', year: new Date().getFullYear(), address: '', phone: '', image: '' };
    document.querySelector('#listings')?.scrollIntoView({ behavior: 'smooth' });
  }
}
