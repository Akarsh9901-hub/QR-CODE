import type { GuestLocation } from '../types/ordering'

// Approximate coordinates for Angadi Comforts Complex, Raichur Road, Lingasugur – 584122
export const RESTAURANT_COORDS = {
  lat: 16.1566,
  lng: 76.523,
  geofenceRadiusMeters: 250,
  enforceGeofence: false,
}

export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371000
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
}

export function requestGuestLocation(): Promise<GuestLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location services are not supported on this browser.'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      position => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude
        const accuracyMeters = Math.round(position.coords.accuracy)
        const distanceMeters = calculateDistanceMeters(
          lat,
          lng,
          RESTAURANT_COORDS.lat,
          RESTAURANT_COORDS.lng
        )

        if (
          RESTAURANT_COORDS.enforceGeofence &&
          distanceMeters > RESTAURANT_COORDS.geofenceRadiusMeters
        ) {
          reject(
            new Error(
              `You appear to be ${distanceMeters}m away from ${'Dhruti\'s Cafe & Fine Dine'}. Please scan the QR code inside the restaurant.`
            )
          )
          return
        }

        resolve({
          lat,
          lng,
          accuracyMeters,
          distanceMeters,
          verifiedAt: new Date().toISOString(),
        })
      },
      error => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(
            new Error(
              'Location permission was denied. Please turn on Location Services and allow access to view the menu.'
            )
          )
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          reject(new Error('Unable to detect your location. Please turn on GPS and try again.'))
        } else if (error.code === error.TIMEOUT) {
          reject(new Error('Location request timed out. Please try again.'))
        } else {
          reject(new Error('Could not verify your location. Please try again.'))
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 30000,
      }
    )
  })
}
