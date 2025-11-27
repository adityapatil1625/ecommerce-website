import type { VillageGeoJSON, VillageFeature, VillageLocation } from '@/types';

let villagesCache: VillageLocation[] | null = null;
let geoJSONCache: VillageGeoJSON | null = null;

/**
 * Calculate the center point (centroid) of a polygon
 */
function calculatePolygonCenter(coordinates: number[][][]): { lat: number; lng: number } {
  let totalLat = 0;
  let totalLng = 0;
  let count = 0;

  // Get the outer ring (first array)
  const outerRing = coordinates[0];

  for (const [lng, lat] of outerRing) {
    totalLng += lng;
    totalLat += lat;
    count++;
  }

  return {
    lat: totalLat / count,
    lng: totalLng / count
  };
}

/**
 * Calculate center for MultiPolygon
 */
function calculateMultiPolygonCenter(coordinates: number[][][][]): { lat: number; lng: number } {
  let totalLat = 0;
  let totalLng = 0;
  let totalCount = 0;

  for (const polygon of coordinates) {
    const center = calculatePolygonCenter(polygon);
    totalLat += center.lat;
    totalLng += center.lng;
    totalCount++;
  }

  return {
    lat: totalLat / totalCount,
    lng: totalLng / totalCount
  };
}

/**
 * Load and parse the GeoJSON file
 */
export async function loadVillageGeoJSON(): Promise<VillageGeoJSON> {
  if (geoJSONCache) {
    return geoJSONCache;
  }

  try {
    const response = await fetch('/data/humnabad_villages.geojson');
    if (!response.ok) {
      throw new Error('Failed to load village data');
    }
    const data = await response.json();
    geoJSONCache = data;
    return data;
  } catch (error) {
    console.error('Error loading village GeoJSON:', error);
    throw error;
  }
}

/**
 * Get all villages as a searchable list with center coordinates
 */
export async function getAllVillages(): Promise<VillageLocation[]> {
  if (villagesCache) {
    return villagesCache;
  }

  const geoJSON = await loadVillageGeoJSON();

  villagesCache = geoJSON.features.map((feature: VillageFeature) => {
    let center;
    if (feature.geometry.type === 'Polygon') {
      center = calculatePolygonCenter(feature.geometry.coordinates as number[][][]);
    } else {
      center = calculateMultiPolygonCenter(feature.geometry.coordinates as number[][][][]);
    }

    return {
      name: feature.properties.NAME,
      locCode: feature.properties.LOC_CODE,
      taluk: feature.properties.TALUK,
      district: feature.properties.DISTRICT,
      area: feature.properties.AREA,
      center
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  return villagesCache;
}

/**
 * Search villages by name
 */
export async function searchVillages(query: string): Promise<VillageLocation[]> {
  const villages = await getAllVillages();
  const normalizedQuery = query.toLowerCase().trim();

  if (!normalizedQuery) {
    return [];
  }

  return villages.filter(village =>
    village.name.toLowerCase().includes(normalizedQuery)
  );
}

/**
 * Find a village by exact name
 */
export async function findVillageByName(name: string): Promise<VillageLocation | undefined> {
  const villages = await getAllVillages();
  return villages.find(village => village.name === name);
}

/**
 * Get village feature (with geometry) by name
 */
export async function getVillageFeature(name: string): Promise<VillageFeature | undefined> {
  const geoJSON = await loadVillageGeoJSON();
  return geoJSON.features.find(feature => feature.properties.NAME === name);
}

/**
 * Clear cache (useful for testing or if data updates)
 */
export function clearVillageCache(): void {
  villagesCache = null;
  geoJSONCache = null;
}
