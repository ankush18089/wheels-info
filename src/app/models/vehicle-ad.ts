export type VehicleType = 'Car' | 'Bike' | 'Scooter' | 'Other';

export interface VehicleAd {
  id: string;
  type: VehicleType;
  make: string;
  model: string;
  year: number;
  address: string;
  phone: string;
  image?: string;
  latitude: number;
  longitude: number;
  sample?: boolean;
}

/** Payload for creating a new ad; the backend assigns the `id`. Location is optional since posting no longer requires granted geolocation. */
export type NewVehicleAd = Omit<VehicleAd, 'id' | 'latitude' | 'longitude'> & {
  latitude?: number;
  longitude?: number;
};
