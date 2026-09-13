/**
 * Ticket Adda — Geolocation & Nearby City Resolution Utility
 * Detects user's geographic coordinates, resolves nearest Indian metropolitan event cluster,
 * and maintains synchronized city selection across Navbar, Homepage, and Event catalog.
 */

export interface CityHub {
  id: string;
  name: string;
  lat: number;
  lng: number;
  aliases: string[]; // Variations/neighbouring districts
}

// Major event hubs in India with geographical coordinates
export const MAJOR_CITIES: CityHub[] = [
  {
    id: 'DELHI NCR',
    name: 'Delhi NCR',
    lat: 28.6139,
    lng: 77.2090,
    aliases: ['delhi', 'new delhi', 'noida', 'greater noida', 'gurgaon', 'gurugram', 'ghaziabad', 'faridabad'],
  },
  {
    id: 'BENGALURU',
    name: 'Bengaluru',
    lat: 12.9716,
    lng: 77.5946,
    aliases: ['bengaluru', 'bangalore', 'mysore', 'mysuru', 'hosur', 'whitefield'],
  },
  {
    id: 'MUMBAI',
    name: 'Mumbai',
    lat: 19.0760,
    lng: 72.8777,
    aliases: ['mumbai', 'navi mumbai', 'thane', 'kalyan', 'dombivli'],
  },
  {
    id: 'PUNE',
    name: 'Pune',
    lat: 18.5204,
    lng: 73.8567,
    aliases: ['pune', 'pcmc', 'pimpri-chinchwad', 'lonavala'],
  },
  {
    id: 'HYDERABAD',
    name: 'Hyderabad',
    lat: 17.3850,
    lng: 78.4867,
    aliases: ['hyderabad', 'secunderabad', 'cyberabad'],
  },
  {
    id: 'AHMEDABAD',
    name: 'Ahmedabad',
    lat: 23.0225,
    lng: 72.5714,
    aliases: ['ahmedabad', 'gandhinagar', 'vadodara', 'surat', 'rajkot'],
  },
  {
    id: 'JAIPUR',
    name: 'Jaipur',
    lat: 26.9124,
    lng: 75.7873,
    aliases: ['jaipur', 'pink city', 'ajmer', 'kota'],
  },
  {
    id: 'KOLKATA',
    name: 'Kolkata',
    lat: 22.5726,
    lng: 88.3639,
    aliases: ['kolkata', 'calcutta', 'howrah', 'salt lake'],
  },
  {
    id: 'CHENNAI',
    name: 'Chennai',
    lat: 13.0827,
    lng: 80.2707,
    aliases: ['chennai', 'madras', 'kanchipuram'],
  },
  {
    id: 'GOA',
    name: 'Goa',
    lat: 15.2993,
    lng: 74.1240,
    aliases: ['goa', 'panaji', 'margao', 'vasco', 'mapusa'],
  },
  {
    id: 'CHANDIGARH',
    name: 'Chandigarh',
    lat: 30.7333,
    lng: 76.7794,
    aliases: ['chandigarh', 'mohali', 'panchkula', 'zirakpur'],
  },
];

// Great-circle distance using Haversine formula (km)
export function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface GeolocationResult {
  city: string;
  matchedHub: CityHub;
  distanceKm: number;
  latitude: number;
  longitude: number;
  locality?: string;
  isGps: boolean;
}

/**
 * Finds closest city hub given latitude & longitude
 */
export function findClosestCity(lat: number, lng: number): { hub: CityHub; distanceKm: number } {
  let closest = MAJOR_CITIES[0];
  let minDistance = Infinity;

  for (const hub of MAJOR_CITIES) {
    const dist = getDistanceKm(lat, lng, hub.lat, hub.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closest = hub;
    }
  }

  return { hub: closest, distanceKm: minDistance };
}

/**
 * Queries client-side reverse geocoder to discover user's locality or town
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
      { signal: AbortSignal.timeout(3000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.city || data.locality || data.principalSubdivision || null;
  } catch {
    return null;
  }
}

const STORAGE_CITY_KEY = 'ticketadda_selected_city';
const STORAGE_GPS_KEY = 'ticketadda_is_gps_detected';

/**
 * Gets currently active city from localStorage or default
 */
export function getSavedCity(): string {
  if (typeof window === 'undefined') return 'Delhi NCR';
  const saved = localStorage.getItem(STORAGE_CITY_KEY);
  return saved || 'Delhi NCR';
}

/**
 * Checks if current city was detected via GPS
 */
export function isGpsDetected(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(STORAGE_GPS_KEY) === 'true';
}

/**
 * Sets active city and broadcasts change to all listening UI components
 */
export function setSavedCity(cityName: string, isGps = false) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_CITY_KEY, cityName);
  localStorage.setItem(STORAGE_GPS_KEY, isGps ? 'true' : 'false');
  window.dispatchEvent(new CustomEvent('ticketadda:cityChange', { detail: { city: cityName, isGps } }));
}

/**
 * Requests browser geolocation and resolves the nearest city hub
 */
export async function requestUserLocation(): Promise<GeolocationResult> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const { hub, distanceKm } = findClosestCity(latitude, longitude);

        let locality: string | undefined = undefined;
        try {
          const loc = await reverseGeocode(latitude, longitude);
          if (loc) locality = loc;
        } catch {
          // ignore
        }

        const result: GeolocationResult = {
          city: hub.name,
          matchedHub: hub,
          distanceKm: Math.round(distanceKm),
          latitude,
          longitude,
          locality,
          isGps: true,
        };

        setSavedCity(hub.name, true);
        resolve(result);
      },
      (err) => {
        let msg = 'Unable to retrieve location';
        if (err.code === 1) msg = 'Location permission was denied';
        else if (err.code === 2) msg = 'Location information is unavailable';
        else if (err.code === 3) msg = 'Location request timed out';
        reject(new Error(msg));
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
    );
  });
}
