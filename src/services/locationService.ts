// src/services/locationService.ts
// Akses Native GPS & Reverse Geocoding menggunakan expo-location

import * as Location from 'expo-location';
import { LocationMeta } from '../types/briefing';

export const DEFAULT_UMM_LOCATION: LocationMeta = {
  latitude: -7.98,
  longitude: 112.63,
  locationName: 'Kota Malang (Kampus III UMM)',
  source: 'fallback',
  permissionDenied: false,
};

function formatGeocodeLabel(place?: Location.LocationGeocodedAddress): string {
  if (!place) return 'Lokasi GPS Aktif';

  const parts = [place.district || place.subregion, place.city || place.region]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  const uniqueParts = Array.from(new Set(parts));
  if (uniqueParts.length > 0) {
    return uniqueParts.join(', ');
  }

  return place.name?.trim() || place.country?.trim() || 'Lokasi GPS Aktif';
}
//meminta ijin lokasi saat aplikasi pada saat pertama kali dibuka
export async function getCurrentUserLocation(): Promise<LocationMeta> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        ...DEFAULT_UMM_LOCATION,
        permissionDenied: true,
      };
    }
//mendapatkan posisi gps
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = position.coords;
    let locationName = 'Lokasi GPS Aktif';
//reverse geocoding
    try {
      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      locationName = formatGeocodeLabel(addresses[0]);
    } catch {
      locationName = `GPS (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`;
    }

    return {
      latitude,
      longitude,
      locationName,
      source: 'gps',
      permissionDenied: false,
    };
  } catch {
    return {
      ...DEFAULT_UMM_LOCATION,
      permissionDenied: false,
    };
  }
}
