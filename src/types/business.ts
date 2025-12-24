import { Timestamp } from "firebase/firestore";
import {
  BusinessStatus,
  BusinessCategory,
  DocumentType,
  CategoryApprovalStatus,
} from "./enums";
import { InquiryType, RatingType, ViewType } from "./common";
import { BaseType } from "./core";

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
  number: string; // Full 12-digit Aadhar number
  name: string;
  address: string;
  documentUrl: string;
}

/**
 * Business Address
 */
export interface BusinessAddress {
  street: string;
  area?: string;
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
  totalServices: number;
  activeServices: number;
  lastUpdated: Timestamp;
}

/**
 * Business - Main business/merchant entity
 */
export interface Business extends BaseType {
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

  // Rejection tracking
  rejectedAt?: Timestamp | null;
  rejectedBy?: string | null; // Admin user ID
  rejectedReason?: string;

  // Verification tracking
  verificationStartedAt?: Timestamp | null;
  verificationStartedBy?: string | null; // Admin user ID

  // Termination tracking (soft delete)
  terminatedAt?: Timestamp | null;
  terminatedBy?: string | null; // Admin user ID or business owner user ID
  terminationReason?: string | null;

  // Analytics
  analytics: BusinessAnalytics;

  // Ratings
  customerRating: {
    ratings: RatingType[];
    average: number; // 4.5
  };

  //visits
  inquiries: InquiryType[];
  views: ViewType[];
}

/**
 * Business Registration Data - For creating new business
 * Extends from Business, picking reusable fields and overriding document types
 */
export interface BusinessRegistrationData
  extends Pick<
    Business,
    'ownerName' | 'ownerPhone' | 'ownerEmail' | 'businessName' | 'address' | 'contact' | 'gstNumber'
  > {
  // Override ownerAadhar: document is File instead of documentUrl
  ownerAadhar: {
    number: string;
    name: string;
    address?: string;
    document: File;
  };

  // Override categories: single array instead of approved/pending split
  categories: BusinessCategory[];

  // Override documents: File instead of BusinessDocument
  gstDocument?: File;
  registrationDocument?: File;
  additionalDocuments?: File[];
}

/**
 * Business Update Data - For updating existing pending business
 * Aadhar number required, document optional (uses existing if not provided)
 * Extends from Business, picking reusable fields and overriding document types
 */
export interface BusinessUpdateData
  extends Pick<
    Business,
    'ownerName' | 'ownerPhone' | 'ownerEmail' | 'businessName' | 'address' | 'contact' | 'gstNumber'
  > {
  // Override ownerAadhar: number required, document optional
  ownerAadhar: {
    number: string;
    name: string;
    address?: string;
    document?: File; // Optional - uses existing if not provided
  };

  // Override categories: single array instead of approved/pending split
  categories: BusinessCategory[];

  // Override documents: File instead of BusinessDocument (optional for updates)
  gstDocument?: File;
  registrationDocument?: File;
  additionalDocuments?: File[];
}
