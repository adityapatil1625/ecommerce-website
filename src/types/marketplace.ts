import { Timestamp } from 'firebase/firestore';
import { Language } from './post';

export type MarketplaceCategory = 'products' | 'services' | 'local-goods' | 'other';
export type ListingStatus = 'pending' | 'approved' | 'rejected' | 'sold';

export interface Listing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerPhone: string; // for contact
  sellerVillage: string;
  category: MarketplaceCategory;
  subcategory: string;
  title: string;
  description: string;
  price: number | null; // null for "Contact for price"
  currency: 'INR';
  images: string[]; // max 4
  tags: string[];
  language: Language;
  status: ListingStatus;
  isAvailable: boolean;
  views: number;
  contacts: number; // how many times phone was clicked
  reports: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  approvedAt: Timestamp | null;
}

export interface ListingData extends Omit<Listing, 'id' | 'createdAt' | 'updatedAt' | 'approvedAt'> {
  createdAt: Date;
  updatedAt: Date;
  approvedAt: Date | null;
}

export interface CreateListingData {
  category: MarketplaceCategory;
  subcategory: string;
  title: string;
  description: string;
  price?: number;
  images?: File[];
  tags?: string[];
  language: Language;
}

export interface UpdateListingData {
  title?: string;
  description?: string;
  price?: number;
  subcategory?: string;
  tags?: string[];
  isAvailable?: boolean;
}

export interface MarketplaceCategoryConfig {
  label: { en: string; kn: string };
  subcategories: string[];
}

export interface MarketplaceCategories {
  [key: string]: MarketplaceCategoryConfig;
}
