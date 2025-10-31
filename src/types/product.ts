import { BaseType } from "./core";
import { BusinessCategory } from "./enums";

export interface PriceRange {
      min: number;
      max?: number;
}

export interface specificationType {
      key: string;
      value: string;
}

export interface RatingType {
      ratingBy: string;
      rating: number;
}

export interface Product extends BaseType {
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

      customerRating: {
            ratings: RatingType[];
            average: number; // 4.5
      };

      inquiryCount: number;
      inquiries: string[];

      createdBy: string;
}

/**
 * Product Creation Data
 */
export interface ProductCreateData
      extends Pick<
            Product,
            "name" | "description" | "categories" | "priceRange"
      > {
      specification?: specificationType[];
      tags?: string[];
      images?: File[];
}

/**
 * Product Update Data
 */
export interface ProductUpdateData
      extends Pick<
            Product,
            | "name"
            | "description"
            | "categories"
            | "priceRange"
            | "isAvailable"
            | "isEnabled"
            | "businessId"
      > {
      specification?: specificationType[];
      tags?: string[];
      images?: File[];
}
