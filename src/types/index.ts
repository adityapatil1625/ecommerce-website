// Core types for Humnabad website
import { PlaceCategory } from './enums';

export interface CityStatistics {
  population: number;
  area: number; // in sq km
  elevation: number; // in meters
  villages: number;
  panchayats: number;
  density: number; // per sq km
  malePercentage: number;
  femalePercentage: number;
  urbanPopulation: number;
  ruralPopulation: number;
}

export interface Location {
  latitude: number;
  longitude: number;
}

export interface CityInfo {
  name: string;
  alternateNames: string[];
  district: string;
  state: string;
  pincode: string;
  location: Location;
  statistics: CityStatistics;
  highways: string[];
  languages: string[];
  description: string;
}

export interface Village {
  id: string;
  name: string;
  slug: string;
  gramPanchayat?: string;
  nearestTown?: string;
  population?: number;
  pincode?: string;
  description?: string;
  history?: string;
  specialFeatures?: string[];
  images?: string[];
  location?: Location;
}

// GeoJSON types for Humnabad villages
export interface VillageProperties {
  NAME: string;
  LOC_CODE: string;
  TALUK: string;
  DISTRICT: string;
  AREA: number;
}

export interface VillageGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

export interface VillageFeature {
  type: 'Feature';
  geometry: VillageGeometry;
  properties: VillageProperties;
}

export interface VillageGeoJSON {
  type: 'FeatureCollection';
  features: VillageFeature[];
}

export interface VillageLocation {
  name: string;
  locCode: string;
  taluk: string;
  district: string;
  area: number;
  center?: {
    lat: number;
    lng: number;
  };
}

export interface PopularPlace {
  id: string;
  name: string;
  nameKey?: string;
  category: PlaceCategory;
  description: string;
  descriptionKey?: string;
  location?: Location;
  address?: string;
  image?: string;
  rating?: number;
  timings?: string;
  featured?: boolean;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  endDate?: string;
  location: string;
  category: 'festival' | 'cultural' | 'religious' | 'social' | 'sports' | 'other';
  status: 'upcoming' | 'ongoing' | 'past';
  image?: string;
  organizer?: string;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content?: string;
  date: string;
  category: 'news' | 'announcement' | 'update' | 'event';
  image?: string;
  source?: string;
}

export interface ContactForm {
  name: string;
  email?: string;
  phone?: string;
  message: string;
  requestType: 'event' | 'campaign' | 'advertisement' | 'general' | 'other';
  otherDetails?: string;
}

export interface NavigationItem {
  label: string;
  labelKn: string; // Kannada translation
  labelHi?: string; // Hindi translation (optional)
  path: string;
  children?: NavigationItem[];
}

// i18n types
export type Language = 'en' | 'kn' | 'hi';

export interface TranslationKeys {
  [key: string]: string | TranslationKeys;
}
