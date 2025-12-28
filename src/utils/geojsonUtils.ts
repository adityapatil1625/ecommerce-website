interface Coordinates {
  latitude: number;
  longitude: number;
}

interface VillageProperties {
  NAME: string;
  LOC_CODE: string;
  TALUK: string;
  DISTRICT: string;
  AREA: number;
}

interface VillageFeature {
  type: 'Feature';
  geometry: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  properties: VillageProperties;
}

interface GeoJSONData {
  type: 'FeatureCollection';
  features: VillageFeature[];
}

let cachedGeoJSON: GeoJSONData | null = null;

/**
 * Load geojson data from public folder
 */
export const loadGeoJSON = async (): Promise<GeoJSONData> => {
  if (cachedGeoJSON) {
    return cachedGeoJSON;
  }

  try {
    const response = await fetch('/data/humnabad_villages.geojson');
    if (!response.ok) {
      throw new Error('Failed to load geojson data');
    }
    cachedGeoJSON = await response.json();
    return cachedGeoJSON!;
  } catch (error) {
    throw new Error('Failed to load village data');
  }
};

/**
 * Check if a point is inside a polygon using ray casting algorithm
 */
const isPointInPolygon = (point: Coordinates, polygon: number[][]): boolean => {
  const [lon, lat] = [point.longitude, point.latitude];
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
};

/**
 * Find which village/town the coordinates fall into
 */
export const findVillageByCoordinates = async (
  coords: Coordinates
): Promise<string | null> => {
  const geojson = await loadGeoJSON();

  for (const feature of geojson.features) {
    // Handle both Polygon and MultiPolygon (just in case)
    const coordinates = feature.geometry.coordinates;

    // For Polygon type, coordinates[0] is the outer ring
    if (isPointInPolygon(coords, coordinates[0])) {
      return feature.properties.NAME;
    }
  }

  return null; // Not in any Humnabad village
};

/**
 * Get all village names from geojson (including Humnabad town)
 */
export const getAllVillages = async (): Promise<string[]> => {
  const geojson = await loadGeoJSON();

  // Extract all unique village names and sort them
  const villages = geojson.features
    .map((feature) => feature.properties.NAME)
    .sort((a, b) => a.localeCompare(b));

  return villages;
};

/**
 * Check if coordinates are within Humnabad taluk boundaries
 */
export const isInHumnabadTaluk = async (coords: Coordinates): Promise<boolean> => {
  const village = await findVillageByCoordinates(coords);
  return village !== null;
};
