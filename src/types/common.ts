import { Timestamp } from "firebase/firestore";

// ========== MARKETPLACE & ANALYTICS TYPES ==========

/**
 * Price range for products and services
 */
export interface PriceRange {
  min: number;
  max?: number;
}

/**
 * Specification key-value pair for products and services
 */
export interface specificationType {
  key: string;
  value: string;
}

/**
 * Customer rating record
 */
export interface RatingType {
  userId: string;
  rate: number; // out of 5
  timestamp: Timestamp;
}

/**
 * Contact inquiry record
 */
export interface InquiryType {
  userId: string;
  timestamp: Timestamp;
}

/**
 * View tracking record
 */
export interface ViewType {
  userId: string;
  timestamp: Timestamp;
}