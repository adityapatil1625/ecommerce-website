import { Timestamp } from 'firebase/firestore';
import {
  BusinessStatus,
  BusinessCategory,
  DocumentType,
  CategoryApprovalStatus,
} from './enums';

/**
 * Business Document - Verification documents uploaded by merchant
 */
export interface BusinessDocument {
  type: DocumentType;
  url: string;
  fileName: string;
  uploadedAt: Timestamp;
  verifiedAt: Timestamp | null;
  verifiedBy: string | null; // Admin user ID
}

/**
 * Owner Aadhar Information
 */
export interface AadharInfo {
  number: string; // Masked: XXXX-XXXX-1234
  name: string;
  address: string;
  documentUrl: string;
}

/**
 * Business Address
 */
export interface BusinessAddress {
  street: string;
  area: string;
  town: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
}

/**
 * Business Contact Information
 */
export interface BusinessContact {
  phone: string;
  whatsapp: string;
  email?: string;
  website?: string;
}

/**
 * Category Approval Request
 */
export interface CategoryRequest {
  id: string;
  category: BusinessCategory;
  customCategory?: string; // If category is OTHER
  requestedAt: Timestamp;
  status: CategoryApprovalStatus;
  approvedBy?: string; // Admin user ID
  approvedAt?: Timestamp;
  rejectedReason?: string;
}

/**
 * Business Analytics
 */
export interface BusinessAnalytics {
  totalViews: number;
  totalContacts: number;
  totalProducts: number;
  activeProducts: number;
  lastUpdated: Timestamp;
}

/**
 * Business - Main business/merchant entity
 */
export interface Business {
  id: string;
  ownerId: string; // User ID of business owner
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;

  // Business Details
  businessName: string;
  address: BusinessAddress;
  contact: BusinessContact;

  // Categories
  approvedCategories: BusinessCategory[];
  pendingCategories: CategoryRequest[];

  // Verification Documents
  gstNumber?: string;
  gstDocument?: BusinessDocument;
  registrationDocument?: BusinessDocument;
  ownerAadhar: AadharInfo;
  additionalDocuments?: BusinessDocument[];

  // Status
  status: BusinessStatus;
  verifiedAt: Timestamp | null;
  verifiedBy: string | null; // Admin user ID
  rejectedReason?: string;

  // Ban information
  bannedAt?: Timestamp | null;
  bannedBy?: string | null; // Admin user ID
  banReason?: string | null;
  unbannedAt?: Timestamp | null;
  unbannedBy?: string | null; // Admin user ID

  // Analytics
  analytics: BusinessAnalytics;

  // Metadata
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isActive: boolean;
}

/**
 * Business Registration Data - For creating new business
 */
export interface BusinessRegistrationData {
  // Owner 0
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  ownerAadhar: {
    number: string;
    name: string;
    address: string;
    document: File;
  };

  // Business 0
  businessName: string;
  address: BusinessAddress;
  contact: BusinessContact;
  categories: BusinessCategory[];

  // Documents
  gstNumber?: string;
  gstDocument?: File;
  registrationDocument?: File;
  additionalDocuments?: File[];
}

/**
 * Product/Service Listing
 */
export interface PriceRange {
  min: number;
  max?: number;
}

export interface specificationType {
  key: string;
  value: string;
}

export interface Product {
  id: string;

  businessId: string;

  name: string;
  description: string;
  specification: specificationType[];

  categories: BusinessCategory[];
  tags: string[];
  images: string[];

  priceRange: PriceRange;

  isAvailable: boolean;
  active: boolean;
  isEnabled: boolean;

  inquiryCount: number;
  inquiries: string[]

  deletedAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;

  createdBy: string;
}

/**
 * Product Creation Data
 */
export interface ProductCreateData extends Pick<Product, 'name' | 'description' | 'categories'  | 'priceRange'> {
  specification?: specificationType[]
  tags?: string[];
  images?: File[];
}

/**
 * Product Update Data
 */
export interface ProductUpdateData {
  name?: string;
  description?: string;
  specification?: specificationType[];
  categories?: BusinessCategory[];
  tags?: string[];
  priceRange?: PriceRange;
  isAvailable?: boolean;
  isEnabled?: boolean; // Added
  businessId?: string; // Added for business change
}

export interface RatingType {
    ratingBy: string;
    rating: number;
}
