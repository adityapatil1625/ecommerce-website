import { PriceRange, specificationType, RatingType, InquiryType, ViewType } from "./common";
import { BaseType } from "./core";
import { BusinessCategory } from "./enums";

export interface Service extends BaseType {
      businessId: string;
      name: string;
      description: string;
      specification: specificationType[];
      categories: BusinessCategory[];
      tags: string[];
      images: string[];

      priceRange: PriceRange;

      isEnabled: boolean; // Marketplace visibility toggle

      inquiries: InquiryType[];
      views: ViewType[];

      customerRating: {
            ratings: RatingType[];
            average: number; // 4.5
      };

      createdBy: string;
}

export interface CreateServiceData
      extends Pick<
            Service,
            "businessId" | "name" | "description" | "categories" | "priceRange"
      > {
      specification?: specificationType[];
      tags?: string[];
      images?: File[];
}

export interface UpdateServiceData
      extends Pick<
            Service,
            | "businessId"
            | "name"
            | "description"
            | "categories"
            | "priceRange"
            | "isEnabled"
      > {
      specification?: specificationType[];
      tags?: string[];
      images?: File[];
}
