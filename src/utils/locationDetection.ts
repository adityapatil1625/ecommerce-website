import { findVillageByCoordinates, getAllVillages } from './geojsonUtils';

interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface LocationResult {
  village: string | null;
  isInHumnabad: boolean;
  detectedLocation?: string;
  error?: string;
  errorType?: 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT' | 'NOT_IN_HUMNABAD' | 'UNKNOWN';
}

interface GeolocationError extends Error {
  code: string;
}

/**
 * Get user's current coordinates using browser Geolocation API
 */
const getUserLocation = (): Promise<Coordinates> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      const error = new Error('Geolocation is not supported by your browser') as GeolocationError;
      error.code = 'UNKNOWN';
      reject(error);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        const err = new Error('Failed to get location') as GeolocationError;

        switch (error.code) {
          case error.PERMISSION_DENIED:
            err.message = 'Location permission denied';
            err.code = 'PERMISSION_DENIED';
            break;
          case error.POSITION_UNAVAILABLE:
            err.message = 'Location information unavailable';
            err.code = 'POSITION_UNAVAILABLE';
            break;
          case error.TIMEOUT:
            err.message = 'Location request timed out';
            err.code = 'TIMEOUT';
            break;
          default:
            err.code = 'UNKNOWN';
        }
        reject(err);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
};

/**
 * Main function to detect user location and check if in Humnabad
 */
export const detectAndMatchLocation = async (): Promise<LocationResult> => {
  try {
    // Get user coordinates
    const coords = await getUserLocation();

    // Check if coordinates are within Humnabad taluk using geojson
    const village = await findVillageByCoordinates(coords);

    if (village) {
      // User is in Humnabad taluk
      return {
        village,
        isInHumnabad: true,
        detectedLocation: village,
      };
    } else {
      // User is outside Humnabad
      return {
        village: null,
        isInHumnabad: false,
        error: 'You are currently not in Humnabad. Please select your location in Humnabad to continue.',
        errorType: 'NOT_IN_HUMNABAD',
      };
    }
  } catch (error) {
    // Handle geolocation errors
    const err = error as GeolocationError;
    const errorCode = err.code || 'UNKNOWN';
    const validErrorType = ['PERMISSION_DENIED', 'POSITION_UNAVAILABLE', 'TIMEOUT', 'NOT_IN_HUMNABAD', 'UNKNOWN'].includes(errorCode)
      ? errorCode as 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT' | 'NOT_IN_HUMNABAD' | 'UNKNOWN'
      : 'UNKNOWN';

    return {
      village: null,
      isInHumnabad: false,
      error: err.message || 'Failed to detect location',
      errorType: validErrorType,
    };
  }
};

/**
 * Export function to get all villages for dropdown
 */
export { getAllVillages };
